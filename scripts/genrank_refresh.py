#!/usr/bin/env python3
"""Refresh only SilverRank course matches from the official GenRank weekly API."""
import json
import os
import sys
from datetime import date, datetime, timezone
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.request import build_opener, HTTPRedirectHandler, Request

CATEGORY = "places-travel-attractions"
API = f"https://www.genrank.com/api/v2/categories/{CATEGORY}/rankings?language=ko&limit=30"
SOURCE = f"https://www.genrank.com/ko-kr/c/{CATEGORY}"
COURSES = {
    "국립중앙박물관": "museum", "서울숲": "forest", "서울식물원": "garden",
    "덕수궁": "palace", "서울공예박물관": "craft",
    "온양온천시장": "market", "온양온천전통시장": "market", "온양온천": "onyang",
}

class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None

def parse(payload):
    if payload["category"]["key"] != CATEGORY:
        raise ValueError()
    week = date.fromisoformat(payload["week_start"]).isoformat()
    for_rows = payload["rankings"]
    if not isinstance(for_rows, list):
        raise ValueError()
    result, seen = [], set()
    for row in for_rows:
        name, rank = row.get("name"), row.get("rank")
        cid = COURSES.get(name)
        if not cid or cid in seen or type(rank) is not int or rank < 1:
            continue
        selected = {"id": cid, "name": name, "rank": rank}
        previous = row.get("previous_rank")
        if type(previous) is int and previous >= 1:
            selected["previousRank"] = previous
        result.append(selected)
        seen.add(cid)
    if not result:
        raise ValueError()
    return {"source": "GenRank.com", "sourceUrl": SOURCE, "category": CATEGORY,
            "weekStart": week, "fetchedAt": datetime.now(timezone.utc).isoformat(),
            "rows": result}

def main():
    key = os.environ.get("GENRANK_API_KEY")
    if not key:
        print("GENRANK_API_KEY secret was not supplied.", file=sys.stderr)
        return 1
    req = Request(API, headers={"Authorization": "Bearer " + key, "Accept": "application/json"})
    try:
        with build_opener(NoRedirect()).open(req, timeout=15) as response:
            data = parse(json.load(response))
    except HTTPError as exc:
        print(f"GenRank HTTP {exc.code}; kept existing snapshot.", file=sys.stderr)
        return 1
    except (URLError, TimeoutError, OSError, ValueError, KeyError, TypeError, AttributeError):
        print("GenRank request or response validation failed; kept existing snapshot.", file=sys.stderr)
        return 1
    dest = Path(__file__).resolve().parents[1] / "data/genrank-snapshot.json"
    dest.parent.mkdir(exist_ok=True)
    temp = dest.with_suffix(".tmp")
    temp.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    temp.replace(dest)
    print(f"Updated GenRank.com weekly snapshot {data['weekStart']} ({len(data['rows'])} matching courses).")
    return 0

if __name__ == "__main__":
    sys.exit(main())
