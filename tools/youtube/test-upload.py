"""python3 tools/youtube/test-upload.py: runs upload.py against a pretend Google and YouTube on this machine: sign-in, a broken connection, a refused thumbnail, second run, expired sign-in."""
import hashlib, http.server, json, os, pathlib, re, shutil, subprocess, sys, tempfile, threading, urllib.parse, urllib.request
SRC = pathlib.Path(__file__).resolve().parent; W = pathlib.Path(tempfile.mkdtemp()); K = W / 'kit'; K.mkdir()
S = dict(up={}, vids=[], thumbs={}, banner=None, deny=True, breaks=1, tokens=[], codes={}, valid='t0', refresh=True, n=0)
shutil.copy(SRC / 'upload.py', K); (K / 'channel-banner.jpg').write_bytes(b'\xff\xd8banner')
V = lambda nr, **o: dict(nr=nr, file=nr + '.mp4', thumbnail=nr + '.jpg', title='Video ' + nr, description='A test.', tags=['space', 'game'], ai=False, **o)
(K / 'videos.json').write_text(json.dumps(dict(banner='channel-banner.jpg', videos=[{**V('1', hold='waits for a yes'), 'ai': True}, V('2'), V('3', privacy='public')])))
L = json.loads((K / 'videos.json').read_text())
for v in L['videos']: (K / v['thumbnail']).write_bytes(b'\xff\xd8' + v['nr'].encode() * 50); (K / v['file']).write_bytes(os.urandom(20_000_000 if v['nr'] == '2' else 300_000))
class H(http.server.BaseHTTPRequestHandler):
    protocol_version = 'HTTP/1.1'
    def log_message(self, *a): pass
    def out(self, s, o=None, **h):
        b = json.dumps(o).encode() if o is not None else b''; self.send_response(s); [self.send_header(k.replace('_', '-'), v) for k, v in h.items()]; self.send_header('Content-Length', str(len(b))); self.end_headers(); self.wfile.write(b)
    def body(self): return self.rfile.read(int(self.headers.get('Content-Length', 0)))
    def ok(self): return self.headers.get('Authorization') == 'Bearer ' + S['valid']
    def do_GET(self):
        u = urllib.parse.urlparse(self.path); q = dict(urllib.parse.parse_qsl(u.query))
        if u.path == '/auth': S['codes']['c1'] = q; self.out(302, Location=q['redirect_uri'] + '?' + urllib.parse.urlencode(dict(code='c1', state=q['state']))); return
        self.out(200, dict(items=[dict(id='UC1', snippet=dict(title='Test channel'))])) if self.ok() else self.out(401, dict(error=dict(message='no', errors=[])))
    def do_POST(self):
        b = self.body(); u = urllib.parse.urlparse(self.path); q = dict(urllib.parse.parse_qsl(u.query))
        if u.path == '/token':
            f = dict(urllib.parse.parse_qsl(b.decode())); S['tokens'].append(f['grant_type'])
            if f['grant_type'] == 'refresh_token' and not S['refresh']: return self.out(400, dict(error='invalid_grant'))
            if f['grant_type'] == 'authorization_code':
                import base64; assert base64.urlsafe_b64encode(hashlib.sha256(f['code_verifier'].encode()).digest()).rstrip(b'=').decode() == S['codes']['c1']['code_challenge']
            S['n'] += 1; S['valid'] = f"t{S['n']}"; return self.out(200, dict(access_token=S['valid'], expires_in=3600, refresh_token='r', scope=S['codes']['c1']['scope']))
        if not self.ok(): return self.out(401, dict(error=dict(message='no', errors=[])))
        if u.path.endswith('/videos'): i = f"v{len(S['up'])}"; S['up'][i] = [json.loads(b), b'', int(self.headers['X-Upload-Content-Length'])]; return self.out(200, {}, Location=f'http://127.0.0.1:{P}/put/{i}')
        if u.path.endswith('/thumbnails/set'):
            if S['deny']: return self.out(403, dict(error=dict(message='not allowed', errors=[dict(reason='forbidden')])))
            S['thumbs'][q['videoId']] = b; return self.out(200, {})
        if u.path.endswith('/channelBanners/insert'): S['banner'] = b; return self.out(200, {})
        self.out(404, {})
    def do_PUT(self):
        i = self.path.split('/')[-1]; m, have, size = S['up'][i]; b = self.body(); r = self.headers['Content-Range']
        if b and S['breaks'] and len(have) > 0: S['breaks'] -= 1; S['up'][i][1] = have + b[:3 * 256 * 1024]; return self.out(503, {})
        if b: assert int(re.match(r'bytes (\d+)-', r)[1]) == len(have); have += b; S['up'][i][1] = have
        if len(have) == size: S['vids'].append(i); return self.out(200, dict(id=i, status=m['status']))
        self.out(308, None, **({'Range': f'bytes=0-{len(have) - 1}'} if have else {}))
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), H); P = srv.server_port; threading.Thread(target=srv.serve_forever, daemon=True).start()
(W / 'dl').mkdir(); (W / 'dl/client_secret_1.json').write_text(json.dumps(dict(installed=dict(client_id='c', client_secret='s'))))
B = W / 'browser'; B.write_text('#!/bin/sh\ncurl -sL --noproxy "*" "$1" >/dev/null\n'); B.chmod(0o755)
E = {**os.environ, 'YT_CONF': str(W / 'conf'), 'YT_DOWNLOADS': str(W / 'dl'), 'YT_API': f'http://127.0.0.1:{P}', 'YT_AUTH': f'http://127.0.0.1:{P}/auth', 'YT_TOKEN': f'http://127.0.0.1:{P}/token', 'YT_WAIT': '0.1', 'BROWSER': str(B), 'NO_PROXY': '*', 'no_proxy': '*'}
def run(*a): r = subprocess.run([sys.executable, str(K / 'upload.py'), *a], env=E, capture_output=True, text=True, timeout=20); return r.returncode, r.stdout + r.stderr
bad = 0; N = sum(not v.get('hold') for v in L['videos'])
def check(n, ok, more=''):
    global bad; bad += not ok; print('ok  ' if ok else 'FAIL', n, '' if ok else more)
