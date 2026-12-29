#!/usr/bin/env python3
"""Uploads our videos to YouTube as PRIVATE (or as the video's "privacy" in videos.json says), with texts, tags and thumbnails, and sets the channel banner.

  python3 upload.py --check             looks at the files and texts only, no internet
  python3 upload.py --login             signs in (opens the browser) and says which channel it is
  python3 upload.py                     everything in videos.json that is not up yet
  python3 upload.py 2 3                 only these numbers;  banner = only the banner

It runs on Phex's PC, in ~/Videos/youtube, beside the videos and the true videos.json (skill youtube-upload); this is where it is kept.
videos.json: {banner, videos: [{nr, file, thumbnail, title, description, tags, ai, privacy?, hold?}]}. Test: test-upload.py.
Python only, nothing to install. The sign-in stays on this computer, in ~/.config/youtube-upload/.
What is already up is kept in uploaded.json beside this file, so nothing goes up twice.
"""
import base64, hashlib, http.server, json, os, pathlib, secrets, sys, threading, time, urllib.error, urllib.parse, urllib.request, webbrowser

HERE = pathlib.Path(__file__).resolve().parent
CONF = pathlib.Path(os.environ.get('YT_CONF', pathlib.Path.home() / '.config/youtube-upload'))
DOWNLOADS = pathlib.Path(os.environ.get('YT_DOWNLOADS', pathlib.Path.home() / 'Downloads'))
API = os.environ.get('YT_API', 'https://youtube.googleapis.com')            # the test points these at a pretend YouTube
AUTH = os.environ.get('YT_AUTH', 'https://accounts.google.com/o/oauth2/v2/auth')
TOKEN = os.environ.get('YT_TOKEN', 'https://oauth2.googleapis.com/token')
WAIT = float(os.environ.get('YT_WAIT', 2))
SCOPES = 'https://www.googleapis.com/auth/youtube.upload https://www.googleapis.com/auth/youtube.readonly'
CHUNK = 8 * 1024 * 1024
DONE = HERE / 'uploaded.json'


def stop(text):
    sys.exit('STOP: ' + text)


def save_secret(path, data):
    path.parent.mkdir(parents=True, exist_ok=True, mode=0o700)
    with os.fdopen(os.open(path, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600), 'w') as f:
        json.dump(data, f)
    os.chmod(path, 0o600)


class NoRedirect(urllib.request.HTTPRedirectHandler):  # 308 means "go on sending" here
    def redirect_request(self, *a):
        return None


OPEN = urllib.request.build_opener(NoRedirect)


def call(method, url, data=None, headers=None):
    """-> (status, headers, body); network trouble comes back as status 0"""
    q = urllib.request.Request(url, data=data, method=method, headers=headers or {})
    try:
        with OPEN.open(q, timeout=300) as r:
            return r.status, r.headers, r.read()
    except urllib.error.HTTPError as e:
        return e.code, e.headers, e.read()
    except OSError as e:
        return 0, {}, str(e).encode()


def why(status, body):
    try:
        e = json.loads(body)['error']
        return f"{status} {e.get('message', '')} ({', '.join(x.get('reason', '') for x in e.get('errors', []))})"
    except Exception:
        return f'{status} {body[:300].decode(errors="replace")}'


# ---- sign-in
def client():
    f = CONF / 'client.json'
    if not f.exists():
        found = sorted(DOWNLOADS.glob('client_secret*.json'), key=lambda p: p.stat().st_mtime)
        if not found:
            stop(f'no client_secret*.json in {DOWNLOADS}. Create a Desktop app client in the Google Cloud console and download its file.')
        d = json.loads(found[-1].read_text())
        if 'installed' not in d:
            stop('that sign-in file is not for a "Desktop app". Create a client of the type Desktop app.')
        save_secret(f, d)
        print(f'Sign-in file copied to {f}. You can delete the one in Downloads.')
    return json.loads(f.read_text())['installed']


def token_call(fields):
    s, _, b = call('POST', TOKEN, urllib.parse.urlencode(fields).encode(), {'Content-Type': 'application/x-www-form-urlencoded'})
    return s, (json.loads(b) if s == 200 else {}), b


