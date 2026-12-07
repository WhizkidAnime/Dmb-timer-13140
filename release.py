#!/usr/bin/env python3
"""Prepare or verify a DMB release. Python 3, standard library only."""
import argparse
import base64
import hashlib
import json
from pathlib import Path
import re
import sys
from html.parser import HTMLParser
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parent
META = re.compile(r'(<meta\s+name="dmb-version"\s+content=")(\d+)("\s*/?>)')
VERSION = re.compile(r"(\bconst VERSION\s*=\s*')(\d+)('\s*;)")
CORE = re.compile(r'(\bconst CORE\s*=\s*)(\{.*?\})(\s*;)', re.S)
TAG = re.compile(r'<(?:script|link)\b[^>]*>', re.I)
FILENAME = re.compile(r'[A-Za-z0-9][A-Za-z0-9_.-]*\.(?:js|css)')


def require(condition, message):
    if not condition:
        raise ValueError(message)


def digest(data):
    return 'sha256-' + base64.b64encode(hashlib.sha256(data).digest()).decode('ascii')


def read(name):
    return (ROOT / name).read_bytes().decode('utf-8')


def unique(pattern, value, label):
    matches = list(pattern.finditer(value))
    require(len(matches) == 1, f'Expected exactly one {label}; found {len(matches)}')
    return matches[0]


class TagParser(HTMLParser):
    def __init__(self, source):
        super().__init__(convert_charrefs=False)
        self.tag = None
        self.attrs = {}
        self.feed(source)

    def handle_starttag(self, tag, attrs):
        self.tag = tag
        self.attrs = dict(attrs)

    def handle_startendtag(self, tag, attrs):
        self.handle_starttag(tag, attrs)


def local_asset(tag):
    p = TagParser(tag)
    if p.tag == 'script':
        attr = 'src'
    elif p.tag == 'link' and 'stylesheet' in (p.attrs.get('rel') or '').lower().split():
        attr = 'href'
    else:
        return None
    url = p.attrs.get(attr)
    if not url:
        return None
    u = urlsplit(url)
    if u.scheme or u.netloc or url.startswith('//'):
        return None  # external fonts etc. are not required release assets
    require(FILENAME.fullmatch(u.path), f'Unsupported local asset: {url}; use a root-level CSS/JS filename')
    require(u.path.endswith('.js' if attr == 'src' else '.css'), f'Wrong asset extension: {url}')
    require(not u.fragment and (not u.query or re.fullmatch(r'v=\d+', u.query)), f'Unexpected query: {url}')
    require(u.path != 'sw.js', 'sw.js is registered by the app, not loaded as a script tag')
    return attr, u.path, url, p.attrs.get('integrity')


def replace_attr(tag, attr, value):
    pattern = re.compile(r'(\s' + re.escape(attr) + r'\s*=\s*)(["\'])(.*?)\2', re.I | re.S)
    matches = list(pattern.finditer(tag))
    require(len(matches) <= 1, f'Duplicate attribute {attr}: {tag}')
    if matches:
        return pattern.sub(lambda m: m[1] + m[2] + value + m[2], tag, count=1)
    # Refuse non-quoted attributes rather than silently duplicating them.
    require(not re.search(r'\s' + re.escape(attr) + r'\s*=', tag, re.I), f'Quote {attr}: {tag}')
    return re.sub(r'(\s*/?>)$', lambda m: f' {attr}="{value}"' + m[1], tag, count=1)


def prepare(html, sw, target):
    """Produce release metadata in memory, leaving app code and assets untouched."""
    unique(META, html, 'dmb-version meta tag')
    unique(VERSION, sw, 'Service Worker VERSION')
    unique(CORE, sw, 'Service Worker CORE')
    html = META.sub(lambda m: m[1] + target + m[3], html)
    html = re.sub(r'(/\* ДМБ v)\d+(: код вынесен в отдельные файлы\. \*/)',
                  lambda m: m[1] + target + m[2], html)
    assets = {}

    def update_tag(m):
        tag = m[0]
        asset = local_asset(tag)
        if not asset:
            return tag
        attr, name, _, _ = asset
        url = f'{name}?v={target}'
        require(url not in assets, f'Duplicate local asset: {url}')
        data = (ROOT / name).read_bytes()
        require(bool(data), f'Empty asset: {name}')
        assets[url] = digest(data)
        return replace_attr(replace_attr(tag, attr, url), 'integrity', assets[url])

    html = TAG.sub(update_tag, html)
    require(assets, 'No required local CSS/JS files found')
    # Hash index.html only AFTER changing all its asset URLs and integrity attributes.
    hashes = {'index.html': digest(html.encode('utf-8')), **assets}
    sw = VERSION.sub(lambda m: m[1] + target + m[3], sw)
    sw = CORE.sub(lambda m: m[1] + json.dumps(hashes, ensure_ascii=False, indent=2) + m[3], sw)
    return html, sw, hashes


def verify(html, sw):
    version = unique(META, html, 'dmb-version meta tag')[2]
    require(unique(VERSION, sw, 'Service Worker VERSION')[2] == version,
            'Version mismatch between index.html and sw.js')
    require(int(version) > 0, 'Release version must be positive')
    actual = json.loads(unique(CORE, sw, 'Service Worker CORE')[2])
    expected = {'index.html': digest(html.encode('utf-8'))}
    for match in TAG.finditer(html):
        asset = local_asset(match[0])
        if not asset:
            continue
        _, name, url, integrity = asset
        require(url == f'{name}?v={version}', f'Version mismatch: {url}')
        require(url not in expected, f'Duplicate local asset: {url}')
        data = (ROOT / name).read_bytes()
        require(bool(data), f'Empty asset: {name}')
        expected[url] = digest(data)
        require(integrity == expected[url], f'HTML integrity mismatch: {name}')
    require(expected == actual, 'CORE mismatch: ' + ', '.join(sorted(
        key for key in expected.keys() | actual.keys() if expected.get(key) != actual.get(key))))
    require(len(expected) > 1, 'No local CSS/JS assets found')
    return version, len(expected)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument('--check', action='store_true', help='Verify current release without modifying files')
    mode.add_argument('--release', action='store_true', help='Increment version and regenerate integrity metadata')
    args = parser.parse_args()
    html, sw = read('index.html'), read('sw.js')
    if args.check:
        version, count = verify(html, sw)
        print(f'OK: dmb-v{version}; {count} required files verified')
        return
    current = unique(META, html, 'dmb-version meta tag')[2]
    require(current == unique(VERSION, sw, 'Service Worker VERSION')[2],
            'Existing version mismatch; restore a consistent baseline before releasing')
    new_version = str(int(current) + 1)
    new_html, new_sw, hashes = prepare(html, sw, new_version)
    # All checks before writing. Only the two metadata-bearing files are changed.
    verify(new_html, new_sw)
    (ROOT / 'index.html').write_bytes(new_html.encode('utf-8'))
    (ROOT / 'sw.js').write_bytes(new_sw.encode('utf-8'))
    version, count = verify(read('index.html'), read('sw.js'))
    print(f'OK: dmb-v{current} -> dmb-v{version}; {count} required files verified')
    print('Updated: index.html, sw.js. Publish them together with every edited app file.')


if __name__ == '__main__':
    try:
        main()
    except (OSError, ValueError) as exc:
        print(f'ERROR: {exc}', file=sys.stderr)
        sys.exit(1)