c, o = run(); by = {S['up'][i][0]['snippet']['title']: S['up'][i] for i in S['vids']}
check('sign-in, all listed videos, the held one not', len(S['vids']) == N and 'held back' in o, o)
check('all arrived whole, also after a break', all(by[v['title']][1] == (K / v['file']).read_bytes() for v in L['videos'] if v['nr'] != '1') and S['breaks'] == 0)
check('private unless listed as public, not for kids, AI as listed', all(by[v['title']][0]['status'] == dict(privacyStatus=v.get('privacy', 'private'), selfDeclaredMadeForKids=False, containsSyntheticMedia=v['ai']) for v in L['videos'] if v['nr'] != '1'))
check('refused thumbnails are said, run ends with 1', c == 1 and o.count('thumbnail not taken') == N, o)
check('banner', S['banner'] == (K / 'channel-banner.jpg').read_bytes())
check('sign-in files are for this user only', all((W / 'conf' / f).stat().st_mode & 0o77 == 0 for f in ('client.json', 'token.json')))
S['deny'] = False; S['banner'] = None; c, o = run()
check('second run: only the thumbnails', c == 0 and len(S['vids']) == N and len(S['thumbs']) == N and S['banner'] is None, o)
t = json.loads((W / 'conf/token.json').read_text()); t['until'] = 0; (W / 'conf/token.json').write_text(json.dumps(t)); c, o = run('1')
check('held video on request, with AI = yes, after a renewed sign-in', c == 0 and len(S['vids']) == N + 1 and S['up'][S['vids'][-1]][0]['status']['containsSyntheticMedia'] and S['tokens'][-1] == 'refresh_token', o)
S['refresh'] = False; t['until'] = 0; (W / 'conf/token.json').write_text(json.dumps(t)); c, o = run('--login')
check('sign-in run out: asks again', c == 0 and S['tokens'][-1] == 'authorization_code' and 'Test channel' in o, o)
check('unknown number stops', run('9')[0] != 0)
shutil.rmtree(W); print('all passed' if not bad else f'{bad} FAILED'); sys.exit(bad > 0)
