#!/usr/bin/env python3
"""Petit serveur local pour fabriquer les vidéos Insta : fichiers servis sans cache (port 8790)
+ PUT /__save/<nom> → écrit le fichier envoyé dans videos-insta/<nom>.
Usage : python3 tools/nocache.py <racine du projet>"""
import http.server, os, sys, functools
ROOT = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else '.')
class H(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store'); super().end_headers()
    def do_PUT(self):
        if not self.path.startswith('/__save/'): self.send_error(404); return
        name = os.path.basename(self.path[len('/__save/'):]); n = int(self.headers['Content-Length'])
        os.makedirs(os.path.join(ROOT, 'videos-insta'), exist_ok=True)
        with open(os.path.join(ROOT, 'videos-insta', name), 'wb') as f: f.write(self.rfile.read(n))
        self.send_response(200); self.end_headers(); self.wfile.write(b'ok')
    def log_message(self, *a): pass
http.server.ThreadingHTTPServer(('127.0.0.1', 8790), functools.partial(H, directory=ROOT)).serve_forever()
