from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler
from urllib.parse import urlparse, parse_qs, unquote
from urllib.request import urlopen, Request


class Proxy(BaseHTTPRequestHandler):
    def do_OPTIONS(self):
        self.send_response(204)
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', '*')
        self.end_headers()

    def do_GET(self):
        qs = parse_qs(urlparse(self.path).query)
        u = unquote(qs.get('url', [''])[0])
        if not u.startswith(('http://', 'https://')):
            self.send_response(400)
            self.send_header('Access-Control-Allow-Origin', '*')
            self.end_headers()
            return
        try:
            req = Request(u, headers={'User-Agent': 'TallinnGTFS/1.0'})
            with urlopen(req, timeout=10) as r:
                body = r.read()
                self.send_response(r.status)
                self.send_header('Access-Control-Allow-Origin', '*')
                self.send_header('Content-Type', r.headers.get('Content-Type', 'text/plain; charset=utf-8'))
                self.end_headers()
                self.wfile.write(body)
        except Exception:
            self.send_response(502)
            self.send_header('Access-Control-Allow-Origin', '*')
            self.end_headers()


if __name__ == '__main__':
    ThreadingHTTPServer(('127.0.0.1', 8080), Proxy).serve_forever()