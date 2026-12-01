#!/usr/bin/env python3
"""Write a Markdown report of the size of a built documentation site, or of the assembled Pages output.

For each site (a version's `dist`, or each version folder of the Pages output): the largest folders,
the bytes by kind of file, the bytes that repeat a file found elsewhere in the same site, and a
digest of the content of each top folder, so that two builds of the same content can be compared.
With several sites, it also reports the bytes that are identical between them.
"""
import argparse, collections, hashlib, pathlib

def kind(relative):
    parts = relative.parts
    name = parts[-1]
    top = parts[0] if len(parts) > 1 else '(root)'
    if top == 'pagefind':
        return 'search index: ' + (parts[1] if len(parts) > 2 else 'entry')
    if top == 'api':
        return 'API ' + ('Markdown' if name == 'index.md' else 'HTML' if name.endswith('.html') else name.rsplit('.', 1)[-1])
    if top == 'agents':
        return 'agents: ' + ('symbols' if len(parts) > 2 and parts[1] == 'symbols' else name)
    if top in ('runner', '_astro', 'generated'):
        return top + ': ' + (name.rsplit('.', 1)[-1] if '.' in name else name)
    return 'pages ' + ('Markdown' if name == 'index.md' else 'HTML' if name.endswith('.html') else name.rsplit('.', 1)[-1])

def scan(root):
    files = []
    for path in sorted(p for p in root.rglob('*') if p.is_file()):
        data = path.read_bytes()
        files.append((path.relative_to(root), len(data), hashlib.sha256(data).hexdigest()))
    return files

def mb(n):
    return f'{n / 1e6:,.1f} MB'

def report(title, files, out):
    total = sum(size for _, size, _ in files)
    out.append(f'### {title}: {mb(total)} in {len(files):,} files\n')
    folders = collections.Counter()
    counts = collections.Counter()
    for relative, size, _ in files:
        key = '/'.join(relative.parts[:2]) if relative.parts[0] == 'api' and len(relative.parts) > 2 else (relative.parts[0] if len(relative.parts) > 1 else '(root files)')
        folders[key] += size; counts[key] += 1
    out.append('| Folder | Size | Files |\n| --- | ---: | ---: |')
    for key, size in folders.most_common(15):
        out.append(f'| `{key}` | {mb(size)} | {counts[key]:,} |')
    kinds = collections.Counter(); kind_counts = collections.Counter()
    for relative, size, _ in files:
        k = kind(relative); kinds[k] += size; kind_counts[k] += 1
    out.append('\n| Kind | Size | Files |\n| --- | ---: | ---: |')
    for k, size in kinds.most_common(20):
        out.append(f'| {k} | {mb(size)} | {kind_counts[k]:,} |')
    by_hash = collections.defaultdict(list)
    for relative, size, digest in files:
        by_hash[digest].append((relative, size))
    repeated = sum(sum(s for _, s in group[1:]) for group in by_hash.values() if len(group) > 1)
    largest = sorted(((sum(s for _, s in g[1:]), g) for g in by_hash.values() if len(g) > 1), key=lambda x: -x[0])[:5]
    out.append(f'\nRepeated content within this site: {mb(repeated)} (files whose bytes equal another file of the site).')
    for extra, group in largest:
        out.append(f'- {len(group)} copies of {mb(group[0][1])}, e.g. `{group[0][0]}`')
    digests = collections.defaultdict(hashlib.sha256)
    for relative, _, digest in files:
        digests[relative.parts[0] if len(relative.parts) > 1 else '(root files)'].update(f'{relative}\0{digest}\n'.encode())
    out.append('\nContent digest per top folder (equal digests mean equal content):\n')
    out.append(', '.join(f'`{k}` {d.hexdigest()[:12]}' for k, d in sorted(digests.items())) + '\n')
    return total

def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('sites', nargs='+', help='site folders; with --versions, the Pages output whose subfolders are versions')
    p.add_argument('--versions', action='store_true', help='report each version folder of an assembled Pages output')
    p.add_argument('--title', default='')
    a = p.parse_args()
    sites = []
    for site in map(pathlib.Path, a.sites):
        if a.versions:
            sites += [(f'{a.title}{child.name}', child) for child in sorted(site.iterdir()) if child.is_dir()]
        else:
            sites.append((a.title or site.name, site))
    out = ['## Documentation size\n']
    scanned = {}
    for title, site in sites:
        scanned[title] = scan(site)
        report(title, scanned[title], out)
    if len(scanned) > 1:
        out.append('### Shared between sites\n')
        names = list(scanned)
        for i, first in enumerate(names):
            for second in names[i + 1:]:
                hashes = {d for _, _, d in scanned[second]}
                same_path = {(r, d) for r, _, d in scanned[second]}
                shared = sum(s for _, s, d in scanned[first] if d in hashes)
                shared_path = sum(s for r, s, d in scanned[first] if (r, d) in same_path)
                out.append(f'- `{first}` and `{second}`: {mb(shared)} of identical files ({mb(shared_path)} at the same path).')
    print('\n'.join(out))

if __name__ == '__main__':
    main()
