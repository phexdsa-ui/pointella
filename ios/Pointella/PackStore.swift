import Foundation

// The packs on this iPad (docs/ipad-app.md): downloads, checks and keeps them, and finds their files.
//
//   packs/<id>/state.json     which build is in use
//   packs/<id>/<build>/       its files, with its list as .list.json
//   res/<hash>                the big files of all packs, each once

/// Where bytes come from (a test gives its own).
protocol Source: Sendable {
    /// A small file whole.
    func data(_ url: URL) async throws -> Data
    /// A file to a place of its own; progress from 0 to 1.
    func file(_ url: URL, _ progress: @escaping @Sendable (Double) -> Void) async throws -> URL
}

/// The address has no such file (as against: no connection).
struct NotThere: Error {}
/// The address answered, but not with the file (too busy, or broken for a moment).
struct Busy: LocalizedError { let code: Int; var errorDescription: String? { "the download answered \(code)" } }

/// Asks again, twice, when a connection dropped or the other side was busy. Without the internet, or when the file is not there, it says so at once.
func again<T: Sendable>(_ what: @Sendable () async throws -> T) async throws -> T {
    let pauses: [UInt64] = [1, 3]
    for pause in pauses {
        do { return try await what() }
        catch let e as URLError where ![.notConnectedToInternet, .badURL, .cancelled].contains(e.code) {}
        catch let e as Busy where e.code == 429 || e.code >= 500 {}
        try await Task.sleep(nanoseconds: pause * 1_000_000_000)
    }
    return try await what()
}

final class Web: NSObject, Source {
    private let session: URLSession = {
        let c = URLSessionConfiguration.default
        c.requestCachePolicy = .reloadIgnoringLocalCacheData; c.urlCache = nil
        c.timeoutIntervalForRequest = 30; c.httpMaximumConnectionsPerHost = 6
        return URLSession(configuration: c)
    }()

    private func check(_ r: URLResponse) throws {
        let code = (r as? HTTPURLResponse)?.statusCode ?? 0
        if code == 404 { throw NotThere() }
        if code != 200 { throw Busy(code: code) }
    }
    func data(_ url: URL) async throws -> Data {
        let (d, r) = try await session.data(from: url); try check(r); return d
    }
    func file(_ url: URL, _ progress: @escaping @Sendable (Double) -> Void) async throws -> URL {
        let (tmp, r) = try await session.download(from: url, delegate: Watch(progress))
        do { try check(r) } catch { try? FileManager.default.removeItem(at: tmp); throw error }
        return tmp
    }
    private final class Watch: NSObject, URLSessionTaskDelegate {
        private let say: @Sendable (Double) -> Void
        private var seen: NSKeyValueObservation?
        init(_ say: @escaping @Sendable (Double) -> Void) { self.say = say }
        func urlSession(_ session: URLSession, didCreateTask task: URLSessionTask) {
            seen = task.progress.observe(\.fractionCompleted) { [say] p, _ in say(p.fractionCompleted) }
        }
    }
}

/// The big files, each once under its hash, whichever pack asks. Two that want the same one wait for one download.
actor ResStore {
    nonisolated let dir: URL
    private let source: Source
    private var coming: [String: Task<URL, Error>] = [:]
    init(dir: URL, source: Source) { self.dir = dir; self.source = source }

    /// It is here, whole. (Its hash was checked before it got its name.)
    nonisolated func have(_ sha: String, _ size: Int) -> URL? {
        let f = dir.appendingPathComponent(sha)
        return (try? f.resourceValues(forKeys: [.fileSizeKey]).fileSize) == size ? f : nil
    }

    func get(_ sha: String, _ size: Int, from urls: [URL]) async throws -> URL {
        if let f = have(sha, size) { return f }
        if let t = coming[sha] { return try await t.value }
        let t = Task { try await self.fetch(sha, size, urls) }
        coming[sha] = t; defer { coming[sha] = nil }
        return try await t.value
    }

    private func fetch(_ sha: String, _ size: Int, _ urls: [URL]) async throws -> URL {
        var last: Error = NotThere()
        for turn in 0..<2 {
            if turn > 0 { try await Task.sleep(nanoseconds: 1_000_000_000) }
            for url in urls {
                do {
                    let tmp = try await source.file(url) { _ in }
                    defer { try? FileManager.default.removeItem(at: tmp) }
                    guard try hashOf(tmp) == sha else { last = PackError("a file failed its check"); continue }
                    try FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
                    let to = dir.appendingPathComponent(sha)
                    try? FileManager.default.removeItem(at: to)
                    try FileManager.default.moveItem(at: tmp, to: to)
                    return to
                } catch { last = error }
            }
            if last is NotThere { break }
        }
        throw last
    }

    /// Deletes what no pack names any more.
    func tidy(keep: Set<String>) {
        for f in (try? FileManager.default.contentsOfDirectory(atPath: dir.path)) ?? [] where !keep.contains(f) && coming[f] == nil {
            try? FileManager.default.removeItem(at: dir.appendingPathComponent(f))
        }
    }
}

