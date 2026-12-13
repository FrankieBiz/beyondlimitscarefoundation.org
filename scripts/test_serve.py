import contextlib
from http.client import HTTPConnection
from http.server import HTTPServer
import io
from pathlib import Path
import runpy
from tempfile import TemporaryDirectory
from threading import Thread
import unittest
from unittest.mock import patch

import serve

SERVER_SCRIPT = Path(__file__).with_name('serve.py')


class CliTest(unittest.TestCase):
    def run_cli(self, *args):
        with patch('sys.argv', [str(SERVER_SCRIPT), *args]), \
             patch('http.server.HTTPServer') as server, \
             contextlib.redirect_stdout(io.StringIO()), \
             contextlib.redirect_stderr(io.StringIO()):
            try:
                runpy.run_path(str(SERVER_SCRIPT), run_name='__main__')
            except SystemExit as error:
                return error.code, server.call_args
            return 0, server.call_args

    def test_only_full_lan_flag_enables_lan_binding(self):
        for args, expected_host in [((), '127.0.0.1'), (('--lan',), '0.0.0.0')]:
            with self.subTest(args=args):
                exit_code, bind = self.run_cli('--port', '0', *args)
                self.assertEqual(exit_code, 0)
                self.assertEqual(bind.args[0], (expected_host, 0))

        for flag in ('--l', '--la', '--lan=false', '--LAN', '--land', '--por'):
            with self.subTest(flag=flag):
                self.assertEqual(self.run_cli(flag), (2, None))


class PrivatePathTest(unittest.TestCase):
    def test_only_public_site_paths_are_served(self):
        with TemporaryDirectory() as workspace, patch.object(serve, 'WORKSPACE_DIR', workspace):
            root = Path(workspace)
            for name in ('index.html', 'donate.html', 'css/theme.css', '.git/HEAD',
                         '.agents/HANDOFF.md', 'scripts/serve.py', 'node_modules/test.js',
                         'css/.hidden', '.well-known/security.txt'):
                path = root / name
                path.parent.mkdir(parents=True, exist_ok=True)
                path.write_text('Test fixture', encoding='utf-8')
            (root / 'css' / 'alias.css').symlink_to(root / '.git' / 'HEAD')
            with HTTPServer(('127.0.0.1', 0), serve.CleanURLHandler) as server:
                thread = Thread(target=server.serve_forever)
                thread.start()
                try:
                    for path in ('/', '/donate', '/css/theme.css', '/.well-known/security.txt'):
                        with self.subTest(path=path):
                            self.assertEqual(self.status(server.server_port, 'GET', path), 200)
                    for path in ('/.git/', '/.git/HEAD', '/.agents/', '/.agents/HANDOFF.md',
                                 '/scripts/', '/scripts/serve.py', '/node_modules/',
                                 '/node_modules/test.js', '/%2egit/HEAD', '/css/.hidden',
                                 '/css/alias.css'):
                        with self.subTest(path=path):
                            self.assertIn(self.status(server.server_port, 'GET', path), (403, 404))
                    self.assertIn(self.status(server.server_port, 'HEAD', '/.git/HEAD'), (403, 404))
                finally:
                    server.shutdown()
                    thread.join()

    def status(self, port, method, path):
        connection = HTTPConnection('127.0.0.1', port, timeout=3)
        try:
            connection.request(method, path)
            with connection.getresponse() as response:
                return response.status
        finally:
            connection.close()


if __name__ == '__main__':
    unittest.main()
