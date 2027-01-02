import SafariServices
import UIKit
import WebKit

/// A full-screen web page of ours: no bounce, no zoom, no status bar, links out open beside it and never in its place.
class PageView: UIViewController, WKUIDelegate, WKNavigationDelegate {
    let host: String, page: String
    private(set) var web: WKWebView!
    private let files: PackFiles

    init(host: String, page: String, files: PackFiles) {
        self.host = host; self.page = page; self.files = files
        super.init(nibName: nil, bundle: nil)
        modalPresentationStyle = .fullScreen
    }
    required init?(coder: NSCoder) { fatalError("made in code only") }

    override var prefersStatusBarHidden: Bool { true }
    override var prefersHomeIndicatorAutoHidden: Bool { true }

    /// The page's bridges go in here, before the web view is made.
    func prepare(_ c: WKWebViewConfiguration) {}

    override func loadView() {
        let c = WKWebViewConfiguration()
        c.setURLSchemeHandler(files, forURLScheme: Served.scheme)
        c.allowsInlineMediaPlayback = true
        c.mediaTypesRequiringUserActionForPlayback = []
        prepare(c)
        web = WKWebView(frame: .zero, configuration: c)
        web.isOpaque = false; web.backgroundColor = UIColor(named: "Night"); web.scrollView.backgroundColor = UIColor(named: "Night")
        web.scrollView.contentInsetAdjustmentBehavior = .never; web.scrollView.bounces = false
        web.allowsLinkPreview = false
        web.isInspectable = true
        web.uiDelegate = self; web.navigationDelegate = self
        view = web
    }
    override func viewDidLoad() { super.viewDidLoad(); load() }
    /// How far a page is, for the two that watch it: 'runs' (it said so), 'there' (loaded, and silent), or not there yet. A busy iPad can need long
    /// to open any page: that is not the page's fault, so its time to start counts from 'there'.
    static let far = "window.__started === true ? 'runs' : location.protocol === 'pointella:' && document.readyState === 'complete' ? 'there' : ''"
    /// A page that never gets there is given up after so long.
    static let slowSeconds = 120

    func load() { web.load(URLRequest(url: URL(string: "\(Served.scheme)://\(host)/\(page)")!)) }

    /// A page of the web, over this one: the game stays open behind it. Only https.
    func openOutside(_ url: URL?) {
        guard let url, url.scheme == "https", presentedViewController == nil else { return }
        let s = SFSafariViewController(url: url); s.modalPresentationStyle = .pageSheet
        present(s, animated: true)
    }
    func share(_ title: String, _ text: String) {
        let s = UIActivityViewController(activityItems: [URL(string: text).flatMap { $0.scheme == "https" ? $0 as Any : nil } ?? text], applicationActivities: nil)
        s.title = title
        s.popoverPresentationController?.sourceView = view // an iPad hangs it on a spot
        s.popoverPresentationController?.sourceRect = CGRect(x: view.bounds.midX, y: view.bounds.midY, width: 1, height: 1)
        s.popoverPresentationController?.permittedArrowDirections = []
        present(s, animated: true)
    }

    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction, decisionHandler: @escaping @MainActor (WKNavigationActionPolicy) -> Void) {
        let url = action.request.url
        if url?.scheme == Served.scheme, url?.host == host { decisionHandler(.allow); return }
        if action.targetFrame?.isMainFrame == false, ["about", "blob", "data"].contains(url?.scheme ?? "") { decisionHandler(.allow); return }
        decisionHandler(.cancel)
        if action.targetFrame?.isMainFrame != false { openOutside(url) }
    }
    func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration, for action: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        openOutside(action.request.url); return nil
    }

    // a page's alert, confirm and prompt: a web view in an app shows none by itself
    private func ask(_ text: String, cancel: Bool, field: String? = nil, _ done: @escaping (Bool, String?) -> Void) {
        guard presentedViewController == nil else { done(false, nil); return }
        let a = UIAlertController(title: nil, message: text, preferredStyle: .alert)
        if let field { a.addTextField { $0.text = field } }
        if cancel { a.addAction(UIAlertAction(title: "Cancel", style: .cancel) { _ in done(false, nil) }) }
        a.addAction(UIAlertAction(title: "OK", style: .default) { _ in done(true, a.textFields?.first?.text) })
        present(a, animated: true)
    }
    func webView(_ webView: WKWebView, runJavaScriptAlertPanelWithMessage message: String, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping @MainActor () -> Void) {
        ask(message, cancel: false) { _, _ in completionHandler() }
    }
    func webView(_ webView: WKWebView, runJavaScriptConfirmPanelWithMessage message: String, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping @MainActor (Bool) -> Void) {
        ask(message, cancel: true) { ok, _ in completionHandler(ok) }
    }
    func webView(_ webView: WKWebView, runJavaScriptTextInputPanelWithPrompt prompt: String, defaultText: String?, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping @MainActor (String?) -> Void) {
        ask(prompt, cancel: true, field: defaultText ?? "") { ok, text in completionHandler(ok ? text : nil) }
    }
}