def login(c):
    got, verifier, state = {}, secrets.token_urlsafe(64), secrets.token_urlsafe(24)

    class Back(http.server.BaseHTTPRequestHandler):
        def do_GET(self):
            q = dict(urllib.parse.parse_qsl(urllib.parse.urlparse(self.path).query))
            ok = q.get('state') == state and ('code' in q or 'error' in q)
            if ok:
                got.update(q)
            self.send_response(200 if ok else 404)
            self.send_header('Content-Type', 'text/html; charset=utf-8')
            self.end_headers()
            self.wfile.write(b'<h2>Signed in. You can close this tab.</h2>' if ok and 'code' in q else b'<h2>Not signed in.</h2>')

        def log_message(self, *a):
            pass

    srv = http.server.HTTPServer(('127.0.0.1', 0), Back)
    srv.timeout = 5
    back = f'http://127.0.0.1:{srv.server_port}'
    challenge = base64.urlsafe_b64encode(hashlib.sha256(verifier.encode()).digest()).rstrip(b'=').decode()
    url = AUTH + '?' + urllib.parse.urlencode(dict(client_id=c['client_id'], redirect_uri=back, response_type='code', scope=SCOPES, code_challenge=challenge, code_challenge_method='S256', state=state, access_type='offline', prompt='consent select_account'))
    print('Sign in with the Google account of the channel. If no browser opens, open this address:\n' + url, flush=True)
    threading.Thread(target=webbrowser.open, args=(url,), daemon=True).start()  # some browsers only return when closed
    end = time.time() + 600
    while not got and time.time() < end:
        srv.handle_request()
    srv.server_close()
    if 'code' not in got:
        stop('no sign-in: ' + got.get('error', 'waited ten minutes'))
    s, t, b = token_call(dict(client_id=c['client_id'], client_secret=c.get('client_secret', ''), code=got['code'], code_verifier=verifier, grant_type='authorization_code', redirect_uri=back))
    if s != 200:
        stop('Google refused the sign-in: ' + why(s, b))
    missing = set(SCOPES.split()) - set(t.get('scope', SCOPES).split())
    if missing:
        stop('not all boxes were ticked on the Google page. Run it again and tick both.')
    t['until'] = time.time() + t['expires_in'] - 120
    save_secret(CONF / 'token.json', t)
    return t


def token():
    f = CONF / 'token.json'
    c = client()
    if not f.exists():
        return login(c)['access_token']
    t = json.loads(f.read_text())
    if time.time() < t['until']:
        return t['access_token']
    s, n, b = token_call(dict(client_id=c['client_id'], client_secret=c.get('client_secret', ''), refresh_token=t['refresh_token'], grant_type='refresh_token'))
    if s in (400, 401):
        print('The old sign-in has run out.')
        return login(c)['access_token']
    if s != 200:
        stop('no answer from the Google sign-in: ' + why(s, b))
    t.update(n, until=time.time() + n['expires_in'] - 120)
    save_secret(f, t)
    return t['access_token']


def auth(**h):
    return {'Authorization': 'Bearer ' + token(), **h}


# ---- YouTube
def channel():
    s, _, b = call('GET', API + '/youtube/v3/channels?part=snippet&mine=true', headers=auth())
    if s != 200:
        stop('YouTube says no: ' + why(s, b))
    items = json.loads(b).get('items')
    if not items:
        stop('this Google account has no YouTube channel yet. Create it on youtube.com first.')
    return items[0]['id'], items[0]['snippet']['title']


def send_video(v, path):
    size = path.stat().st_size
    meta = json.dumps(dict(
        snippet=dict(title=v['title'], description=v['description'], tags=v['tags'], categoryId='20', defaultLanguage='en'),  # 20 = Gaming
        status=dict(privacyStatus=v.get('privacy', 'private'), selfDeclaredMadeForKids=False, containsSyntheticMedia=v['ai']))).encode()
    s, h, b = call('POST', API + '/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status&notifySubscribers=false', meta,
                   auth(**{'Content-Type': 'application/json; charset=UTF-8', 'X-Upload-Content-Length': str(size), 'X-Upload-Content-Type': 'video/mp4'}))
    if s != 200:
        stop('YouTube did not take the upload: ' + why(s, b))
    where, at, tries = h['Location'], 0, 0
    with open(path, 'rb') as f:
        while True:
            f.seek(at)
            part = f.read(CHUNK)
            s, h, b = call('PUT', where, part, auth(**{'Content-Type': 'video/mp4', 'Content-Range': f'bytes {at}-{at + len(part) - 1}/{size}'}))
            if s in (0, 500, 502, 503, 504):          # ask how much arrived, then go on from there
                tries += 1
                if tries > 8:
                    stop('the connection keeps breaking. Look in YouTube Studio before running it again. Last answer: ' + why(s, b))
                time.sleep(min(60, WAIT ** tries))
                s, h, b = call('PUT', where, b'', auth(**{'Content-Range': f'bytes */{size}'}))
                if s in (0, 500, 502, 503, 504):
                    continue
            else:
                tries = 0
            if s in (200, 201):
                print('\r  100 %')
                return json.loads(b)
            if s != 308:
                stop('the upload broke off: ' + why(s, b))
            r = h.get('Range')
            at = int(r.rsplit('-', 1)[1]) + 1 if r else 0
            print(f'\r  {at * 100 // size} %', end='', flush=True)


def send_picture(url, path):
    kind = 'image/png' if path.suffix == '.png' else 'image/jpeg'
    for n in range(4):
        s, _, b = call('POST', url, path.read_bytes(), auth(**{'Content-Type': kind}))
        if s not in (0, 500, 502, 503, 504):
            break
        time.sleep(min(30, WAIT ** (n + 1)))
    return s == 200, why(s, b) if s != 200 else ''


