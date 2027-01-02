import UIKit
import WebKit

/// An installed pack on the whole screen. It watches that the page starts (window.__started), and a swipe in from the left edge shows
/// the way back to the app's own page: an iPad has no back key.
final class GameView: PageView, WKScriptMessageHandler, WKScriptMessageHandlerWithReply, UIGestureRecognizerDelegate {
    private let pack: OpenPack, store: PackStore
    private var watch: Timer?, looks = 0, waits = 0, ended = Date.distantPast
    private let way = UIButton(configuration: .filled())
    private var hide: DispatchWorkItem?
    /// The page does not start, said in words; the app's own page shows it.
    var failed: ((String) -> Void)?
    static let startSeconds = 40

    init(pack: OpenPack, page: String, store: PackStore) {
        self.pack = pack; self.store = store
        super.init(host: pack.id, page: page, files: PackFiles(pack: pack))
    }
    required init?(coder: NSCoder) { fatalError("made in code only") }

    // The games ask for window.Android, the name of the bridge on phones, for what a page in an app cannot do by itself.
    // No takePhoto: here the page's own photo field opens the camera. No update: packs update on the app's page.
    static let bridge = """
    (() => { const say = (m) => window.webkit.messageHandlers.game.postMessage(m);
      window.Android = Object.freeze({
        openOutside(url) { say({ do: 'outside', url: String(url) }); },
        share(title, text) { say({ do: 'share', title: String(title), text: String(text) }); },
        close() { say({ do: 'home' }); },
        signInLink() { return true; },
      });
      // a tool saves files and uses what was copied (games/game-app.js; ToolActivity.java on Android). A film says when it is on: here nothing has to change for it
      window.Tool = Object.freeze({
        save(name, text) { say({ do: 'save', name: String(name), text: String(text) }); },
        copy(text) { say({ do: 'copy', text: String(text) }); },
        pasted() { return window.webkit.messageHandlers.asks.postMessage('pasted'); },
      }); })();
    """
    override func prepare(_ c: WKWebViewConfiguration) {
        c.userContentController.addUserScript(WKUserScript(source: GameView.bridge, injectionTime: .atDocumentStart, forMainFrameOnly: false))
        let me = Weak(self)
        c.userContentController.add(me, name: "game")
        c.userContentController.addScriptMessageHandler(me, contentWorld: .page, name: "asks")
    }
    private final class Weak: NSObject, WKScriptMessageHandler, WKScriptMessageHandlerWithReply { // the web view holds its handlers for good
        weak var to: GameView?
        init(_ to: GameView) { self.to = to }
        func userContentController(_ c: WKUserContentController, didReceive m: WKScriptMessage) { to?.userContentController(c, didReceive: m) }
        func userContentController(_ c: WKUserContentController, didReceive m: WKScriptMessage) async -> (Any?, String?) { await to?.userContentController(c, didReceive: m) ?? (nil, "gone") }
    }
    /// What the page asks and waits for.
    func userContentController(_ c: WKUserContentController, didReceive m: WKScriptMessage) async -> (Any?, String?) {
        guard m.frameInfo.securityOrigin.host == pack.id, m.body as? String == "pasted" else { return (nil, "no such thing") }
        return (UIPasteboard.general.string ?? "", nil) // the iPad asks first whether it may
    }
    func userContentController(_ c: WKUserContentController, didReceive m: WKScriptMessage) {
        guard let b = m.body as? [String: Any], m.frameInfo.securityOrigin.host == pack.id else { return }
        switch b["do"] as? String {
        case "outside": openOutside((b["url"] as? String).flatMap(URL.init(string:)))
        case "share": share(b["title"] as? String ?? "", b["text"] as? String ?? "")
        case "home": goHome()
        case "save": save(b["name"] as? String ?? "", b["text"] as? String ?? "")
        case "copy": UIPasteboard.general.string = b["text"] as? String ?? ""
        default: break
        }
    }

    /// The iPad's own "where to" for a file a tool made.
    private func save(_ name: String, _ text: String) {
        guard presentedViewController == nil else { return }
        let to = FileManager.default.temporaryDirectory.appendingPathComponent(GameView.fileName(name))
        guard (try? Data(text.utf8).write(to: to)) != nil else { return }
        present(UIDocumentPickerViewController(forExporting: [to], asCopy: true), animated: true)
    }
    static func fileName(_ s: String) -> String {
        let n = String(s.map { $0.isLetter || $0.isNumber || " ._-".contains($0) ? $0 : "-" }.prefix(80)).trimmingCharacters(in: CharacterSet(charactersIn: ". "))
        return n.isEmpty ? "pointella.json" : n
    }

