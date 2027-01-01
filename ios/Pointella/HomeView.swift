import UIKit
import WebKit

/// The app's own page (games/ipad.html, in the app itself): the games there are, with what to do for each. The page asks through
/// window.webkit.messageHandlers.core (each message has an answer) and hears news in window.coreSays.
final class HomeView: PageView, WKScriptMessageHandlerWithReply {
    private let store: PackStore, folder: URL
    private var newer: [String: Int] = [:]
    private var problem = ""
    private(set) weak var game: GameView?
    private var own: Data { (try? Data(contentsOf: folder.appendingPathComponent("packs.json"))) ?? Data() }
    static var build: Int { Int(Bundle.main.infoDictionary?["CFBundleVersion"] as? String ?? "") ?? 0 }

    init(store: PackStore = .shared, folder: URL = Bundle.main.resourceURL!.appendingPathComponent("home")) {
        self.store = store; self.folder = folder
        super.init(host: "app", page: "games/ipad.html", files: PackFiles(host: "app") { path in
            let f = folder.appendingPathComponent(path)
            return FileManager.default.fileExists(atPath: f.path) ? f : nil
        })
    }
    required init?(coder: NSCoder) { fatalError("made in code only") }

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
            case "get": try await get(pack(b)); return (await state(), nil)
            case "open": try await open(pack(b)); return (true, nil)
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
        guard let c = try? await store.catalog(own: own) else { return ["build": HomeView.build, "packs": [], "problem": "The list of games is broken."] }
        var packs: [[String: Any]] = []
        for p in c.packs {
            let at = await store.look(p)
            packs.append(["id": p.id, "title": p.title, "text": p.text, "art": p.art ?? "", "build": at?.build ?? 0, "bytes": at?.bytes ?? 0,
                          "newer": at == nil ? 0 : newer[p.id] ?? 0, "fits": (p.core ?? 0) <= HomeView.build])
        }
        defer { problem = "" }
        return ["build": HomeView.build, "core": c.core ?? 0, "packs": packs, "problem": problem]
    }

    private func check() async throws {
        let c = try await store.refreshCatalog(own: own)
        for p in c.packs where await store.state(p.id).build > 0 { newer[p.id] = try await store.newer(p) }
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

    func open(_ p: Catalog.Pack) async throws {
        guard game == nil, presentedViewController == nil else { return }
        let g = GameView(pack: try await store.open(p), page: p.page, store: store)
        g.failed = { [weak self, weak g] why in
            self?.problem = why; g?.goHome(); self?.tell(["refresh": true])
        }
        game = g
        present(g, animated: true)
    }

    override func viewWillAppear(_ animated: Bool) { super.viewWillAppear(animated); tell(["refresh": true]) } // back from a game: it may have brought files

    #if DEBUG
    private var asked = false
    /// For the simulator run on GitHub (.github/workflows/ios.yml): -pack lms gets and opens it with no tap.
    override func viewDidAppear(_ animated: Bool) {
        super.viewDidAppear(animated)
        guard let id = UserDefaults.standard.string(forKey: "pack"), !asked else { return }
        asked = true
        Task {
            do { let p = try await pack(["id": id]); try await get(p); try await open(p) } catch { print("PACK FAILED \(error)") }
        }
    }
    #endif
}
