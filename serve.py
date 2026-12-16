"""Servidor local de VibroLab 3D sin caché (evita que el navegador use módulos JS antiguos tras una actualización).

Uso:  python serve.py [puerto]      →  http://127.0.0.1:8080/
"""
import http.server
import sys
from functools import partial
from pathlib import Path


class NoCacheHandler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store, must-revalidate")
        super().end_headers()


if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8080
    root = Path(__file__).resolve().parent
    handler = partial(NoCacheHandler, directory=str(root))
    print(f"VibroLab 3D en http://127.0.0.1:{port}/  (Ctrl+C para detener)")
    http.server.ThreadingHTTPServer(("127.0.0.1", port), handler).serve_forever()
