#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""jnts.kr IndexNow 알림 도우미 (#051, 2027-01-01)

- 바뀐 페이지만 네이버(searchadvisor.naver.com/indexnow)와 빙·글로벌 엔드포인트(api.indexnow.org/indexnow)에 POST 로 알린다.
- 키 파일은 사이트 루트의 {key}.txt (본문 = key). IndexNow 규칙: 8~128자, [0-9a-fA-F-].
- 네이버 공식 문서: https://searchadvisor.naver.com/guide/indexnow-request
  POST /indexnow  Content-Type: application/json; charset=utf-8
  { "host": "jnts.kr", "key": "...", "urlList": ["https://jnts.kr/help/"] }
- 응답 200(성공) / 202(수신, 키 확인 중)는 "알림이 접수됨"일 뿐 검색 노출을 보장하지 않는다.
- 바뀌지 않은 주소는 다시 보내지 않는다. 같은 주소를 여러 번 부르지 않도록 URL 은 중복 제거 후 1회만 보낸다.

사용 예:
  # 마지막 커밋에서 바뀐 index.html 을 URL 로 바꿔 알리기 (월요일 자동 발행 등 배포 뒤 한 번)
  python3 scripts/indexnow_notify.py --changed HEAD~1

  # 주소를 직접 지정
  python3 scripts/indexnow_notify.py --urls https://jnts.kr/help/ https://jnts.kr/

  # 보내기 전에 어떤 URL 이 나갈지만 확인
  python3 scripts/indexnow_notify.py --changed HEAD~1 --dry-run

  # 같은 주소의 sitemap.xml lastmod 도 함께 맞추기 (YYYY-MM-DD)
  python3 scripts/indexnow_notify.py --urls https://jnts.kr/help/ --set-lastmod 2027-01-04
"""
import argparse
import json
import os
import re
import subprocess
import sys
import urllib.error
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
HOST = 'jnts.kr'
SITE = 'https://jnts.kr'
ENDPOINTS = [
    ('naver', 'https://searchadvisor.naver.com/indexnow'),
    ('bing', 'https://api.indexnow.org/indexnow'),
]
# IndexNow 로 알리지 않는 경로 (사이트맵에 없거나 공개 대상이 아닌 페이지)
SKIP_PREFIX = ('privacy/2026-', 'scripts/', '.git/')


def find_key():
    """사이트 루트의 {key}.txt 에서 키를 읽는다 (파일 이름 == 본문)."""
    for name in sorted(os.listdir(ROOT)):
        if re.fullmatch(r'[0-9a-fA-F-]{8,128}\.txt', name):
            val = open(os.path.join(ROOT, name), encoding='utf-8').read().strip()
            if name[:-4] == val:
                return val
    raise SystemExit('IndexNow key file not found at repo root (expected {key}.txt)')


def file_to_url(path):
    path = path.replace('\\', '/')
    if path in ('index.html', './index.html'):
        return SITE + '/'
    if path.endswith('/index.html'):
        return SITE + '/' + path[:-len('index.html')]
    return None


def urls_from_git(ref):
    out = subprocess.run(['git', '-C', ROOT, 'diff', '--name-only', ref],
                         capture_output=True, text=True, check=True).stdout
    urls = []
    for p in out.splitlines():
        p = p.strip()
        if not p or p.startswith(SKIP_PREFIX):
            continue
        u = file_to_url(p)
        if u:
            urls.append(u)
    return urls


def clean_urls(urls):
    out = []
    seen = set()
    for u in urls:
        u = u.strip()
        if not u:
            continue
        if u.rstrip('/') == SITE:
            u = SITE + '/'
        if not u.startswith(SITE + '/'):
            print('  skip (not on jnts.kr):', u)
            continue
        if u not in seen:
            seen.add(u)
            out.append(u)
    return out


def set_lastmod(urls, date):
    if not re.fullmatch(r'\d{4}-\d\d-\d\d', date):
        raise SystemExit('--set-lastmod needs YYYY-MM-DD')
    path = os.path.join(ROOT, 'sitemap.xml')
    s = open(path, encoding='utf-8').read()
    n = 0
    for u in urls:
        pat = re.compile(r'(<loc>' + re.escape(u) + r'</loc>\s*<lastmod>)(\d{4}-\d\d-\d\d)(</lastmod>)')
        s, k = pat.subn(lambda m: m.group(1) + date + m.group(3), s)
        n += k
    open(path, 'w', encoding='utf-8').write(s)
    print('sitemap.xml lastmod -> %s : %d url(s)' % (date, n))


def post_json(endpoint, payload):
    data = json.dumps(payload, ensure_ascii=False).encode('utf-8')
    req = urllib.request.Request(endpoint, data=data, method='POST', headers={
        'Content-Type': 'application/json; charset=utf-8',
        'User-Agent': 'jnts-indexnow-notify/1.0 (+https://jnts.kr)',
    })
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            return r.status, r.read().decode('utf-8', 'ignore')[:200]
    except urllib.error.HTTPError as e:
        return e.code, e.read().decode('utf-8', 'ignore')[:200]
    except Exception as e:  # noqa: BLE001
        return None, str(e)


def main():
    ap = argparse.ArgumentParser(description='jnts.kr IndexNow 알림 (바뀐 페이지만)')
    ap.add_argument('--urls', nargs='*', default=[], help='알릴 주소들 (https://jnts.kr/... )')
    ap.add_argument('--changed', metavar='GIT_REF', help='이 git 기준(예: HEAD~1)에서 바뀐 index.html → 주소 자동')
    ap.add_argument('--set-lastmod', metavar='YYYY-MM-DD', help='같은 주소의 sitemap.xml lastmod 도 이 날짜로')
    ap.add_argument('--dry-run', action='store_true', help='보내지 않고 나갈 주소만 출력')
    ap.add_argument('--naver-only', action='store_true')
    ap.add_argument('--bing-only', action='store_true')
    a = ap.parse_args()

    urls = list(a.urls)
    if a.changed:
        urls += urls_from_git(a.changed)
    urls = clean_urls(urls)
    if not urls:
        print('no changed URLs — nothing to send')
        return 0

    if a.set_lastmod:
        set_lastmod(urls, a.set_lastmod)

    key = find_key()
    payload = {'host': HOST, 'key': key, 'urlList': urls}
    print('IndexNow host=%s  urls=%d' % (HOST, len(urls)))
    for u in urls:
        print('  -', u)
    if a.dry_run:
        print('dry-run: not sent')
        return 0

    rc = 0
    for name, endpoint in ENDPOINTS:
        if a.naver_only and name != 'naver':
            continue
        if a.bing_only and name != 'bing':
            continue
        code, body = post_json(endpoint, payload)
        ok = code in (200, 202)
        print('%s %s → HTTP %s %s' % (name, endpoint, code, body))
        if not ok:
            rc = 1
    return rc


if __name__ == '__main__':
    sys.exit(main())
