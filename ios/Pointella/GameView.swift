import UIKit
import WebKit

/// An installed pack on the whole screen. It watches that the page starts (window.__started), and a swipe in from the left edge shows
/// the way back to the app's own page: an iPad has no back key.
final class GameView: PageView, WKScriptMessageHandler, UIGestureRecognizerDelegate {
    private let pack: OpenPack, store: PackStore
    private var watch: Timer?, looks = 0, ended = Date.distantPast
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
      }); })();
    """
    override func prepare(_ c: WKWebViewConfiguration) {
        c.userContentController.addUserScript(WKUserScript(source: GameView.bridge, injectionTime: .atDocumentStart, forMainFrameOnly: false))
        c.userContentController.add(Weak(self), name: "game")
    }
    private final class Weak: NSObject, WKScriptMessageHandler { // the web view holds its handlers for good
        weak var to: GameView?
        init(_ to: GameView) { self.to = to }
        func userContentController(_ c: WKUserContentController, didReceive m: WKScriptMessage) { to?.userContentController(c, didReceive: m) }
    }
    func userContentController(_ c: WKUserContentController, didReceive m: WKScriptMessage) {
        guard let b = m.body as? [String: Any], m.frameInfo.securityOrigin.host == pack.id else { return }
        switch b["do"] as? String {
        case "outside": openOutside((b["url"] as? String).flatMap(URL.init(string:)))
        case "share": share(b["title"] as? String ?? "", b["text"] as? String ?? "")
        case "home": goHome()
        default: break
        }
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
        way.addAction(UIAction { [weak self] _ in self?.goHome() }, for: .touchUpInside)
        way.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(way)
        NSLayoutConstraint.activate([way.leadingAnchor.constraint(equalTo: view.safeAreaLayoutGuide.leadingAnchor, constant: 12),
                                     way.centerYAnchor.constraint(equalTo: view.centerYAnchor)])
    }
    func gestureRecognizer(_ g: UIGestureRecognizer, shouldRecognizeSimultaneouslyWith other: UIGestureRecognizer) -> Bool { true }
    @objc private func edgeSwipe(_ g: UIScreenEdgePanGestureRecognizer) { if g.state == .began { showWay() } }
    func showWay() {
        hide?.cancel(); way.isHidden = false
        let h = DispatchWorkItem { [weak self] in self?.way.isHidden = true }; hide = h
        DispatchQueue.main.asyncAfter(deadline: .now() + 5, execute: h)
    }
    var wayShown: Bool { !way.isHidden }
    func goHome() { presentingViewController?.dismiss(animated: true) }

    override func load() { super.load(); looks = 0; startWatch() }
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
        looks += 1
        web.evaluateJavaScript("window.__started === true") { [weak self] yes, _ in
            guard let self, self.watch?.isValid == true else { return }
            if yes as? Bool == true {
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