    override func viewDidLoad() {
        super.viewDidLoad()
        let edge = UIScreenEdgePanGestureRecognizer(target: self, action: #selector(edgeSwipe))
        edge.edges = .left; edge.cancelsTouchesInView = false; edge.delegate = self
        view.addGestureRecognizer(edge)

        var look = UIButton.Configuration.filled()
        look.title = "All games"; look.image = UIImage(systemName: "chevron.left"); look.imagePadding = 8
        look.cornerStyle = .capsule; look.baseForegroundColor = UIColor(red: 0.918, green: 0.941, blue: 1, alpha: 1)
        look.baseBackgroundColor = UIColor(red: 0.106, green: 0.149, blue: 0.278, alpha: 0.96)
        look.background.strokeColor = UIColor(red: 0.345, green: 0.471, blue: 0.722, alpha: 1); look.background.strokeWidth = 1.5
        look.contentInsets = NSDirectionalEdgeInsets(top: 14, leading: 18, bottom: 14, trailing: 20)
        way.configuration = look; way.isHidden = true; way.accessibilityIdentifier = "all-games"
        way.addAction(UIAction { [weak self] _ in self?.takeWay() }, for: .touchUpInside)
        way.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(way)
        NSLayoutConstraint.activate([way.leadingAnchor.constraint(equalTo: view.safeAreaLayoutGuide.leadingAnchor, constant: 12),
                                     way.centerYAnchor.constraint(equalTo: view.centerYAnchor)])
    }
    func gestureRecognizer(_ g: UIGestureRecognizer, shouldRecognizeSimultaneouslyWith other: UIGestureRecognizer) -> Bool { true }
    @objc private func edgeSwipe(_ g: UIScreenEdgePanGestureRecognizer) { if g.state == .began { showWay() } }
    func showWay() {
        hide?.cancel(); way.isHidden = false; way.configuration?.title = deeper ? "Back" : "All games"
        let h = DispatchWorkItem { [weak self] in self?.way.isHidden = true }; hide = h
        DispatchQueue.main.asyncAfter(deadline: .now() + 5, execute: h)
    }
    /// Another page of the pack is open than the one it started on (the Galaxy designer opens a system): the way leads back to that first.
    private var deeper: Bool { web.canGoBack && web.url?.path != "/" + (page.split(separator: "?").first.map(String.init) ?? page) }
    private func takeWay() { if deeper { way.isHidden = true; web.goBack() } else { goHome() } }
    var wayShown: Bool { !way.isHidden }
    func goHome() { presentingViewController?.dismiss(animated: true) }

    override func load() { super.load(); looks = 0; waits = 0; startWatch() }
    override func viewDidAppear(_ animated: Bool) { super.viewDidAppear(animated); UIApplication.shared.isIdleTimerDisabled = true }
    override func viewDidDisappear(_ animated: Bool) {
        super.viewDidDisappear(animated)
        guard isBeingDismissed else { return } // not when a page of the web lies over it
        UIApplication.shared.isIdleTimerDisabled = false
        watch?.invalidate(); web.stopLoading(); web.loadHTMLString("", baseURL: nil) // its sound and its connection end
    }

    private func startWatch() {
        watch?.invalidate()
        watch = Timer.scheduledTimer(withTimeInterval: 1, repeats: true) { [weak self] _ in MainActor.assumeIsolated { self?.look() } }
    }
    private func look() {
        guard UIApplication.shared.applicationState == .active else { return }
        waits += 1
        if waits >= PageView.slowSeconds { watch?.invalidate(); giveUp(); return }
        web.evaluateJavaScript(PageView.far) { [weak self] at, _ in
            guard let self, self.watch?.isValid == true else { return }
            if at as? String == "there" { self.looks += 1 }
            if at as? String == "runs" {
                self.watch?.invalidate()
                Task { await self.store.started(self.pack.id, self.pack.build) }
            } else if self.looks >= GameView.startSeconds { self.watch?.invalidate(); self.giveUp() }
        }
    }
    private func giveUp() {
        Task {
            let before = await store.state(pack.id)
            if before.ok { return } // it has started before: a slow moment, not a broken build
            let now = try? await store.drop(pack.id)
            failed?(now?.build ?? 0 > 0 ? "The new build did not start, so you are back on the one before." : "It did not start. Get it again in a while.")
        }
    }

    /// The page's own process ended (too little memory): open it again, but not for ever.
    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        if Date().timeIntervalSince(ended) < 30 { failed?("The game stopped twice in a row."); return }
        ended = Date(); load()
    }

    /// Back from the sign-in page with its number (SignInLink.java on Android).
    func signIn(_ url: URL) {
        guard let code = GameView.signInCode(url) else { return }
        if presentedViewController != nil { dismiss(animated: true) }
        web.evaluateJavaScript("window.__lmsSignIn='\(code)';window.lmsSignIn&&lmsSignIn()")
    }
    static func signInCode(_ url: URL) -> String? {
        let s = url.absoluteString, head = "pointella-lms://signin/"
        guard s.hasPrefix(head) else { return nil }
        let code = s.dropFirst(head.count)
        return code.utf8.count == 6 && code.utf8.allSatisfy { (48...57).contains($0) } ? String(code) : nil
    }
}
