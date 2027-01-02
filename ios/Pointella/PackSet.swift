import Compression
import CryptoKit
import Foundation

// What a pack is made of, and the checks before any of it is used (docs/ipad-app.md). A pack is the very set of pages and scripts our
// Android app of that game publishes (android/tools/web-set.mjs): a list, its signature and one bundle. Nothing here touches the network.

struct PackError: LocalizedError {
    let errorDescription: String?
    init(_ text: String) { errorDescription = text }
}

/// Signed with our key (android/tools/sign-sets.mjs), the same one the Android apps know (KEY in WebSet.java; tests/check-lists.mjs compares them).
enum Signed {
    static let key = "MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAE+bVm8a4eeXTcmQIYMDUOZ+Mkgnhc6uMOo4lARgvmaqQppGhrwxhcv8hT4av9PraEkPGr3M6ciZX9s+x5RpIPrQ=="

    static func ok(_ data: Data, _ sig: Data, key: String = Signed.key) -> Bool {
        guard let der = Data(base64Encoded: key), let k = try? P256.Signing.PublicKey(derRepresentation: der),
              let text = String(data: sig, encoding: .utf8)?.trimmingCharacters(in: .whitespacesAndNewlines),
              let raw = Data(base64Encoded: text), let s = try? P256.Signing.ECDSASignature(derRepresentation: raw) else { return false }
        return k.isValidSignature(s, for: data)
    }
}

/// A path inside a pack, or nil when it would lead out of it.
func safePath(_ p: String) -> String? {
    if p.isEmpty || p.hasPrefix("/") || p.contains("\\") || p.contains("\0") { return nil }
    return p.split(separator: "/", omittingEmptySubsequences: false).contains { $0.isEmpty || $0 == "." || $0 == ".." } ? nil : p
}

func isHash(_ s: String) -> Bool { s.utf8.count == 64 && s.utf8.allSatisfy { (48...57).contains($0) || (97...102).contains($0) } }

func hex<D: Sequence>(_ d: D) -> String where D.Element == UInt8 { d.map { String(format: "%02x", $0) }.joined() }

/// The SHA-256 of a file, read piece by piece.
func hashOf(_ file: URL) throws -> String {
    let f = try FileHandle(forReadingFrom: file); defer { try? f.close() }
    var h = SHA256()
    while let d = try f.read(upToCount: 1 << 20), !d.isEmpty { h.update(data: d) }
    return hex(h.finalize())
}

/// The set's list (web-<app>.json).
struct PackSet: Decodable {
    struct Item: Decodable { let path: String; let sha: String; let size: Int; let stay: Bool? }
    struct Bundle: Decodable { let sha: String; let size: Int }
    let v: Int, app: String, build: Int
    let native: String? // for the app's own page: what it asks of the app (HomeView.level)
    let bundle: Bundle
    let files: [Item]
    static let maxBundle = 64 << 20

    /// Read only once its signature was right.
    static func read(_ data: Data) throws -> PackSet {
        let s = try JSONDecoder().decode(PackSet.self, from: data)
        guard s.v == 1 else { throw PackError("this pack needs a newer Pointella app") }
        guard isHash(s.bundle.sha), (0...maxBundle).contains(s.bundle.size) else { throw PackError("the pack's list is broken") }
        for f in s.files where safePath(f.path) == nil || !isHash(f.sha) || f.size < 0 { throw PackError("the pack names a file outside of it") }
        return s
    }

    /// Takes the bundle apart into a new folder. Every file must be whole and match its hash, and nothing may be left over.
    func unpack(_ gz: URL, into dir: URL) throws {
        let fm = FileManager.default
        try? fm.removeItem(at: dir)
        try fm.createDirectory(at: dir, withIntermediateDirectories: true)
        let input = try FileHandle(forReadingFrom: gz); defer { try? input.close() }
        try PackSet.skipGzipHead(input)
        let filter = try InputFilter<Data>(.decompress, using: .zlib) { n in try input.read(upToCount: n) }
        for f in files where f.stay != true {
            let to = dir.appendingPathComponent(f.path)
            try fm.createDirectory(at: to.deletingLastPathComponent(), withIntermediateDirectories: true)
            guard fm.createFile(atPath: to.path, contents: nil) else { throw PackError("no room for the pack") }
            let out = try FileHandle(forWritingTo: to); defer { try? out.close() }
            var h = SHA256(), left = f.size
            while left > 0 {
                guard let d = try filter.readData(ofLength: min(left, 1 << 20)), !d.isEmpty else { throw PackError("the pack ends early") }
                h.update(data: d); try out.write(contentsOf: d); left -= d.count
            }
            guard hex(h.finalize()) == f.sha else { throw PackError("\(f.path) failed its check") }
        }
        if let more = try filter.readData(ofLength: 1), !more.isEmpty { throw PackError("the pack holds more than its list says") }
    }

    private static func skipGzipHead(_ f: FileHandle) throws {
        guard let d = try f.read(upToCount: 10), d.count == 10, d[0] == 0x1f, d[1] == 0x8b, d[2] == 8 else { throw PackError("the pack is not a bundle") }
        let flags = d[3]
        func text() throws { while let b = try f.read(upToCount: 1), b.first != nil, b[0] != 0 {} }
        if flags & 4 != 0, let n = try f.read(upToCount: 2), n.count == 2 { _ = try f.read(upToCount: Int(n[0]) | Int(n[1]) << 8) }
        if flags & 8 != 0 { try text() }
        if flags & 16 != 0 { try text() }
        if flags & 2 != 0 { _ = try f.read(upToCount: 2) }
    }
}

/// The big files of a pack (res-list.json in it): downloaded once, when they are first needed.
struct ResList: Decodable {
    struct File: Decodable { let sha: String; let size: Int; let bundle: String }
    struct Bundle: Decodable { let title: String?; let each: Bool? }
    let bundles: [String: Bundle]
    let files: [String: File]
}

/// What the app offers (ios/packs.json): signed like a pack, so a new game needs no new app.
struct Catalog: Codable {
    struct Pack: Codable, Equatable {
        struct Item: Codable, Equatable { let id: String, page: String }
        let id: String, app: String, title: String, text: String, page: String
        var release: String
        let branch: String?, art: String?, core: Int?   // core: the oldest build of this app it runs in
        var items: [Item]? = nil                        // several things in one pack, each with a page of its own (the films)
        /// The page of an item, or the pack's own.
        func page(of item: String?) -> String? { item == nil ? page : items?.first { $0.id == item }?.page }
    }
    let v: Int, kind: String
    let core: Int?      // the newest build of this app
    let build: Int?
    let packs: [Pack]
    /// The app's own page (games/ipad.html), updated like a pack.
    static let home = Pack(id: "home", app: "home", title: "Pointella", text: "", page: "games/ipad.html", release: "ipad", branch: "main", art: nil, core: nil)

    static func read(_ data: Data) throws -> Catalog {
        let c = try JSONDecoder().decode(Catalog.self, from: data)
        guard c.v == 1, c.kind == "ios-packs" else { throw PackError("not a list of packs") }
        let word = { (s: String) in !s.isEmpty && s != "app" && s != "home" && s.utf8.allSatisfy { (97...122).contains($0) || (48...57).contains($0) || $0 == 45 } }
        for p in c.packs {
            guard word(p.id), word(p.app), word(p.release), safePath(p.page) != nil, (p.items ?? []).allSatisfy({ word($0.id) && safePath($0.page) != nil }), p.branch.map(word) ?? true, p.art.map({ safePath($0) != nil }) ?? true else { throw PackError("a pack with a wrong name") }
        }
        return c
    }
}
