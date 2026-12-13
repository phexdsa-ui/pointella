# Zips every pack of packs/ (packs/list.js) for the "packs" release, and
# writes its catalog, packs.json: each pack's pack.json plus file, size and
# sha256. The zips are the same bytes for the same files (fixed dates,
# sorted), so the app offers an update only when a pack really changed.
# Run from the repo: python3 -I android/tools/build-packs.py packs out
import hashlib, json, os, re, sys, zipfile

src, out = sys.argv[1], sys.argv[2]
os.makedirs(out, exist_ok=True)
ids = re.search(r"PACK_IDS\s*=\s*\[([^\]]*)\]", open(os.path.join(src, 'list.js'), encoding='utf-8').read())
ids = re.findall(r"'([a-z0-9][a-z0-9_-]*)'", ids.group(1)) if ids else []
catalog = []
for pid in ids:
    folder = os.path.join(src, pid)
    meta = json.load(open(os.path.join(folder, 'pack.json'), encoding='utf-8'))
    if meta.get('id') != pid:
        sys.exit(f'{pid}: pack.json says id {meta.get("id")}')
    if not os.path.isfile(os.path.join(folder, meta['entry'])):
        sys.exit(f'{pid}: no {meta["entry"]}')
    files = []
    for root, dirs, names in os.walk(folder):
        dirs[:] = sorted(d for d in dirs if not d.startswith('.'))
        for n in sorted(names):
            if n.startswith('.'):
                continue
            full = os.path.join(root, n)
            files.append((os.path.relpath(full, folder).replace(os.sep, '/'), full))
    zpath = os.path.join(out, f'{pid}.zip')
    with zipfile.ZipFile(zpath, 'w', zipfile.ZIP_DEFLATED) as z:
        for rel, full in sorted(files):
            info = zipfile.ZipInfo(rel, date_time=(1980, 1, 1, 0, 0, 0))
            info.compress_type = zipfile.ZIP_DEFLATED
            info.external_attr = 0o644 << 16
            z.writestr(info, open(full, 'rb').read())
    data = open(zpath, 'rb').read()
    catalog.append({**meta, 'file': f'{pid}.zip', 'size': len(data), 'sha256': hashlib.sha256(data).hexdigest()})
    print(f'{pid}: {len(files)} files, {len(data)} bytes')
json.dump({'packs': catalog}, open(os.path.join(out, 'packs.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
