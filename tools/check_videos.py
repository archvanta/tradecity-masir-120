#!/usr/bin/env python3
"""هر ویدیو را با oEmbed یوتیوب بررسی می‌کند و عنوان اصلی را به‌روز می‌کند.
نتیجه در docs/VIDEO_CHECK_FA.md نوشته می‌شود."""
import json, pathlib, time, datetime, urllib.request, urllib.parse, urllib.error

ROOT = pathlib.Path(__file__).resolve().parent.parent
PREFIX = "window.TRADECITY_PLAYLISTS = "
PATH = ROOT / "data/playlists.js"
playlists = json.loads(PATH.read_text(encoding="utf-8")[len(PREFIX):].rstrip().rstrip(";"))

def check(vid):
    url = "https://www.youtube.com/oembed?format=json&url=" + urllib.parse.quote(
        "https://www.youtube.com/watch?v=" + vid, safe="")
    for attempt in range(4):
        try:
            with urllib.request.urlopen(url, timeout=20) as r:
                return 200, json.load(r)
        except urllib.error.HTTPError as e:
            if e.code != 429:
                return e.code, None
        except Exception:
            pass
        time.sleep(5 * (attempt + 1))
    return 0, None

rows, n, bad, unknown = [], 0, [], []
for p in playlists:
    for v in p["videos"]:
        n += 1
        code, info = check(v["id"])
        if code == 200:
            v["title"] = info["title"].lstrip("▫️ ").strip()
            state = "در دسترس"
            if info.get("author_name"):
                state += " — " + info["author_name"]
        elif code in (400, 401, 403, 404):
            state = f"مشکل ({code})"
            bad.append(n)
        else:
            state = f"نامشخص ({code})"
            unknown.append(n)
        rows.append(f"| {n} | [{v['title'].replace('|', '/')}](https://www.youtube.com/watch?v={v['id']}) | {state} |")
        time.sleep(0.4)

if len(unknown) > 20:
    raise SystemExit(f"بررسی ناموفق: {len(unknown)} ویدیو پاسخ نداد")
today = datetime.date.today().isoformat()
ok = n - len(bad) - len(unknown)
PATH.write_text(PREFIX + json.dumps(playlists, ensure_ascii=False, indent=1) + ";\n", encoding="utf-8")
(ROOT / "docs/VIDEO_CHECK_FA.md").write_text(
    f"# بررسی لینک ویدیوها\n\nتاریخ: {today} — {ok} در دسترس، {len(bad)} مشکل‌دار، {len(unknown)} نامشخص از {n}.\n\n"
    "این بررسی فقط در دسترس بودن و عنوان را می‌سنجد، نه محتوای ویدیو را.\n\n| # | ویدیو | وضعیت |\n|---|---|---|\n"
    + "\n".join(rows) + "\n", encoding="utf-8")
print({"ok": ok, "bad": bad, "unknown": unknown})