/// An installed pack, ready to be read from any thread.
final class OpenPack: @unchecked Sendable {
    let id: String, build: Int, dir: URL
    private let items: [String: PackSet.Item], res: ResList?, store: ResStore, branch: String
    private let lock = NSLock()
    private var followed: Set<String> = []

    init(id: String, dir: URL, set: PackSet, branch: String, store: ResStore) throws {
        self.id = id; build = set.build; self.dir = dir; self.store = store; self.branch = branch
        items = Dictionary(set.files.map { ($0.path, $0) }) { a, _ in a }
        let list = dir.appendingPathComponent("res-list.json")
        res = items["res-list.json"] == nil ? nil : try JSONDecoder().decode(ResList.self, from: Data(contentsOf: list))
    }

    static let releases = "https://github.com/phexdsa-ui/pointella/releases/download/"
    static let tags = ["res", "res-2", "res-3", "res-4"] // the same as in android/tools/upload-res.sh
    static func addresses(res sha: String) -> [URL] { tags.map { URL(string: "\(releases)\($0)/\(sha)")! } }

    /// A file over 1 MB, or one of an app's many voices, is in the Android app itself, not in its set: here it comes from where that build took it,
    /// or from the site. Its hash decides, not the place.
    static func addresses(stay path: String, branch: String) -> [URL] {
        let enc = { (s: String) in s.addingPercentEncoding(withAllowedCharacters: .urlPathAllowed) ?? s }
        if path.hasPrefix("vendor/npm/") { return [URL(string: "https://cdn.jsdelivr.net/npm/" + enc(String(path.dropFirst(11))))!] }
        let raw = "https://raw.githubusercontent.com/phexdsa-ui/pointella/"
        return [branch, "main"].map { URL(string: "\(raw)\($0)/\(enc(path))")! } + [URL(string: "https://phexdsa-ui.github.io/pointella/" + enc(path))!]
    }

    /// The file of a path: in the pack, or a big one, downloaded first when it is not here yet. nil: the pack has none.
    func file(_ path: String) async throws -> URL? {
        if let f = items[path] {
            if f.stay != true { return dir.appendingPathComponent(path) }
            return try await store.get(f.sha, f.size, from: OpenPack.addresses(stay: path, branch: branch))
        }
        guard let f = res?.files[path], isHash(f.sha) else { return nil }
        let url = try await store.get(f.sha, f.size, from: OpenPack.addresses(res: f.sha))
        follow(f.bundle)
        return url
    }

    /// The first file of a bundle brings the rest along in the background (but for `each`).
    private func follow(_ bundle: String) {
        guard let res, res.bundles[bundle]?.each != true else { return }
        lock.lock(); let new = followed.insert(bundle).inserted; lock.unlock()
        guard new else { return }
        let all = res.files.values.filter { $0.bundle == bundle && isHash($0.sha) && store.have($0.sha, $0.size) == nil }
        Task.detached(priority: .utility) { [store] in
            for f in all { guard (try? await store.get(f.sha, f.size, from: OpenPack.addresses(res: f.sha))) != nil else { return } }
        }
    }

    static let atOnce = 8
    /// The files that are not in the bundle, fetched with the pack, so it starts without the internet. Several at once: the Scene editor has 2400 voices.
    func stays(_ progress: (Double) -> Void) async throws {
        let all = items.values.filter { $0.stay == true }
        var next = all.makeIterator(), done = 0
        try await withThrowingTaskGroup(of: Void.self) { [store, branch] group in
            func more() {
                guard let f = next.next() else { return }
                group.addTask { _ = try await store.get(f.sha, f.size, from: OpenPack.addresses(stay: f.path, branch: branch)) }
            }
            for _ in 0..<OpenPack.atOnce { more() }
            while try await group.next() != nil { done += 1; progress(Double(done) / Double(all.count)); more() }
        }
    }

