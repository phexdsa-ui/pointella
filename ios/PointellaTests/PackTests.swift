import Network
import WebKit
import XCTest
@testable import Pointella

/// Packs made by ios/tools/test-packs.mjs (the same tools as the real ones), handed out as if they came from GitHub.
final class Shelf: Source, @unchecked Sendable {
    static let dir = URL(fileURLWithPath: #filePath).deletingLastPathComponent().deletingLastPathComponent().appendingPathComponent("build/test-packs")
    static let key = try! String(contentsOf: dir.appendingPathComponent("key.txt"), encoding: .utf8)
    private let lock = NSLock()
    private var _home = "none", _now = "build-5", _asked: [String] = [], _offline = false, _drops = 0
    var now: String { get { lock.withLock { _now } } set { lock.withLock { _now = newValue } } }
    /// Which page of the app's own is out: none, home, home-bad
    var home: String { get { lock.withLock { _home } } set { lock.withLock { _home = newValue } } }
    var offline: Bool { get { lock.withLock { _offline } } set { lock.withLock { _offline = newValue } } }
    /// So many of the next downloads break off.
    var drops: Int { get { lock.withLock { _drops } } set { lock.withLock { _drops = newValue } } }
    var asked: [String] { lock.withLock { _asked } }

    private func place(_ url: URL) throws -> URL {
        if offline { throw URLError(.notConnectedToInternet) }
        if lock.withLock({ _drops -= 1; return _drops >= 0 }) { throw URLError(.networkConnectionLost) }
        lock.withLock { _asked.append(url.absoluteString) }
        let name = url.lastPathComponent, d = Shelf.dir
        let f: URL
        if url.path.contains("/download/ipad/"), name.hasPrefix("web-home") { f = d.appendingPathComponent("\(home)/\(name)") }
        else if url.path.contains("/download/ipad/") { f = d.appendingPathComponent(name) }
        else if url.path.contains("/download/toy/") { f = d.appendingPathComponent("\(now)/set/\(name)") }
        else if url.path.contains("/download/res-2/") { f = d.appendingPathComponent("\(now)/res/\(name)") } // not in `res`: the next one is asked
        else if name == "big.bin", url.path.contains("/live/media/") { f = d.appendingPathComponent("\(now)/big.bin") }
        else if name.hasSuffix(".ogg"), url.host == "phexdsa-ui.github.io" { f = d.appendingPathComponent("\(now)/voices/\(name)") } // only the site has them
        else { throw NotThere() }
        guard FileManager.default.fileExists(atPath: f.path) else { throw NotThere() }
        return f
    }
    func data(_ url: URL) async throws -> Data { try Data(contentsOf: place(url)) }
    func file(_ url: URL, _ progress: @escaping @Sendable (Double) -> Void) async throws -> URL {
        let to = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
        try FileManager.default.copyItem(at: place(url), to: to); progress(1); return to
    }
}

final class PackTests: XCTestCase {
    let toy = Catalog.Pack(id: "toy", app: "toy", title: "Toy", text: "t", page: "games/toy.html", release: "toy", branch: "live", art: nil, core: nil, items: [.init(id: "two", page: "games/toy.html?n=2")])
    var root: URL!, shelf: Shelf!, store: PackStore!
    override func setUp() {
        root = FileManager.default.temporaryDirectory.appendingPathComponent("packs-\(UUID().uuidString)")
        shelf = Shelf(); store = PackStore(root: root, source: shelf, key: Shelf.key)
    }
    override func tearDown() { try? FileManager.default.removeItem(at: root) }
    private func text(_ p: OpenPack, _ path: String) async throws -> String? { try await p.file(path).map { try String(contentsOf: $0, encoding: .utf8) } }
    private func fails(_ what: () async throws -> Void) async -> Bool { do { try await what(); return false } catch { return true } }
    private func stored() -> Int { ((try? FileManager.default.contentsOfDirectory(atPath: root.appendingPathComponent("res").path)) ?? []).count }

    // ---- what is refused ----

