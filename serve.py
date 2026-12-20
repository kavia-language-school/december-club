#!/usr/bin/env python3
"""Local web server for testing The December Club (Python 3, no extra packages).

Why not just "python3 -m http.server"? It does not answer byte-range requests,
and Safari on iPhone/iPad needs them to play MP4 video. This server does.

Usage (in the folder that contains the HTML file and the day03 folder):
    python3 serve.py            → http://localhost:8000/
    python3 serve.py 8080       → another port
On an iPhone in the same Wi-Fi network open  http://<this computer's IP>:8000/
"""
import http.server, os, re, socket, sys

class RangeHandler(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map,
                      ".mp4": "video/mp4", ".vtt": "text/vtt", ".webp": "image/webp", ".html": "text/html; charset=utf-8"}

    def end_headers(self):
        self.send_header("Accept-Ranges", "bytes")
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()

    def send_head(self):
        rng = self.headers.get("Range")
        path = self.translate_path(self.path)
        if not rng or os.path.isdir(path):
            return super().send_head()
        m = re.match(r"bytes=(\d*)-(\d*)$", rng.strip())
        if not m or not os.path.isfile(path):
            return super().send_head()
        size = os.path.getsize(path)
        a, b = m.group(1), m.group(2)
        if a == "":                      # suffix range: last N bytes
            start, end = max(0, size - int(b or 0)), size - 1
        else:
            start, end = int(a), (int(b) if b else size - 1)
        if start >= size or start > end:
            self.send_response(416); self.send_header("Content-Range", f"bytes */{size}"); self.end_headers(); return None
        end = min(end, size - 1)
        f = open(path, "rb"); f.seek(start)
        self.send_response(206)
        self.send_header("Content-Type", self.guess_type(path))
        self.send_header("Content-Range", f"bytes {start}-{end}/{size}")
        self.send_header("Content-Length", str(end - start + 1))
        self.end_headers()
        self._left = end - start + 1
        return f

    def copyfile(self, source, outputfile):
        left = getattr(self, "_left", None)
        if left is None:
            return super().copyfile(source, outputfile)
        while left > 0:
            chunk = source.read(min(64 * 1024, left))
            if not chunk: break
            try: outputfile.write(chunk)
            except (BrokenPipeError, ConnectionResetError): break
            left -= len(chunk)
        self._left = None

def main():
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
    os.chdir(os.path.dirname(os.path.abspath(__file__)))
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM); s.connect(("10.255.255.255", 1)); ip = s.getsockname()[0]; s.close()
    except Exception:
        ip = "<this computer's IP>"
    html = next((f for f in sorted(os.listdir(".")) if f.lower().endswith(".html")), "")
    print(f"Serving {os.getcwd()}")
    print(f"  on this computer:  http://localhost:{port}/{html}")
    print(f"  on a phone (same Wi-Fi):  http://{ip}:{port}/{html}")
    print("Press Ctrl+C to stop.")
    http.server.ThreadingHTTPServer(("0.0.0.0", port), RangeHandler).serve_forever()

if __name__ == "__main__":
    main()
