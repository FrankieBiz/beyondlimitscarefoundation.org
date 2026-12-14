#!/usr/bin/env python3
"""
Beyond Limits Care Foundation — Clean Local Development Server
Supports extensionless clean URLs (/about -> about.html), MIME types, and graceful shutdown.
"""

import argparse
from http.server import HTTPServer, SimpleHTTPRequestHandler
import os
from pathlib import Path
import re
import sys
from urllib.parse import unquote

WORKSPACE_DIR = Path(__file__).resolve().parent.parent
PUBLIC_PAGES = {
    'index.html', 'about.html', 'programs.html', 'donate.html',
    'financials.html', 'contact.html', 'privacy.html', 'terms.html',
}
PUBLIC_FILES = {'favicon.ico', 'robots.txt', 'sitemap.xml', 'cname'}
ASSET_SUFFIXES = {
    'css': {'.css'},
    'js': {'.js'},
    'images': {'.avif', '.gif', '.ico', '.jpeg', '.jpg', '.png', '.svg', '.webp'},
}
PATH_SEGMENT = re.compile(r'[a-zA-Z0-9][a-zA-Z0-9_.-]*')


class CleanURLHandler(SimpleHTTPRequestHandler):
    # Resolve the homepage ourselves, then let the base handler send only that checked file.
    index_pages = ()

    def translate_path(self, path):
        clean_path = unquote(path.partition('?')[0])
        if '//' in clean_path:
            return None
        parts = (clean_path.strip('/') or 'index.html').split('/')
        if not all(PATH_SEGMENT.fullmatch(part) for part in parts):
            return None

        filename = parts[-1].casefold()
        suffix = Path(filename).suffix
        if len(parts) == 1:
            if filename not in PUBLIC_FILES and not suffix:
                filename += '.html'
                parts[0] += '.html'
            if filename not in PUBLIC_PAGES and filename not in PUBLIC_FILES:
                return None
        elif len(parts) != 2 or suffix not in ASSET_SUFFIXES.get(parts[0].casefold(), ()):
            return None

        return os.path.join(WORKSPACE_DIR, *parts)

    def send_head(self):
        # The HTTP handler collapses leading slashes in self.path.
        request_target = self.requestline.split()[1]
        fs_path = self.translate_path(request_target)
        if fs_path is None:
            self.send_error(403, 'Only public site files are available')
            return None

        candidate = Path(fs_path)
        resolved = Path(os.path.realpath(fs_path))
        if not resolved.is_relative_to(WORKSPACE_DIR) or resolved != candidate or any(
            part.is_symlink() for part in (candidate, candidate.parent)
        ):
            self.send_error(403, 'Only public site files are available')
            return None
        if not resolved.is_file():
            self.send_error(404, 'File not found')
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