    func testPathsStayInside() {
        for p in ["../a", "a/../../b", "/etc/x", "a//b", "a/./b", "", "a\\b", "a/"] { XCTAssertNil(safePath(p), p) }
        XCTAssertEqual(safePath("games/lms/ui.js"), "games/lms/ui.js")
    }
    func testOnlyOurSignature() throws {
        let d = try Data(contentsOf: Shelf.dir.appendingPathComponent("packs.json")), s = try Data(contentsOf: Shelf.dir.appendingPathComponent("packs.json.sig"))
        XCTAssertTrue(Signed.ok(d, s, key: Shelf.key))
        XCTAssertFalse(Signed.ok(d, s), "another key's")
        XCTAssertFalse(Signed.ok(d + Data([32]), s, key: Shelf.key), "changed by one byte")
        XCTAssertFalse(Signed.ok(d, Data("nonsense".utf8), key: Shelf.key))
    }
    func testUnsignedPackIsNotTaken() async {
        let strict = PackStore(root: root, source: shelf) // knows only the real key
        let refused = await fails { try await strict.install(self.toy) { _, _ in } }, s = await strict.state("toy")
        XCTAssertTrue(refused); XCTAssertEqual(s.build, 0)
        XCTAssertFalse(shelf.asked.contains { $0.hasSuffix(".bin") }, "nothing more was even downloaded")
    }
    func testWrongBundleChangesNothing() async throws {
        try await store.install(toy) { _, _ in }
        shelf.now = "bad"
        let refused = await fails { try await self.store.install(self.toy) { _, _ in } }, s = await store.state("toy")
        XCTAssertTrue(refused); XCTAssertEqual(s.build, 5)
        let word = try await text(store.open(toy), "games/toy/word.js"); XCTAssertTrue(word!.contains("five"))
    }
    func testWrongFileInABundle() throws {
        var l = try JSONSerialization.jsonObject(with: Data(contentsOf: Shelf.dir.appendingPathComponent("build-5/set/web-toy.json"))) as! [String: Any]
        var f = l["files"] as! [[String: Any]]; let i = f.firstIndex { $0["path"] as! String == "games/toy/word.js" }!
        f[i]["sha"] = String(repeating: "0", count: 64); l["files"] = f
        let set = try PackSet.read(JSONSerialization.data(withJSONObject: l))
        XCTAssertThrowsError(try set.unpack(Shelf.dir.appendingPathComponent("build-5/set/web-toy.bin"), into: root.appendingPathComponent("x")))
        f[i]["path"] = "../out.js"; l["files"] = f
        XCTAssertThrowsError(try PackSet.read(JSONSerialization.data(withJSONObject: l)))
    }

    // ---- a pack's life ----

