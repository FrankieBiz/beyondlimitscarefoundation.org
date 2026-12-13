#!/usr/bin/env python3
"""
Beyond Limits Care Foundation — Clean Local Development Server
Supports extensionless clean URLs (/about -> about.html), MIME types, and graceful shutdown.
"""

import os
import sys
import argparse
from http.server import HTTPServer, SimpleHTTPRequestHandler

WORKSPACE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


class CleanURLHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=WORKSPACE_DIR, **kwargs)

    def translate_path(self, path):
        # Strip query parameters and hash fragments
        clean_path = path.split('?', 1)[0].split('#', 1)[0]
        fs_path = super().translate_path(clean_path)

        # If clean path does not exist, check if an equivalent .html file exists
        if not os.path.exists(fs_path) and os.path.isfile(fs_path + '.html'):
            return fs_path + '.html'

        return fs_path


def run(port=8080):
    server_address = ('', port)
    httpd = HTTPServer(server_address, CleanURLHandler)
    print(f"\n🚀 Beyond Limits Care Foundation local server running at:")
    print(f"   ➜ Local:   http://localhost:{port}/")
    print(f"   ➜ Network: http://127.0.0.1:{port}/\n")
    print("Press Ctrl+C to stop the server.\n")
    sys.stdout.flush()
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print("\nStopping server...")
        httpd.server_close()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description='Run local dev server with clean URLs')
    parser.add_argument('--port', '-p', type=int, default=8080, help='Port to bind (default: 8080)')
    args = parser.parse_args()
    run(args.port)