# ---- the list
def load():
    L = json.loads((HERE / 'videos.json').read_text(encoding='utf-8'))
    bad = []
    sums = dict(reversed(x.split()) for x in (HERE / 'SHA256SUMS').read_text().splitlines()) if (HERE / 'SHA256SUMS').exists() else {}
    for v in L['videos']:                 # big videos come here in parts: put them together once
        f, parts = HERE / v['file'], sorted((HERE / 'parts').glob(v['file'] + '.part*'))
        if not f.exists() and parts:
            h, tmp = hashlib.sha256(), f.with_suffix('.tmp')
            with open(tmp, 'wb') as o:
                for q in parts:
                    b = q.read_bytes(); h.update(b); o.write(b)
            if h.hexdigest() == sums.get(v['file']):
                tmp.rename(f)
                for q in parts: q.unlink()
            else:
                tmp.unlink(); bad.append(f"{v['nr']}: the parts of {v['file']} do not fit together")
    for v in L['videos']:
        n, tags = v['nr'], v['tags']
        length = sum(len(t) + (2 if ' ' in t else 0) for t in tags) + len(tags) - 1
        for k in ('file', 'thumbnail'):
            if not (HERE / v[k]).is_file():
                bad.append(f'{n}: {v[k]} is missing')
        if not 0 < len(v['title']) <= 100: bad.append(f'{n}: title too long')
        if len(v['description'].encode()) > 5000: bad.append(f'{n}: description too long')
        if set('<>') & set(v['title'] + v['description']): bad.append(f'{n}: < or > in the text')
        if v.get('privacy', 'private') not in ('private', 'unlisted', 'public'): bad.append(f'{n}: privacy unknown')
        if length > 500: bad.append(f'{n}: tags too long')
    if not (HERE / L['banner']).is_file():
        bad.append('the banner is missing')
    return L, bad


def main(args):
    L, bad = load()
    nums = {v['nr'] for v in L['videos']} | {'banner'}
    if args in (['-h'], ['--help']):
        return print(__doc__)
    if args == ['--check']:
        for v in L['videos']:
            print(v['nr'], v['title'], '| AI:', 'yes' if v['ai'] else 'no', '|', v.get('privacy', 'private'))
        return print('\n'.join(bad)) if bad else print('All files and texts are fine.')
    if args == ['--login']:
        token()
        return print('Signed in to the channel:', channel()[1])
    if set(args) - nums:
        stop('unknown: ' + ' '.join(sorted(set(args) - nums)) + '. Possible: ' + ' '.join(sorted(nums)))
    want = set(args) or {v['nr'] for v in L['videos'] if not v.get('hold')} | {'banner'}
    bad = [b for b in bad if b.split(':')[0] in want or 'banner' in b and 'banner' in want]
    if bad:
        stop('; '.join(bad))
    cid, name = channel()
    print('Channel:', name)
    done = json.loads(DONE.read_text()) if DONE.exists() else {}
    mine = done.setdefault(cid, {})
    keep = lambda: DONE.write_text(json.dumps(done, indent=1))
    trouble = 0
    for v in L['videos']:
        if v['nr'] not in want:
            continue
        d = mine.get(v['nr'])
        if d:
            print(v['nr'], v['title'], '- already up')
        else:
            print(v['nr'], v['title'])
            r = send_video(v, HERE / v['file'])
            d = mine[v['nr']] = dict(id=r['id'], privacy=r['status']['privacyStatus'], thumbnail=False)
            keep()
        if not d['thumbnail']:
            d['thumbnail'], no = send_picture(API + '/upload/youtube/v3/thumbnails/set?videoId=' + d['id'], HERE / v['thumbnail'])
            keep()
            if no:
                trouble += 1
                print('  thumbnail not taken:', no, '\n  Usually the channel is not verified yet: https://www.youtube.com/verify . Then run this again.')
        if d['privacy'] != v.get('privacy', 'private'):
            print(f"  NOTE: YouTube made it {d['privacy']}, not {v.get('privacy', 'private')}")
        print(f"  {d['privacy']}: https://studio.youtube.com/video/{d['id']}/edit")
    if 'banner' in want:
        h = hashlib.sha256((HERE / L['banner']).read_bytes()).hexdigest()
        if mine.get('banner') == h:
            print('banner - already up')
        else:
            ok, no = send_picture(API + '/upload/youtube/v3/channelBanners/insert', HERE / L['banner'])
            print('banner set' if ok else 'banner not taken: ' + no)
            if ok:
                mine['banner'] = h
                keep()
            trouble += not ok
    for v in L['videos']:
        if v.get('hold') and v['nr'] not in want and v['nr'] not in mine:
            print(v['nr'], v['title'], '- held back:', v['hold'], f"(python3 upload.py {v['nr']})")
    return trouble and 1


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
