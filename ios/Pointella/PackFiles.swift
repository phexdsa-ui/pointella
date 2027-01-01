import Foundation
import WebKit

// Gives a web view the files of this app: pointella://app/... is the app's own page, pointella://<pack>/... an installed pack.
// Each pack has its own address, so its saved games and settings are its own. Files go out with the types that modules need and in
// byte ranges, as WebAssets.java does on Android.

enum Served {
    static let scheme = "pointella"

    static func mime(_ path: String) -> String {
        switch (path as NSString).pathExtension.lowercased() {
        case "html": return "text/html; charset=utf-8"
        case "js", "mjs": return "text/javascript; charset=utf-8"
        case "css": return "text/css; charset=utf-8"
        case "json": return "application/json"
        case "wasm": return "application/wasm"
        case "mp3": return "audio/mpeg"
        case "ogg": return "audio/ogg"
        case "mp4": return "video/mp4"
        case "png": return "image/png"
        case "jpg", "jpeg": return "image/jpeg"
        case "webp": return "image/webp"
        case "svg": return "image/svg+xml"
        case "ttf": return "font/ttf"
        case "woff2": return "font/woff2"
        default: return "application/octet-stream"
        }
    }

    /// The pages name three.js at a public address; a pack brings its own copy, so it plays without the internet.
    static func page(_ html: Data) -> Data {
        guard let s = String(data: html, encoding: .utf8) else { return html }
        return Data(s.replacingOccurrences(of: "https://cdn.jsdelivr.net/npm/", with: "/vendor/npm/").utf8)
    }

    /// "bytes=from-to" for a file of that length: nil = the whole file, an empty range = not in it.
    static func range(_ header: String?, _ length: Int) -> Range<Int>? {
        guard let h = header, h.hasPrefix("bytes="), let one = h.dropFirst(6).split(separator: ",").first else { return nil }
        let ends = one.trimmingCharacters(in: .whitespaces).split(separator: "-", omittingEmptySubsequences: false).map(String.init)
        guard ends.count == 2 else { return nil }
        if ends[0].isEmpty { guard let n = Int(ends[1]), n > 0 else { return nil }; return max(0, length - n)..<length }
        guard let from = Int(ends[0]) else { return nil }
        let to = ends[1].isEmpty ? length - 1 : min(Int(ends[1]) ?? length - 1, length - 1)
        return from <= to ? from..<(to + 1) : 0..<0
    }
}

final class PackFiles: NSObject, WKURLSchemeHandler {
    typealias Find = @Sendable (String) async throws -> URL?
    private let host: String, find: Find
    private var live: [ObjectIdentifier: Task<Void, Never>] = [:] // on the main thread only

    init(host: String, find: @escaping Find) { self.host = host; self.find = find }
    convenience init(pack: OpenPack) { self.init(host: pack.id) { try await pack.file($0) } }

    func webView(_ webView: WKWebView, start task: WKURLSchemeTask) {
        let id = ObjectIdentifier(task), host = host, find = find
        guard let url = task.request.url else { task.didFailWithError(URLError(.badURL)); return }
        let asked = task.request.value(forHTTPHeaderField: "Range")
        live[id] = Task { @MainActor [weak self] in
            let a = await Task.detached(priority: .userInitiated) { await PackFiles.answer(url, host, asked, find) }.value
            guard let self, self.live.removeValue(forKey: id) != nil else { return } // the page does not want it any more
            task.didReceive(HTTPURLResponse(url: url, statusCode: a.code, httpVersion: "HTTP/1.1", headerFields: a.headers)!)
            task.didReceive(a.body)
            task.didFinish()
        }
    }
    func webView(_ webView: WKWebView, stop task: WKURLSchemeTask) { live.removeValue(forKey: ObjectIdentifier(task))?.cancel() }

    static func answer(_ url: URL, _ host: String, _ asked: String?, _ find: Find) async -> (code: Int, headers: [String: String], body: Data) {
        func no(_ code: Int, _ why: String) -> (Int, [String: String], Data) { (code, ["Content-Type": "text/plain", "Cache-Control": "no-store"], Data(why.utf8)) }
        guard url.host == host, let path = safePath(String(url.path.dropFirst())) else { return no(404, "not found") }
        do {
            guard let file = try await find(path) else { return no(404, "not found") }
            var body = try Data(contentsOf: file, options: .mappedIfSafe)
            if path.hasSuffix(".html") { body = Served.page(body) }
            var h = ["Content-Type": Served.mime(path), "Accept-Ranges": "bytes", "Cache-Control": "no-cache"]
            if let r = Served.range(asked, body.count) {
                if r.isEmpty { h["Content-Range"] = "bytes */\(body.count)"; return (416, h, Data()) }
                h["Content-Range"] = "bytes \(r.lowerBound)-\(r.upperBound - 1)/\(body.count)"; h["Content-Length"] = String(r.count)
                return (206, h, body.subdata(in: r))
            }
            h["Content-Length"] = String(body.count)
            return (200, h, body)
        } catch is CocoaError { return no(404, "not found") }
        catch is NotThere { return no(404, "not found") }
        catch { return no(503, "could not be downloaded: \(error.localizedDescription)") } // src/res/steady.js asks again for a 5xx
    }
}
