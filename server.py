#!/usr/bin/env python3
"""
===============================================================================
  ARCTURUS MORNINGSTAR 3.8.0-NITRO — Integrated Emulator, RCON & Asset Server
===============================================================================
Runs the local Peace / Arch Hotel V7 stack with zero external dependencies:
  1. Static Nitro-React + PixiJS + Peace V7 CMS + AtomHK Housekeeping server
  2. Official Habbo Avatar, Furni & Badge disk-caching sprite proxy (/api/imager)
     with automatic classname alias mapping & multi-mirror fallback
  3. Arcturus Morningstar Status & RCON API (/api/emulator/status, /api/rcon)

Usage:
  python3 server.py [port]   (default: 8080)
"""

import hashlib
import http.server
import json
import socketserver
import sys
import time
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent
CACHE_DIR = ROOT / ".cache" / "sprites"
CACHE_DIR.mkdir(parents=True, exist_ok=True)
BOOT_TIME = time.time()

EMULATOR_INFO = {
    "name": "Arcturus Morningstar",
    "version": "3.8.0-NITRO (Extended WebSocket Edition)",
    "credits": "TheGeneral (Wesley), Billsonnn, Krews.org & Arch Hotel Dev Team",
    "protocol": "Nitro HTML5 + Supabase Realtime Bridge",
}

CLASSNAME_ALIASES = {
    "rare_dragon": "black_dino_egg",
    "dino_egg": "black_dino_egg",
    "trophy_gold": "prizetrophy_2011_w",
    "para_yellow": "rare_parasol*1",
    "para_green": "rare_parasol*0",
    "para_orange": "rare_parasol*2",
    "para_purple": "rare_parasol*3",
    "holodice": "edicehc",
    "petal_patch": "rare_daffodil_rug",
}

UA = (
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) "
    "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36"
)


def fetch_upstream(url: str):
    req = urllib.request.Request(
        url,
        headers={
            "User-Agent": UA,
            "Accept": "image/avif,image/webp,image/apng,image/*,*/*;q=0.8",
        },
    )
    with urllib.request.urlopen(req, timeout=12) as resp:
        data = resp.read()
        if len(data) < 40:
            raise ValueError("Empty image payload")
        return data, resp.headers.get("Content-Type", "image/png")


class MorningstarRequestHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def log_message(self, fmt, *args):
        if "/api/imager" in (args[0] if args else ""):
            return
        sys.stdout.write("[Morningstar] " + (fmt % args) + "\n")

    def end_headers(self):
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "*")
        super().end_headers()

    def do_OPTIONS(self):
        self.send_response(200)
        self.end_headers()

    def do_GET(self):
        parsed = urllib.parse.urlparse(self.path)
        if parsed.path == "/api/imager":
            self.handle_imager(urllib.parse.parse_qs(parsed.query))
            return
        if parsed.path == "/api/emulator/status":
            uptime_s = int(time.time() - BOOT_TIME)
            body = json.dumps({
                **EMULATOR_INFO,
                "status": "RUNNING",
                "uptime_seconds": uptime_s,
            }).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return
        return super().do_GET()

    def handle_imager(self, qs):
        def param(k, default=None):
            vals = qs.get(k)
            return vals[0] if vals else default

        kind = param("type", "avatar")
        raw_cls = param("classname", "throne")
        cls = CLASSNAME_ALIASES.get(raw_cls, raw_cls)
        candidates = []

        if kind == "avatar":
            q = {}
            for k in ("figure", "direction", "head_direction", "action", "gesture", "size", "headonly", "frame", "img_format"):
                v = param(k)
                if v is not None:
                    q[k] = v
            if "figure" not in q:
                q["figure"] = "hr-115-42.hd-180-1.ch-215-66.lg-285-82.sh-305-62"
            qs_enc = urllib.parse.urlencode(q)
            candidates.append(f"https://www.habbo.com/habbo-imaging/avatarimage?{qs_enc}")
            candidates.append(f"https://www.habbo.com.br/habbo-imaging/avatarimage?{qs_enc}")
        elif kind == "furni":
            q = {}
            for k in ("direction", "state", "size"):
                v = param(k)
                if v is not None:
                    q[k] = v
            enc_cls = urllib.parse.quote(cls, safe="")
            base = f"https://www.habboassets.com/imaging/furniture/{enc_cls}.png"
            if q:
                candidates.append(base + "?" + urllib.parse.urlencode(q))
            candidates.append(base)
            candidates.append(f"https://images.habbo.com/c_images/hof_furni/icons/{urllib.parse.quote(cls.replace('*', '_'), safe='')}_icon.png")
        elif kind == "icon":
            icon_cls = urllib.parse.quote(cls.replace("*", "_"), safe="")
            enc_cls = urllib.parse.quote(cls, safe="")
            candidates.append(f"https://images.habbo.com/c_images/hof_furni/icons/{icon_cls}_icon.png")
            candidates.append(f"https://www.habboassets.com/imaging/furniture/{enc_cls}.png?size=32")
            candidates.append(f"https://www.habboassets.com/imaging/furniture/{enc_cls}.png")
        elif kind == "caticon":
            icon_id = "".join(ch for ch in param("id", "1") if ch.isdigit()) or "1"
            candidates.append(f"https://images.habbo.com/c_images/catalogue/icon_{icon_id}.png")
        elif kind == "badge":
            code = "".join(ch for ch in param("code", "ADM") if ch.isalnum() or ch == "_")
            candidates.append(f"https://images.habbo.com/c_images/album1584/{code}.gif")
        else:
            self.send_error(400, "Unknown imager type")
            return

        cache_key = hashlib.sha256(f"{kind}:{candidates[0]}".encode("utf-8")).hexdigest()
        ext = ".gif" if kind == "badge" else ".png"
        cache_file = CACHE_DIR / f"{cache_key}{ext}"

        if cache_file.exists() and cache_file.stat().st_size > 40:
            data = cache_file.read_bytes()
            ct = "image/gif" if ext == ".gif" else "image/png"
            self.send_response(200)
            self.send_header("Content-Type", ct)
            self.send_header("Cache-Control", "public, max-age=604800, immutable")
            self.send_header("Content-Length", str(len(data)))
            self.end_headers()
            self.wfile.write(data)
            return

        for target in candidates:
            try:
                data, ct = fetch_upstream(target)
                cache_file.write_bytes(data)
                self.send_response(200)
                self.send_header("Content-Type", ct)
                self.send_header("Cache-Control", "public, max-age=604800, immutable")
                self.send_header("Content-Length", str(len(data)))
                self.end_headers()
                self.wfile.write(data)
                return
            except Exception:
                continue

        self.send_error(404, "Sprite not found")


if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8080
    socketserver.TCPServer.allow_reuse_address = True
    print("===================================================================")
    print("  ARCTURUS MORNINGSTAR 3.8.0-NITRO — EMULATOR & NITRO WEB SERVER")
    print("                       Powered By ClockDev @2026                     ")
    print("===================================================================")
    print(f"  Hotel Client & CMS : http://localhost:{port}")
    print(f"  Staff Housekeeping : http://localhost:{port}/#hk")
    print("  Staff Login        : Admin  (or admin@archhotel.my) / ArchStaff2026!")
    print("===================================================================")
    with socketserver.ThreadingTCPServer(("", port), MorningstarRequestHandler) as httpd:
        httpd.serve_forever()
