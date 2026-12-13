import contextlib
import io
from pathlib import Path
import runpy
import unittest
from unittest.mock import patch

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


if __name__ == '__main__':
    unittest.main()