    func testInstallAndBigFilesOnce() async throws {
        try await store.install(toy) { _, _ in }
        let p = try await store.open(toy)
        let word = try await text(p, "games/toy/word.js"), empty = try await text(p, "games/toy/none.js"), gone = try await p.file("games/other.js")
        XCTAssertTrue(word!.contains("five")); XCTAssertEqual(empty, ""); XCTAssertNil(gone)
        let big = try await p.file("media/big.bin"); XCTAssertEqual(try Data(contentsOf: big!).count, 1_200_000)
        let c = try await text(p, "each/c.glb"); XCTAssertEqual(c, "model c")
        XCTAssertEqual(stored(), 42, "only the one asked for, the big one and the voices")
        let a = try await text(p, "models/a.glb"); XCTAssertEqual(a, "model a")
        for _ in 0..<600 where stored() < 44 { try await Task.sleep(nanoseconds: 100_000_000) } // five seconds were too few on a busy Mac
        XCTAssertEqual(stored(), 44, "the rest of its bundle came along; asked for: \(shelf.asked.suffix(4))")
        shelf.offline = true
        let b = try await text(p, "models/b.glb"); XCTAssertEqual(b, "model b", "without the internet")
        for i in [0, 39] { let v = try await text(p, "voices/\(i).ogg"); XCTAssertEqual(v, "voice \(i)", "a voice, without the internet") }
        let no = await fails { _ = try await p.file("each/d.glb") }; XCTAssertTrue(no)
    }
    func testADroppedConnectionIsTriedAgain() async throws {
        shelf.drops = 3 // the list, its signature, and one more
        try await store.install(toy) { _, _ in }
        let s = await store.state("toy"); XCTAssertEqual(s.build, 5)
        shelf.now = "build-6"; shelf.drops = 1000
        let gone = await fails { try await self.store.install(self.toy) { _, _ in } }; XCTAssertTrue(gone, "not for ever")
        let same = await store.state("toy"); XCTAssertEqual(same.build, 5)
    }
    func testUpdateWayBackAndTidy() async throws {
        try await store.install(toy) { _, _ in }
        await store.started("toy", 5)
        var n = try await store.newer(toy); XCTAssertNil(n)
        shelf.now = "build-6"
        n = try await store.newer(toy); XCTAssertEqual(n, 6)
        try await store.install(toy) { _, _ in }
        for _ in 0..<PackStore.maxTries { let b = try await store.open(toy).build; XCTAssertEqual(b, 6) }
        let back = try await store.open(toy).build; XCTAssertEqual(back, 5, "three starts without a word: back to the one before")
        n = try await store.newer(toy); XCTAssertNil(n, "and the bad one is not offered again")
        await store.tidy([toy]); XCTAssertEqual(stored(), 41, "its big file went, what both builds have stayed")
        await store.remove("toy", rest: [toy]); XCTAssertEqual(stored(), 0)
        let s = await store.state("toy"); XCTAssertEqual(s.build, 0)
    }
    func testAStartedBuildStays() async throws {
        try await store.install(toy) { _, _ in }
        _ = try await store.open(toy); await store.started("toy", 5)
        for _ in 0..<5 { let b = try await store.open(toy).build; XCTAssertEqual(b, 5) }
    }
    func testCatalog() async throws {
        let own = Data(#"{"v":1,"kind":"ios-packs","build":3,"packs":[]}"#.utf8), newer = Data(#"{"v":1,"kind":"ios-packs","build":12,"packs":[]}"#.utf8)
        var c = try await store.refreshCatalog(own: own); XCTAssertEqual(c.packs, [toy]); XCTAssertEqual(c.core, 9)
        c = try await store.refreshCatalog(own: newer); XCTAssertEqual(c.build, 12, "an older list is never taken")
        XCTAssertEqual(toy.page(of: "two"), "games/toy.html?n=2"); XCTAssertEqual(toy.page(of: nil), toy.page); XCTAssertNil(toy.page(of: "three"))
        for bad in ["../x", "app", "home", "A b", ""] { XCTAssertThrowsError(try Catalog.read(Data(#"{"v":1,"kind":"ios-packs","packs":[{"id":"\#(bad)","app":"a","title":"","text":"","page":"a.html","release":"r"}]}"#.utf8)), bad) }
    }

    /// The app's own page is updated like a pack, but only by one that asks nothing of the app that it can't do.
    func testANewerHomePage() async throws {
        var h = await store.home(build: 50, level: 1); XCTAssertNil(h)
        shelf.home = "home"
        var new = try await store.refreshHome(build: 50, level: 0); XCTAssertFalse(new, "it needs a newer app")
        new = try await store.refreshHome(build: 1_000_000, level: 1); XCTAssertFalse(new, "the app's own is newer")
        new = try await store.refreshHome(build: 50, level: 1); XCTAssertTrue(new)
        new = try await store.refreshHome(build: 50, level: 1); XCTAssertFalse(new, "once")
        h = await store.home(build: 50, level: 1); XCTAssertEqual(h?.build, 999_999)
        h = await store.home(build: 1_000_000, level: 1); XCTAssertNil(h, "a newer app brings its own")
        await store.tidy([toy]); let page = try await text(OpenPack(id: "home", dir: root.appendingPathComponent("packs/home/999999"), set: PackSet.read(Data(contentsOf: root.appendingPathComponent("packs/home/999999/.list.json"))), branch: "main", store: store.res), "games/ipad.html")
        XCTAssertTrue(page!.contains("fresh home"))
    }
    func testFileNames() {
        XCTAssertEqual(GameView.fileName("my ship.json"), "my ship.json"); XCTAssertEqual(GameView.fileName("../../a/b.json"), "-..-a-b.json"); XCTAssertEqual(GameView.fileName(".."), "pointella.json")
    }

    // ---- how files go out ----

    func testRanges() {
        XCTAssertNil(Served.range(nil, 10)); XCTAssertEqual(Served.range("bytes=2-4", 10), 2..<5); XCTAssertEqual(Served.range("bytes=7-", 10), 7..<10)
        XCTAssertEqual(Served.range("bytes=-3", 10), 7..<10); XCTAssertEqual(Served.range("bytes=0-99", 10), 0..<10); XCTAssertEqual(Served.range("bytes=10-", 10)?.isEmpty, true)
    }
    func testSignInNumber() {
        XCTAssertEqual(GameView.signInCode(URL(string: "pointella-lms://signin/123456")!), "123456")
        for bad in ["pointella-lms://signin/12345", "pointella-lms://signin/12345a", "pointella-lms://other/123456", "https://signin/123456"] { XCTAssertNil(GameView.signInCode(URL(string: bad)!), bad) }
    }

    // ---- in a real web view ----

    @MainActor private func show(_ v: UIViewController) -> UIWindow {
        let w = UIWindow(windowScene: UIApplication.shared.connectedScenes.first as! UIWindowScene)
        w.rootViewController = v; w.makeKeyAndVisible(); return w
    }
    @MainActor private func wait(_ web: WKWebView, _ js: String, _ seconds: Int = 110) async -> Bool { // GitHub's Macs can need over a minute for a web view
        for _ in 0..<(seconds * 5) {
            if (try? await web.evaluateJavaScript(js)) as? Bool == true { return true }
            try? await Task.sleep(nanoseconds: 200_000_000)
        }
        return false
    }

    @MainActor func testAPackRuns() async throws {
        try await store.install(toy) { _, _ in }
        let g = GameView(pack: try await store.open(toy), page: toy.page, store: store), w = show(g); defer { w.isHidden = true }
        let runs = await wait(g.web, "!!window.got"); XCTAssertTrue(runs)
        let got = try await g.web.callAsyncJavaScript("""
            localStorage.setItem('a', '1');
            const part = await fetch('../models/a.glb', { headers: { Range: 'bytes=0-4' } }), none = await fetch('nothing.js');
            const worker = await new Promise((ok) => { const k = new Worker('toy/worker.js', { type: 'module' }); k.onmessage = (e) => ok(e.data); k.onerror = () => ok(-1); k.postMessage(1); });
            const blob = URL.createObjectURL(new Blob(['a file'])), saved = await (await fetch(blob)).text();
            return { ...window.got, saved, tool: ['save', 'copy', 'pasted'].every((k) => typeof Tool[k] === 'function'), part: part.status + await part.text(), none: none.status, kept: localStorage.getItem('a'), safe: isSecureContext, worker, app: typeof Android.openOutside, gl: !!document.createElement('canvas').getContext('webgl2') };
            """, arguments: [:], in: nil, contentWorld: .page) as! [String: Any]
        XCTAssertEqual(got["three"] as? Int, 3, "three.js from the pack, not from the web"); XCTAssertEqual(got["word"] as? String, "five")
        XCTAssertEqual(got["origin"] as? String, "pointella://toy"); XCTAssertEqual(got["part"] as? String, "206model"); XCTAssertEqual(got["none"] as? Int, 404)
        XCTAssertEqual(got["kept"] as? String, "1"); XCTAssertEqual(got["safe"] as? Bool, true); XCTAssertEqual(got["worker"] as? Int, 2)
        XCTAssertEqual(got["saved"] as? String, "a file", "a tool reads its own file before it saves it"); XCTAssertEqual(got["tool"] as? Bool, true)
        XCTAssertEqual(got["app"] as? String, "function"); XCTAssertEqual(got["gl"] as? Bool, true)
        for _ in 0..<30 { if await store.state("toy").ok { break }; try await Task.sleep(nanoseconds: 200_000_000) }
        let s = await store.state("toy"); XCTAssertTrue(s.ok, "it said that it started")
        XCTAssertFalse(g.wayShown); g.showWay(); XCTAssertTrue(g.wayShown, "the way back to all games")
    }

    /// The game's server lets a page in by this name (ORIGINS in server/lms/main.js).
    @MainActor func testTheNameTheServerSees() async throws {
        try await store.install(toy) { _, _ in }
        let g = GameView(pack: try await store.open(toy), page: toy.page, store: store), w = show(g); defer { w.isHidden = true }
        _ = await wait(g.web, "!!window.got")
        let listener = try NWListener(using: .tcp, on: .any), heard = expectation(description: "a connection"); heard.assertForOverFulfill = false
        nonisolated(unsafe) var request = ""
        listener.newConnectionHandler = { c in
            c.start(queue: .global())
            c.receive(minimumIncompleteLength: 1, maximumLength: 8192) { d, _, _, _ in request = String(decoding: d ?? Data(), as: UTF8.self); heard.fulfill() }
        }
        let ready = expectation(description: "listening"); listener.stateUpdateHandler = { if $0 == .ready { ready.fulfill() } }
        listener.start(queue: .global()); await fulfillment(of: [ready], timeout: 10)
        _ = try await g.web.evaluateJavaScript("window.ws = new WebSocket('ws://localhost:\(listener.port!.rawValue)/lms'); true")
        await fulfillment(of: [heard], timeout: 15); listener.cancel()
        XCTAssertTrue(request.lowercased().contains("origin: pointella://toy\r\n"), request)
    }

    @MainActor func testTheAppsOwnPage() async throws {
        let h = HomeView(store: store), w = show(h); defer { w.isHidden = true }
        let there = await wait(h.web, "document.querySelector('.tile.on[data-pack=\"lms\"] img')?.naturalWidth > 0 && document.getElementById('main').textContent === 'Get' && document.querySelectorAll('.pt-tab').length === 3 && !!document.querySelector('#bg img.on')"); XCTAssertTrue(there)
        let font = try await h.web.callAsyncJavaScript("await document.fonts.load('16px Fredoka'); return document.fonts.check('16px Fredoka') && !document.getElementById('full')", arguments: [:], in: nil, contentWorld: .page) as? Bool
        XCTAssertEqual(font, true)
    }

    /// What the list says reaches the page as it is; a newer page shows at the next start, and one that does not run gives way to the app's own.
    @MainActor func testTheListAndANewPage() async throws {
        let first = HomeView(store: store), w = show(first); defer { w.isHidden = true }
        let own = await wait(first.web, "window.__started === true"); XCTAssertTrue(own)
        let s = await first.state(), lms = (s["packs"] as! [[String: Any]]).first { $0["id"] as? String == "lms" }!
        XCTAssertEqual((s["tabs"] as? [[String: Any]])?.count, 3); XCTAssertEqual(lms["tab"] as? String, "games"); XCTAssertEqual(lms["build"] as? Int, 0); XCTAssertNotNil(lms["tile"])
        shelf.home = "home"
        // the page looks for a newer one by itself when it starts: whoever is first downloads it, and the other hears that it is coming already
        // (that error, thrown through here, was shown as Apple's "InvalidTransition ... failed(deinit)")
        _ = try? await store.refreshHome(build: HomeView.build, level: HomeView.level)
        for _ in 0..<150 { if await store.state("home").build > 0 { break }; try await Task.sleep(nanoseconds: 200_000_000) }
        let new = await store.state("home").build; XCTAssertEqual(new, 999999)
        let second = HomeView(store: store), w2 = show(second); defer { w2.isHidden = true }
        let fresh = await wait(second.web, "document.title === 'fresh home'"); XCTAssertTrue(fresh)
        for _ in 0..<50 { if await store.state("home").ok { break }; try await Task.sleep(nanoseconds: 200_000_000) }
        let kept = await store.state("home"); XCTAssertTrue(kept.ok)
    }
    @MainActor func testANewPageThatDoesNotRun() async throws {
        shelf.home = "home-bad"
        let new = try await store.refreshHome(build: HomeView.build, level: HomeView.level); XCTAssertTrue(new)
        let h = HomeView(store: store), w = show(h); defer { w.isHidden = true }
        let bad = await wait(h.web, "document.title === 'fresh home-bad'"); XCTAssertTrue(bad)
        let back = await wait(h.web, "document.title === 'Pointella' && window.__started === true", HomeView.startSeconds + 60); XCTAssertTrue(back, "the app's own page is back")
        let again = try await store.refreshHome(build: HomeView.build, level: HomeView.level); XCTAssertFalse(again, "and the bad one is not taken again")
    }
}
