import UIKit
import WebKit

/// The app's own page (games/ipad.html): the games there are, with what to do for each. It is in the app itself, and a newer one comes
/// signed from the release `ipad`, like a pack. The page asks through window.webkit.messageHandlers.core (each message has an answer) and
/// hears news in window.coreSays.
final class HomeView: PageView, WKScriptMessageHandlerWithReply {
    /// What a page may ask of this app. Raised together with LEVEL in ios/tools/home.mjs when the page needs something new from it.
    static let level = 1
    static let startSeconds = 20, slowSeconds = 120 // from when the page is there; and for one that never gets there
    private let store: PackStore, folder: URL, shown: Shown
    private var fresh = false, watch: Timer?, looks = 0, waits = 0, getting = 0
    /// The downloaded page in use; its files are asked for from any thread.
    private final class Shown: @unchecked Sendable {
        private let lock = NSLock()
        private var _pack: OpenPack?
        var pack: OpenPack? { get { lock.withLock { _pack } } set { lock.withLock { _pack = newValue } } }
    }
    private var newer: [String: Int] = [:]
    private var problem = ""
    private(set) weak var game: GameView?
    private var own: Data { (try? Data(contentsOf: folder.appendingPathComponent("packs.json"))) ?? Data() }
    static var build: Int { Int(Bundle.main.infoDictionary?["CFBundleVersion"] as? String ?? "") ?? 0 }

    init(store: PackStore = .shared, folder: URL = Bundle.main.resourceURL!.appendingPathComponent("home")) {
        let shown = Shown()
        self.store = store; self.folder = folder; self.shown = shown
        super.init(host: "app", page: Catalog.home.page, files: PackFiles(host: "app") { path in
            if let p = shown.pack, let f = try await p.file(path) { return f }
            let f = folder.appendingPathComponent(path)
            return FileManager.default.fileExists(atPath: f.path) ? f : nil
        })
    }
    required init?(coder: NSCoder) { fatalError("made in code only") }

