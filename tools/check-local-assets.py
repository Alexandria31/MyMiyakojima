from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit

ROOT = Path(__file__).resolve().parent.parent


class Assets(HTMLParser):
    def __init__(self):
        super().__init__()
        self.paths = []

    def handle_starttag(self, tag, attributes):
        attributes = dict(attributes)
        if tag in ('img', 'script', 'source', 'video'):
            for key in ('src', 'poster'):
                if attributes.get(key):
                    self.paths.append(attributes[key])
            self.paths.extend(part.strip().split()[0] for part in attributes.get('srcset', '').split(',') if part.strip())
        if tag == 'link' and attributes.get('rel') == 'stylesheet':
            self.paths.append(attributes.get('href', ''))


issues = []
for page in ROOT.glob('*.html'):
    parser = Assets()
    parser.feed(page.read_text(encoding='utf-8'))
    for asset in parser.paths:
        parsed = urlsplit(asset)
        if not parsed.scheme and not parsed.netloc and parsed.path:
            target = ROOT / unquote(parsed.path.lstrip('/'))
            if not target.is_file():
                issues.append(f'{page.name}: missing {asset}')
print({'pages': len(list(ROOT.glob('*.html'))), 'asset_issues': issues})
raise SystemExit(bool(issues))
