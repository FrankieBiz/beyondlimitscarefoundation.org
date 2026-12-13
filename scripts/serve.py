#!/usr/bin/env python3
"""
Beyond Limits Care Foundation — Clean Local Development Server
Supports extensionless clean URLs (/about -> about.html), MIME types, and graceful shutdown.
"""

import os
import sys
import argparse
from http.server import HTTPServer, SimpleHTTPRequestHandler

WORKSPACE_DIR = os.path.dirname(os.path.dirname(os.path.realpath(__file__)))
PUBLIC_FILES = {
    '.', 'about.html', 'contact.html', 'donate.html', 'financials.html', 'index.html',
    'privacy.html', 'programs.html', 'terms.html', 'agents.txt', 'favicon.ico',
    'robots.txt', 'sitemap.xml', os.path.join('.well-known', 'security.txt'),
}
PUBLIC_DIRECTORIES = {'css', 'images', 'js'}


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

    def send_head(self):
        # Check the normalized, decoded path before SimpleHTTPRequestHandler opens it.
        fs_path = os.path.normpath(self.translate_path(self.path))
        relative_path = os.path.relpath(fs_path, WORKSPACE_DIR)
        parts = relative_path.split(os.sep)
        public_asset = parts[0] in PUBLIC_DIRECTORIES and not any(
            part.startswith('.') or part in {'scripts', 'node_modules'} for part in parts
        )
        if (relative_path not in PUBLIC_FILES and not public_asset) or os.path.realpath(fs_path) != fs_path:
            self.send_error(403, 'Only public site files are available')
            return None
        return super().send_head()

    def list_directory(self, path):
        self.send_error(403, 'Directory listings are disabled')
        return None


def run(port=8080, lan=False):
    host = '0.0.0.0' if lan else '127.0.0.1'
    server_address = (host, port)
    httpd = HTTPServer(server_address, CleanURLHandler)
    print(f"\n🚀 Beyond Limits Care Foundation local server running at:")
    print(f"   ➜ Local:   http://127.0.0.1:{port}/\n")
    if lan:
        print("   ➜ LAN access enabled on all IPv4 interfaces.\n")
    print("Press Ctrl+C to stop the server.\n")
    sys.stdout.flush()
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print("\nStopping server...")
        httpd.server_close()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(
        description='Run local dev server with clean URLs',
        allow_abbrev=False,
    )
    parser.add_argument('--port', '-p', type=int, default=8080, help='Port to bind (default: 8080)')
    parser.add_argument('--lan', action='store_true', help='Listen on all IPv4 interfaces')
    args = parser.parse_args()
    run(args.port, lan=args.lan)