    var hashes: Set<String> { Set(items.values.filter { $0.stay == true }.map(\.sha)).union(res?.files.values.map(\.sha) ?? []) }
    /// Bytes this pack has on the iPad.
    var bytes: Int {
        items.values.reduce(0) { $0 + ($1.stay == true && store.have($1.sha, $1.size) == nil ? 0 : $1.size) }
            + Dictionary((res?.files.values).map { $0.map { ($0.sha, $0.size) } } ?? []) { a, _ in a }.reduce(0) { $0 + (store.have($1.key, $1.value) == nil ? 0 : $1.value) }
    }
}

actor PackStore {
    struct State: Codable, Equatable { var build = 0, ok = false, tries = 0, bad = 0, prev = 0 }
    static let maxTries = 3

    private let root: URL, source: Source, key: String
    nonisolated let res: ResStore
    private var busy: Set<String> = []

    init(root: URL, source: Source = Web(), key: String = Signed.key) {
        self.root = root; self.source = source; self.key = key
        res = ResStore(dir: root.appendingPathComponent("res"), source: source)
        var dir = root; var v = URLResourceValues(); v.isExcludedFromBackup = true // all of it can be downloaded again
        try? FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
        try? dir.setResourceValues(v)
    }

    static let shared = PackStore(root: FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0].appendingPathComponent("Pointella"))

    private func home(_ id: String) -> URL { root.appendingPathComponent("packs").appendingPathComponent(id) }
    func state(_ id: String) -> State {
        (try? JSONDecoder().decode(State.self, from: Data(contentsOf: home(id).appendingPathComponent("state.json")))) ?? State()
    }
    private func save(_ id: String, _ s: State) throws {
        try FileManager.default.createDirectory(at: home(id), withIntermediateDirectories: true)
        try JSONEncoder().encode(s).write(to: home(id).appendingPathComponent("state.json"), options: .atomic)
    }

    /// A file with its signature beside it, checked before anything in it is read.
    private func signed(_ url: String) async throws -> Data {
        guard let u = URL(string: url), let s = URL(string: url + ".sig") else { throw PackError("a wrong address") }
        let (d, g) = try await again { [source] in
            async let list = source.data(u), sig = source.data(s)
            return try await (list, sig)
        }
        guard Signed.ok(d, g, key: key) else { throw PackError("the signature is not ours, so nothing was taken") }
        return d
    }

    // ---- the catalog ----

    private var catalogFile: URL { root.appendingPathComponent("packs.json") }
    /// The newest list of packs this iPad has: the app's own, or a newer one it downloaded.
    func catalog(own: Data) throws -> Catalog { try Catalog.read(catalogData(own: own)) }
    /// The same as it was written: the page reads more of it than the app does.
    func catalogData(own: Data) throws -> Data {
        let mine = try Catalog.read(own)
        guard let d = try? Data(contentsOf: catalogFile), let c = try? Catalog.read(d), (c.build ?? 0) >= (mine.build ?? 0) else { return own }
        return d
    }
    func refreshCatalog(own: Data) async throws -> Catalog {
        let d = try await signed(OpenPack.releases + "ipad/packs.json"), c = try Catalog.read(d)
        if (c.build ?? 0) >= (try catalog(own: own).build ?? 0) { try d.write(to: catalogFile, options: .atomic) } // an older one is never taken
        return try catalog(own: own)
    }

    // ---- the app's own page ----

    private static func fits(_ s: PackSet, _ level: Int) -> Bool { s.app == "home" && (s.native.flatMap { Int($0) } ?? .max) <= level }
    /// The downloaded page, when it is newer than the one in the app and asks nothing of it that it can't do.
    func home(build: Int, level: Int) -> OpenPack? {
        guard state("home").build > build, let p = try? open(Catalog.home), p.build > build,
              let d = try? Data(contentsOf: p.dir.appendingPathComponent(".list.json")), let s = try? PackSet.read(d), PackStore.fits(s, level) else { return nil }
        return p
    }
    /// Downloads a newer one. true: there is one now, to be shown at the next good moment
    func refreshHome(build: Int, level: Int) async throws -> Bool {
        let s = state("home"), l = try await list(Catalog.home).1
        guard l.build > max(build, s.build), l.build != s.bad, PackStore.fits(l, level) else { return false }
        try await install(Catalog.home) { _, _ in }
        return true
    }

    // ---- packs ----

    private func list(_ p: Catalog.Pack) async throws -> (Data, PackSet) {
        let d = try await signed("\(OpenPack.releases)\(p.release)/web-\(p.app).json"), s = try PackSet.read(d)
        guard s.app == p.app else { throw PackError("that is another game's pack") }
        return (d, s)
    }

    /// The newer build of an installed pack, or nil.
    func newer(_ p: Catalog.Pack) async throws -> Int? {
        let s = state(p.id), b = try await list(p).1.build
        return b > s.build && b != s.bad ? b : nil
    }

    /// Downloads the newest build and switches to it once all of it is right. stage: "download", "unpack", "models"
    func install(_ p: Catalog.Pack, _ say: @escaping @Sendable (String, Double) -> Void) async throws {
        guard busy.insert(p.id).inserted else { throw PackError("it is being downloaded already") }
        defer { busy.remove(p.id) }
        say("download", 0)
        let (data, set) = try await list(p)
        var s = state(p.id)
        guard set.build > s.build else { return }
        guard let url = URL(string: "\(OpenPack.releases)\(p.release)/web-\(p.app).bin") else { throw PackError("a wrong address") }
        let gz = try await again { [source] in try await source.file(url) { say("download", $0) } }
        defer { try? FileManager.default.removeItem(at: gz) }
        guard try hashOf(gz) == set.bundle.sha else { throw PackError("the download failed its check, try again") }
        say("unpack", 0)
        let part = home(p.id).appendingPathComponent("new"), to = home(p.id).appendingPathComponent(String(set.build))
        defer { try? FileManager.default.removeItem(at: part) }
        try set.unpack(gz, into: part)
        try data.write(to: part.appendingPathComponent(".list.json"))
        say("models", 0)
        try await OpenPack(id: p.id, dir: part, set: set, branch: p.branch ?? "main", store: res).stays { say("models", $0) }
        try? FileManager.default.removeItem(at: to)
        try FileManager.default.moveItem(at: part, to: to)
        s = state(p.id)
        s = State(build: set.build, ok: false, tries: 0, bad: s.bad, prev: s.ok ? s.build : s.prev)
        try save(p.id, s)
        clean(p.id, s)
    }

    private func read(_ p: Catalog.Pack, _ build: Int) throws -> OpenPack {
        let dir = home(p.id).appendingPathComponent(String(build))
        return try OpenPack(id: p.id, dir: dir, set: PackSet.read(Data(contentsOf: dir.appendingPathComponent(".list.json"))), branch: p.branch ?? "main", store: res)
    }

    /// The pack as it stands, to look at. nil: not installed
    func look(_ p: Catalog.Pack) -> OpenPack? { let s = state(p.id); return s.build > 0 ? try? read(p, s.build) : nil }

    /// The pack to play. A build that did not start three times gives way to the one before.
    func open(_ p: Catalog.Pack) throws -> OpenPack {
        var s = state(p.id)
        if s.build > 0, !s.ok {
            if s.tries >= PackStore.maxTries { s = try drop(p.id) } else { s.tries += 1; try save(p.id, s) }
        }
        guard s.build > 0 else { throw PackError("It is not on this iPad. Get it first.") }
        return try read(p, s.build)
    }

    /// Its page runs (window.__started): this build is trusted from now on.
    func started(_ id: String, _ build: Int) {
        var s = state(id)
        guard s.build == build, !s.ok else { return }
        s.ok = true; s.tries = 0; s.prev = 0
        try? save(id, s); clean(id, s)
    }

    /// The build in use does not start: back to the one before, and it is not offered again.
    @discardableResult func drop(_ id: String) throws -> State {
        var s = state(id)
        guard !s.ok else { return s }
        s = State(build: s.prev, ok: s.prev > 0, tries: 0, bad: s.build, prev: 0)
        try save(id, s); clean(id, s)
        return s
    }

    func remove(_ id: String, rest: [Catalog.Pack]) async {
        guard !busy.contains(id) else { return }
        try? FileManager.default.removeItem(at: home(id))
        await tidy(rest.filter { $0.id != id })
    }

    /// Big files no installed pack names go.
    func tidy(_ packs: [Catalog.Pack]) async {
        guard busy.isEmpty else { return }
        var keep: Set<String> = []
        for p in packs + [Catalog.home] {
            let s = state(p.id)
            for b in [s.build, s.prev] where b > 0 {
                guard let o = try? read(p, b) else { return } // not readable: rather keep all
                keep.formUnion(o.hashes)
            }
        }
        await res.tidy(keep: keep)
    }

    private func clean(_ id: String, _ s: State) {
        let keep = ["state.json", String(s.build), String(s.prev)]
        for f in (try? FileManager.default.contentsOfDirectory(atPath: home(id).path)) ?? [] where !keep.contains(f) {
            try? FileManager.default.removeItem(at: home(id).appendingPathComponent(f))
        }
    }
}
