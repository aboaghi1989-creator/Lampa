# serves lampa-n.js gzip-compressed; a TV whose address has its own file (srv/<ip>.js) gets that one
import gzip, http.server, os, sys
D = sys.argv[1]
class H(http.server.BaseHTTPRequestHandler):
    def do_GET(self):
        ip = self.client_address[0]
        if self.path.startswith('/log?'):
            import urllib.parse
            d = urllib.parse.parse_qs(urllib.parse.urlparse(self.path).query).get('d', [''])[0]
            with open(os.path.join(D, '..', 'prof-' + ip + '.log'), 'a') as f: f.write(d.replace('|', '\n') + '\n')
            self.send_response(204); self.send_header('Access-Control-Allow-Origin', '*'); self.end_headers(); return
        p = os.path.join(D, ip + '.js')
        if not os.path.exists(p): p = os.path.join(D, 'lampa-n.js')
        b = gzip.compress(open(p, 'rb').read(), 6)
        self.send_response(200)
        self.send_header('Content-Type', 'application/javascript; charset=utf-8')
        self.send_header('Content-Encoding', 'gzip')
        self.send_header('Content-Length', str(len(b)))
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Cache-Control', 'no-store')
        self.end_headers()
        self.wfile.write(b)
        print('served', ip, os.path.basename(p), self.path, len(b), flush=True)
    def log_message(self, *a): pass
http.server.ThreadingHTTPServer(('0.0.0.0', 18765), H).serve_forever()
