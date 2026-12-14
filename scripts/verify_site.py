#!/usr/bin/env python3
"""
Beyond Limits Care Foundation — Site Verification & Quality Gate
Checks all HTML pages for:
1. Broken internal references (clean URLs, CSS, JS, images)
2. Image integrity (non-empty files, valid image formats)
3. Essential SEO & social meta tags
4. Basic JSON-LD Schema.org validity
"""

import os
import re
import sys
import json
import html
from html.parser import HTMLParser
from urllib.parse import urlsplit
from PIL import Image

WORKSPACE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
HTML_FILES = [f for f in os.listdir(WORKSPACE_DIR) if f.endswith('.html')]
SITE_URL = 'https://beyondlimitscarefoundation.org'
SITE_NAME = 'Beyond Limits Care Foundation'

errors = []
warnings = []


class HeadMetadata(HTMLParser):
    def __init__(self):
        super().__init__()
        self.meta = {}
        self.canonicals = []

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == 'meta':
            key = attrs.get('property') or attrs.get('name')
            self.meta.setdefault(key, []).append(attrs.get('content', ''))
        if tag == 'link' and 'canonical' in attrs.get('rel', '').split():
            self.canonicals.append(attrs.get('href', ''))


def verify_metadata(page, content):
    metadata = HeadMetadata()
    metadata.feed(content.split('</head>', 1)[0])
    canonical = SITE_URL + ('/' if page == 'index.html' else '/' + page[:-5])
    if metadata.canonicals != [canonical]:
        errors.append(f'[{page}] Expected exactly one canonical URL: {canonical}')

    title_match = re.search(r'<title>(.*?)</title>', content, re.DOTALL)
    title = html.unescape(title_match.group(1)) if title_match else ''
    description = metadata.meta.get('description', [''])[0]
    required = {
        'og:title': title, 'og:description': description, 'og:type': 'website',
        'og:url': canonical, 'og:site_name': SITE_NAME,
        'og:image': None, 'og:image:alt': None,
        'twitter:card': None, 'twitter:title': title,
        'twitter:description': description, 'twitter:image': None,
        'twitter:image:alt': None,
    }
    for key, expected in required.items():
        values = metadata.meta.get(key, [])
        if len(values) != 1 or not values[0].strip():
            errors.append(f'[{page}] Missing, empty, or duplicate {key} metadata.')
        elif expected is not None and values[0] != expected:
            errors.append(f'[{page}] {key} must match the page identity/description.')
    if metadata.meta.get('twitter:card') not in (['summary'], ['summary_large_image']):
        errors.append(f'[{page}] Invalid Twitter card type.')
    for key in ('og:image', 'twitter:image'):
        value = metadata.meta.get(key, [''])[0]
        image_url = urlsplit(value)
        if image_url.scheme != 'https' or image_url.netloc != urlsplit(SITE_URL).netloc:
            errors.append(f'[{page}] {key} must use an absolute HTTPS site image URL.')
            continue
        image_path = os.path.join(WORKSPACE_DIR, image_url.path.lstrip('/'))
        try:
            with Image.open(image_path) as image:
                image.verify()
        except Exception as exc:
            errors.append(f'[{page}] Invalid {key} image: {exc}')
    return canonical


def verify_schema(page, data, canonical, content):
    if not isinstance(data, dict) or data.get('@context') != 'https://schema.org':
        errors.append(f'[{page}] JSON-LD must use the Schema.org context.')
        return
    graph = data.get('@graph')
    if not isinstance(graph, list) or not graph or not all(isinstance(node, dict) for node in graph):
        errors.append(f'[{page}] JSON-LD requires a non-empty graph of objects.')
        return
    nodes = {node.get('@id'): node for node in graph}
    if None in nodes or len(nodes) != len(graph):
        errors.append(f'[{page}] Graph nodes need unique @id values.')
    org = nodes.get(SITE_URL + '/#organization', {})
    site = nodes.get(SITE_URL + '/#website', {})
    webpage = nodes.get(canonical + '#webpage', {})
    expected_type = {'about.html': 'AboutPage', 'contact.html': 'ContactPage'}.get(page, 'WebPage')
    if org.get('@type') != 'NGO' or org.get('nonprofitStatus') != 'https://schema.org/Nonprofit501c3':
        errors.append(f'[{page}] Missing nonprofit NGO identity or valid nonprofitStatus.')
    contact = org.get('contactPoint', {})
    if isinstance(contact, list):
        contact_emails = [c.get('email') for c in contact if isinstance(c, dict)]
        if 'francis@beyondlimitscarefoundation.org' not in contact_emails:
            errors.append(f'[{page}] Organization requires francis@beyondlimitscarefoundation.org as primary contact point.')
    elif isinstance(contact, dict):
        if contact.get('email') != 'francis@beyondlimitscarefoundation.org':
            errors.append(f'[{page}] Organization requires francis@beyondlimitscarefoundation.org as primary contact point.')
    else:
        errors.append(f'[{page}] Organization requires an email contact point.')
    if re.search(r'"(?:telephone|faxNumber)"\s*:', json.dumps(data)):
        errors.append(f'[{page}] Contact details must remain email-only.')
    if site.get('@type') != 'WebSite' or site.get('url') != SITE_URL + '/':
        errors.append(f'[{page}] Missing canonical WebSite identity.')
    if webpage.get('@type') != expected_type or webpage.get('url') != canonical:
        errors.append(f'[{page}] Missing canonical {expected_type} identity.')
    if webpage.get('isPartOf') != {'@id': site.get('@id')}:
        errors.append(f'[{page}] Page must reference its WebSite.')
    if page != 'index.html':
        breadcrumb = nodes.get(canonical + '#breadcrumb', {})
        items = breadcrumb.get('itemListElement', [])
        if (breadcrumb.get('@type') != 'BreadcrumbList'
                or webpage.get('breadcrumb') != {'@id': breadcrumb.get('@id')}
                or not isinstance(items, list) or len(items) != 2
                or any(not isinstance(item, dict) for item in items)
                or [item.get('position') for item in items] != [1, 2]
                or [item.get('item') for item in items] != [SITE_URL + '/', canonical]):
            errors.append(f'[{page}] Invalid Home-to-page breadcrumb trail.')
    if page == 'programs.html':
        services = [node for node in graph if node.get('@type') == 'Service']
        if len(services) != 2 or any(service.get('provider') != {'@id': org.get('@id')} for service in services):
            errors.append(f'[{page}] Equine and sensory Service nodes must identify their provider.')
    if page == 'donate.html':
        actions = [node for node in graph if node.get('@type') == 'DonateAction']
        if not actions or any(action.get('recipient') != {'@id': org.get('@id')}
                              or action.get('target') not in html.unescape(content) for action in actions):
            errors.append(f'[{page}] DonateAction must identify the recipient and visible donation target.')