    /// The newest page there is. One that does not say window.__started gives way to the app's own.
    override func load() {
        Task {
            watch?.invalidate(); fresh = false; looks = 0; waits = 0
            shown.pack = await store.home(build: HomeView.build, level: HomeView.level)
            show()
            guard let p = shown.pack else { return }
            watch = Timer.scheduledTimer(withTimeInterval: 1, repeats: true) { [weak self] _ in MainActor.assumeIsolated { self?.look(p) } }
        }
    }
    private func show() { super.load() }
    private func look(_ p: OpenPack) {
        guard UIApplication.shared.applicationState == .active, game == nil else { return }
        waits += 1
        if waits >= HomeView.slowSeconds { giveUp(); return }
        // a busy iPad can need long to open any page: that is not this page's fault, so its time starts when it is there
        web.evaluateJavaScript("window.__started === true ? 'runs' : location.protocol === 'pointella:' && document.readyState === 'complete' ? 'there' : ''") { [weak self] at, _ in
            guard let self, self.watch?.isValid == true else { return }
            if at as? String == "there" { self.looks += 1 }
            if at as? String == "runs" { self.watch?.invalidate(); Task { await self.store.started("home", p.build) } }
            else if self.looks >= HomeView.startSeconds { self.giveUp() }
        }
    }
    private func giveUp() {
        watch?.invalidate()
        Task { if await !store.state("home").ok { _ = try? await store.drop("home"); load() } }
    }
    /// A new page shows when nobody is in the middle of something.
    private func showFresh() { if fresh, getting == 0, game == nil { load() } }
    override func viewDidLoad() {
        super.viewDidLoad()
        NotificationCenter.default.addObserver(forName: UIApplication.willEnterForegroundNotification, object: nil, queue: .main) { [weak self] _ in MainActor.assumeIsolated { self?.showFresh() } }
    }
    /// A big game can cost this page its process while it is out of sight.
    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) { load() }

    override func prepare(_ c: WKWebViewConfiguration) {
        c.userContentController.addUserScript(WKUserScript(source: "window.Android = Object.freeze({});", injectionTime: .atDocumentStart, forMainFrameOnly: true)) // in an app: no full screen key
        c.userContentController.addScriptMessageHandler(self, contentWorld: .page, name: "core")
    }

    func userContentController(_ c: WKUserContentController, didReceive m: WKScriptMessage) async -> (Any?, String?) {
        guard let b = m.body as? [String: Any], m.frameInfo.isMainFrame, m.frameInfo.securityOrigin.host == "app" else { return (nil, "not for you") }
        do {
            switch b["do"] as? String {
            case "state": return (await state(), nil)
            case "check": try await check(); return (await state(), nil)
            case "outside": openOutside((b["url"] as? String).flatMap(URL.init(string:))); return (true, nil)
            case "get": getting += 1; defer { getting -= 1 }; try await get(pack(b)); return (await state(), nil)
            case "open": try await open(pack(b), item: b["item"] as? String); return (true, nil)
            case "remove":
                let p = try await pack(b); await store.remove(p.id, rest: try await store.catalog(own: own).packs); newer[p.id] = nil
                return (await state(), nil)
            default: return (nil, "no such thing")
            }
        } catch { return (nil, HomeView.words(error)) }
    }

    static func words(_ e: Error) -> String {
        if e is NotThere { return "It is not there right now. Try again in a few minutes." }
        if let u = e as? URLError { return u.code == .notConnectedToInternet ? "There is no internet right now." : "The connection dropped. Try again." }
        return e.localizedDescription
    }

    private func pack(_ b: [String: Any]) async throws -> Catalog.Pack {
        let id = b["id"] as? String
        guard let p = try await store.catalog(own: own).packs.first(where: { $0.id == id }) else { throw PackError("no such game") }
        return p
    }

    func state() async -> [String: Any] {
        // what the list says goes to the page as it is, so the list can say more without a new app
        guard let d = try? await store.catalogData(own: own), let c = try? Catalog.read(d), var all = (try? JSONSerialization.jsonObject(with: d)) as? [String: Any],
              let raw = all["packs"] as? [[String: Any]], raw.count == c.packs.count else { return ["build": HomeView.build, "packs": [], "problem": "The list of games is broken."] }
        var packs: [[String: Any]] = []
        for (p, said) in zip(c.packs, raw) {
            let at = await store.look(p)
            packs.append(said.merging(["id": p.id, "title": p.title, "text": p.text, "art": p.art ?? "", "build": at?.build ?? 0, "bytes": at?.bytes ?? 0,
                          "newer": at == nil ? 0 : newer[p.id] ?? 0, "fits": (p.core ?? 0) <= HomeView.build]) { $1 })
        }
        defer { problem = "" }
        all.merge(["build": HomeView.build, "core": c.core ?? 0, "packs": packs, "problem": problem]) { $1 }
        return all
    }

    private func check() async throws {
        let c = try await store.refreshCatalog(own: own)
        for p in c.packs where await store.state(p.id).build > 0 { if let n = try? await store.newer(p) { newer[p.id] = n } } // one that is not there stops no other
        if (try? await store.refreshHome(build: HomeView.build, level: HomeView.level)) == true { fresh = true }
    }

    private func get(_ p: Catalog.Pack) async throws {
        guard (p.core ?? 0) <= HomeView.build else { throw PackError("This game needs the newer Pointella app.") }
        var last = -1
        try await store.install(p) { [weak self] stage, at in
            Task { @MainActor in
                let pct = Int(at * 100), now = (stage == "download" ? 0 : stage == "unpack" ? 1 : 2) * 1000 + pct
                guard now > last else { return } // they may come out of order
                last = now
                self?.tell(["id": p.id, "stage": stage, "pct": pct])
            }
        }
        newer[p.id] = nil
        await store.tidy(try await store.catalog(own: own).packs)
    }

    private func tell(_ what: [String: Any]) {
        guard let d = try? JSONSerialization.data(withJSONObject: what), let s = String(data: d, encoding: .utf8) else { return }
        web.evaluateJavaScript("window.coreSays && coreSays(\(s))")
    }

    func open(_ p: Catalog.Pack, item: String? = nil) async throws {
        guard game == nil, presentedViewController == nil else { return }
        guard let page = p.page(of: item) else { throw PackError("no such page") }
        let g = GameView(pack: try await store.open(p), page: page, store: store)
        g.failed = { [weak self, weak g] why in
            self?.problem = why; g?.goHome(); self?.tell(["refresh": true])
        }
        game = g
        present(g, animated: true)
    }

    override func viewWillAppear(_ animated: Bool) { super.viewWillAppear(animated); if fresh { Task { showFresh() } } else { tell(["refresh": true]) } } // back from a game: it may have brought files

    #if DEBUG
    private var asked = false
    /// For the simulator run on GitHub (.github/workflows/ios.yml): -pack lms gets and opens it with no tap. -item: one of its items.
    /// -from: another release its set is in (a branch's preview).
    override func viewDidAppear(_ animated: Bool) {
        super.viewDidAppear(animated)
        guard let id = UserDefaults.standard.string(forKey: "pack"), !asked else { return }
        asked = true
        Task {
            let said = UserDefaults.standard
            do {
                var p = try await pack(["id": id]); if let r = said.string(forKey: "from") { p.release = r }
                try await get(p); try await open(p, item: said.string(forKey: "item"))
            } catch { fputs("PACK FAILED \(error)\n", stderr) }
        }
    }
    #endif
}
