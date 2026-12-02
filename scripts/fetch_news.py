#!/usr/bin/env python3
"""언론사 공개 RSS -> data/news/<피드>.json  (제목·링크·시간만 저장, 기사 본문은 저장하지 않아요)

GitHub Actions(.github/workflows/news.yml)가 30분마다 이 파일을 실행해서 결과를 저장소에 커밋해요.
웹페이지는 다른 사이트의 RSS를 직접 못 읽기 때문(CORS)에, 이렇게 한 번 거쳐서 같은 주소의 JSON으로 만들어 둡니다.

내 컴퓨터에서 해 보기:  python3 scripts/fetch_news.py data/news
언론사를 더하려면 아래 FEEDS 목록에 한 줄을 추가하세요: (파일이름 id, 언론사 이름, 분야, 공개 RSS 주소)
  분야: general(종합) / economy(경제) / it(IT·과학)
"""
import email.utils, html, json, os, re, sys, tempfile, time, urllib.request
import xml.etree.ElementTree as ET
from datetime import datetime, timezone

UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36 dashboard-reference-headlines/1.0"
MAX_ITEMS = 20

# 접속 확인: 2026-12-02. RSS 주소는 각 언론사가 공개한 것이에요. 약관상 제목·링크만 사용해요.
FEEDS = [
    # 종합
    ("yna", "연합뉴스", "general", "https://www.yna.co.kr/rss/news.xml"),
    ("newsis", "뉴시스", "general", "https://newsis.com/RSS/sokbo.xml"),
    ("hani", "한겨레", "general", "https://www.hani.co.kr/rss/"),
    ("khan", "경향신문", "general", "https://www.khan.co.kr/rss/rssdata/total_news.xml"),
    ("chosun", "조선일보", "general", "https://www.chosun.com/arc/outboundfeeds/rss/?outputType=xml"),
    ("donga", "동아일보", "general", "https://rss.donga.com/total.xml"),
    ("kmib", "국민일보", "general", "https://www.kmib.co.kr/rss/data/kmibRssAll.xml"),
    ("sbs", "SBS", "general", "https://news.sbs.co.kr/news/SectionRssFeed.do?sectionId=01&plink=RSSREADER"),
    # 경제
    ("yna-economy", "연합뉴스 경제", "economy", "https://www.yna.co.kr/rss/economy.xml"),
    ("hani-economy", "한겨레 경제", "economy", "https://www.hani.co.kr/rss/economy/"),
    ("khan-economy", "경향신문 경제", "economy", "https://www.khan.co.kr/rss/rssdata/economy_news.xml"),
    ("donga-economy", "동아일보 경제", "economy", "https://rss.donga.com/economy.xml"),
    ("mk", "매일경제", "economy", "https://www.mk.co.kr/rss/30000001/"),
    ("mt", "머니투데이", "economy", "https://rss.mt.co.kr/mt_news.xml"),
    # IT·과학
    ("etnews", "전자신문", "it", "https://rss.etnews.com/Section901.xml"),
    ("zdnet", "ZDNet Korea", "it", "https://feeds.feedburner.com/zdkorea"),
    ("bloter", "블로터", "it", "https://www.bloter.net/rss/allArticle.xml"),
    ("inews24", "아이뉴스24", "it", "https://www.inews24.com/rss/news_inews.xml"),
]

TAG = re.compile(r"<[^>]+>")


def clean(s):
    s = html.unescape(TAG.sub("", s or ""))
    return re.sub(r"\s+", " ", s).strip()


def local(tag):
    return tag.rsplit("}", 1)[-1].lower()


def to_iso(s):
    s = (s or "").strip()
    if not s:
        return ""
    try:
        d = email.utils.parsedate_to_datetime(s)
    except Exception:
        d = None
        for fmt in ("%Y-%m-%dT%H:%M:%S%z", "%Y-%m-%dT%H:%M:%SZ", "%Y-%m-%d %H:%M:%S", "%Y-%m-%dT%H:%M:%S.%f%z"):
            try:
                d = datetime.strptime(s.replace("+09:00", "+0900").replace("Z", "+0000") if "%z" in fmt else s, fmt)
                break
            except Exception:
                continue
    if d is None:
        return ""
    if d.tzinfo is None:  # 시간대가 없으면 한국 시간으로 봄
        d = d.replace(tzinfo=timezone.utc).astimezone(timezone.utc) if s.endswith("Z") else d.replace(tzinfo=timezone(__import__("datetime").timedelta(hours=9)))
    return d.astimezone(timezone.utc).isoformat().replace("+00:00", "Z")


def parse(raw):
    root = ET.fromstring(raw)
    items = []
    for el in root.iter():
        name = local(el.tag)
        if name not in ("item", "entry"):
            continue
        title = link = date = ""
        for c in el:
            n = local(c.tag)
            if n == "title":
                title = clean("".join(c.itertext()))
            elif n == "link":
                href = c.get("href")
                if href and (c.get("rel") in (None, "alternate")):
                    link = href.strip()
                elif not href and (c.text or "").strip():
                    link = c.text.strip()
            elif n in ("pubdate", "published", "updated", "date") and not date:
                date = to_iso(c.text)
        if title and link.startswith(("http://", "https://")):
            items.append({"title": title[:200], "link": link, "pubDate": date})
    return items


def fetch(url):
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "application/rss+xml, application/xml, text/xml, */*"})
    with urllib.request.urlopen(req, timeout=20) as r:
        return r.read(5_000_000)


def write_json(path, obj):
    d = os.path.dirname(path)
    fd, tmp = tempfile.mkstemp(dir=d, prefix=".tmp-", suffix=".json")
    with os.fdopen(fd, "w", encoding="utf-8") as f:
        json.dump(obj, f, ensure_ascii=False, separators=(",", ":"))
    os.chmod(tmp, 0o644)
    os.replace(tmp, path)


def main():
    out = sys.argv[1] if len(sys.argv) > 1 else "data/news"
    os.makedirs(out, exist_ok=True)
    now = datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")
    index = []
    for fid, name, cat, url in FEEDS:
        path = os.path.join(out, fid + ".json")
        try:
            items = parse(fetch(url))
            items.sort(key=lambda x: x["pubDate"] or "", reverse=True)
            items = items[:MAX_ITEMS]
            if not items:
                raise ValueError("no items")
            write_json(path, {"id": fid, "name": name, "category": cat, "source": url, "updatedAt": now, "items": items})
            index.append({"id": fid, "name": name, "category": cat, "ok": True, "count": len(items)})
            print(f"{fid}: {len(items)} items")
        except Exception as e:  # 실패하면 지난 파일을 그대로 두고, 1일 넘게 실패하면 목록에서 숨겨요
            ok, cnt = False, 0
            try:
                old = json.load(open(path, encoding="utf-8"))
                age = time.time() - datetime.fromisoformat(old["updatedAt"].replace("Z", "+00:00")).timestamp()
                ok, cnt = age < 86400, len(old.get("items", []))
            except Exception:
                pass
            index.append({"id": fid, "name": name, "category": cat, "ok": ok, "count": cnt})
            print(f"{fid}: FAIL {e} (keep old: {ok})", file=sys.stderr)
        time.sleep(0.5)
    write_json(os.path.join(out, "index.json"), {"updatedAt": now, "feeds": index})


if __name__ == "__main__":
    main()
