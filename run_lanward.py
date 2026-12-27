#!/usr/bin/env python3
"""Lanward One-Click Local Launcher (Python 3 standard library only).

Serves the Lanward web UI on http://127.0.0.1:8000 AND provides a real
local API endpoint (/api/scan) so clicking "Scan my network" in the browser
actually scans your own LAN and renders live devices on the topology map.

ETHICAL USE ONLY: Only scan networks you own or have explicit permission to inspect.
"""

from __future__ import annotations

import argparse
import http.server
import json
import socketserver
import threading
import webbrowser
from pathlib import Path
from typing import Optional

import scanner

ROOT = Path(__file__).resolve().parent
LAST_SCAN: Optional[dict] = None
SCAN_LOCK = threading.Lock()


def perform_scan(no_ping: bool = False, subnet: Optional[str] = None, name: str = "My Live Network") -> dict:
    global LAST_SCAN
    local_ip = scanner.detect_local_ip()
    target_subnet = subnet or scanner.detect_default_subnet(local_ip)
    print(f"[Lanward] Scanning {target_subnet} ({'ARP only' if no_ping else 'ping + ARP + TCP ports'})...")
    result = scanner.build_scan(
        subnet=target_subnet,
        network_name=name,
        ports=scanner.COMMON_PORTS,
        timeout_s=0.30,
        workers=64,
        skip_ping=no_ping,
    )
    with SCAN_LOCK:
        LAST_SCAN = result
    out_file = ROOT / "lanward-scan.json"
    out_file.write_text(json.dumps(result, indent=2), encoding="utf-8")
    print(f"[Lanward] Scan complete: {len(result['devices'])} device(s) found (saved to lanward-scan.json).")
    return result


class LanwardHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def _send_json(self, code: int, payload: dict) -> None:
        data = json.dumps(payload).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self) -> None:
        path = self.path.split("?", 1)[0]
        if path == "/api/health":
            self._send_json(200, {"ok": True, "mode": "lanward-local-launcher"})
            return
        if path == "/api/last-scan":
            with SCAN_LOCK:
                if LAST_SCAN is not None:
                    self._send_json(200, LAST_SCAN)
                    return
            self._send_json(404, {"ok": False, "error": "No scan run yet."})
            return
        if path == "/api/scan":
            query = self.path.split("?", 1)[1] if "?" in self.path else ""
            no_ping = "fast=1" in query or "no_ping=1" in query
            result = perform_scan(no_ping=no_ping)
            self._send_json(200, result)
            return
        super().do_GET()

    def do_POST(self) -> None:
        path = self.path.split("?", 1)[0]
        if path == "/api/scan":
            length = int(self.headers.get("Content-Length", "0") or 0)
            body = self.rfile.read(length).decode("utf-8") if length > 0 else "{}"
            try:
                opts = json.loads(body) if body.strip() else {}
            except json.JSONDecodeError:
                opts = {}
            result = perform_scan(
                no_ping=bool(opts.get("noPing", False)),
                subnet=opts.get("subnet") or None,
                name=str(opts.get("name") or "My Live Network"),
            )
            self._send_json(200, result)
            return
        self._send_json(404, {"ok": False, "error": "Unknown endpoint"})

    def log_message(self, format: str, *args) -> None:
        # Keep console clean except for scan messages
        pass


def main() -> int:
    parser = argparse.ArgumentParser(description="Start Lanward with live local network scanning.")
    parser.add_argument("--port", type=int, default=8000, help="Local HTTP port (default: 8000)")
    parser.add_argument("--no-browser", action="store_true", help="Do not automatically open the browser")
    parser.add_argument("--no-ping", action="store_true", help="Use fast ARP-only mode for initial scan")
    parser.add_argument("--skip-initial-scan", action="store_true", help="Start server without scanning immediately")
    args = parser.parse_args()

    socketserver.TCPServer.allow_reuse_address = True
    httpd = socketserver.ThreadingTCPServer(("127.0.0.1", args.port), LanwardHandler)
    url = f"http://127.0.0.1:{args.port}/?live=1#atlas"

    print(f"[Lanward] Live local app running at {url}")
    print("[Lanward] Only scan networks you own or have permission to inspect. Press Ctrl+C to stop.")

    if not args.skip_initial_scan:
        threading.Thread(target=perform_scan, kwargs={"no_ping": args.no_ping}, daemon=True).start()

    if not args.no_browser:
        threading.Timer(0.6, lambda: webbrowser.open(url)).start()

    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print("\n[Lanward] Stopped.")
    finally:
        httpd.server_close()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