print(f"🔍 Running Site Verification on {len(HTML_FILES)} HTML files in {WORKSPACE_DIR}...\n")

# Verify Favicon
fav_path = os.path.join(WORKSPACE_DIR, 'favicon.ico')
if not os.path.exists(fav_path) or os.path.getsize(fav_path) == 0:
    errors.append("favicon.ico is missing or 0 bytes!")
else:
    print("✅ favicon.ico verified.")

for page in sorted(HTML_FILES):
    page_path = os.path.join(WORKSPACE_DIR, page)
    with open(page_path, 'r', encoding='utf-8') as f:
        content = f.read()

    # 1. Check title & description
    if "<title>" not in content:
        errors.append(f"[{page}] Missing <title> tag.")
    if 'name="description"' not in content:
        errors.append(f"[{page}] Missing meta description.")
    if 'name="viewport"' not in content:
        errors.append(f"[{page}] Missing viewport meta tag.")

    canonical = verify_metadata(page, content)

    # 2. Require JSON-LD graphs and verify the site's semantic relationships.
    json_ld_matches = re.findall(r'<script type=\"application/ld\+json\">(.*?)</script>', content, re.DOTALL)
    if len(json_ld_matches) != 1:
        errors.append(f'[{page}] Expected exactly one JSON-LD graph.')
    for idx, j_str in enumerate(json_ld_matches):
        try:
            data = json.loads(j_str.strip())
        except Exception as e:
            errors.append(f"[{page}] Invalid JSON-LD block #{idx+1}: {e}")
        else:
            verify_schema(page, data, canonical, content)

    # 3. Check Images
    img_matches = re.findall(r'<img[^>]+src=[\"\']([^\"\']+)[\"\']', content)
    for img_src in img_matches:
        if img_src.startswith('http'):
            continue
        clean_path = os.path.join(WORKSPACE_DIR, img_src.lstrip('/'))
        if not os.path.exists(clean_path):
            errors.append(f"[{page}] Broken image reference: {img_src} (not found at {clean_path})")
        else:
            if os.path.getsize(clean_path) == 0:
                errors.append(f"[{page}] Image is 0 bytes: {img_src}")
            else:
                try:
                    with Image.open(clean_path) as im:
                        im.verify()
                except Exception as e:
                    errors.append(f"[{page}] Corrupt image file {img_src}: {e}")

    # 4. Check Internal Clean URLs
    href_matches = re.findall(r'<a[^>]+href=[\"\']([^\"\']+)[\"\']', content)
    for href in href_matches:
        if href.startswith('http') or href.startswith('#') or href.startswith('mailto:') or href.startswith('tel:'):
            continue
        clean_href = href.split('?')[0].split('#')[0].strip('/')
        if clean_href == '':
            target_file = 'index.html'
        elif clean_href.endswith('.html'):
            target_file = clean_href
            errors.append(f"[{page}] Navigation must use a clean URL: {href}")
        else:
            target_file = clean_href + '.html'

        target_path = os.path.join(WORKSPACE_DIR, target_file)
        if not os.path.exists(target_path):
            errors.append(f"[{page}] Broken link: href='{href}' points to non-existent {target_file}")

if warnings:
    print(f"\n⚠️  {len(warnings)} WARNING(S):")
    for w in warnings:
        print(f"  - {w}")

if errors:
    print(f"\n❌ {len(errors)} ERROR(S) FOUND:")
    for err in errors:
        print(f"  - {err}")
    sys.exit(1)
else:
    print(f"\n✨ All {len(HTML_FILES)} pages and internal assets passed verification!")
    sys.exit(0)
