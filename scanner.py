#!/usr/bin/env python3
"""Lanward local network scanner (Python 3 standard library only).

Generates a `lanward-scan.json` snapshot that you can drag-and-drop
into Lanward's web UI for local visualization and risk coaching.

ETHICAL USE ONLY: Only scan networks you own or have explicit permission to inspect.
"""

from __future__ import annotations

import argparse
import concurrent.futures
import datetime as dt
import ipaddress
import json
import platform
import re
import socket
import subprocess
import time
from pathlib import Path
from typing import Dict, List, Optional, Tuple

COMMON_PORTS = [21, 22, 23, 53, 80, 443, 445, 554, 631, 1883, 3389, 8080, 9100]

# Compact offline OUI vendor prefix table (no external lookups required)
OUI_VENDORS = {
    "00:11:32": "Synology",
    "00:1A:1E": "Aruba",
    "00:1E:0B": "HP",
    "00:24:D7": "D-Link / Intel",
    "10:60:4B": "HP",
    "18:B4:30": "Nest",
    "24:6F:28": "Espressif",
    "3C:52:82": "ASUS / HP",
    "44:19:B6": "Hikvision / OEM",
    "54:2A:1B": "LG",
    "70:85:C2": "MSI / ASRock",
    "88:B1:11": "Intel / Lenovo",
    "A4:2B:8C": "Ubiquiti",
    "A8:A1:59": "ASRock / Acer",
    "B8:27:EB": "Raspberry Pi",
    "C0:56:27": "TP-Link / Belkin",
    "D8:6C:63": "Google",
    "DC:A6:32": "Raspberry Pi",
    "E4:5F:01": "Raspberry Pi",
    "F0:98:9D": "Apple",
}


def detect_local_ip() -> str:
    """Best-effort detection of the primary local IPv4 address."""
    try:
        with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
            s.connect(("192.0.2.1", 80))
            return s.getsockname()[0]
    except OSError:
        return "192.168.1.10"


def detect_default_subnet(local_ip: str) -> str:
    return str(ipaddress.ip_network(f"{local_ip}/24", strict=False))


def detect_gateway_guess(subnet: str) -> str:
    net = ipaddress.ip_network(subnet, strict=False)
    return str(next(net.hosts()))


def ping_host(ip: str, timeout_ms: int = 350) -> Optional[float]:
    """Send a single ICMP echo to wake ARP entries and measure rough latency."""
    system = platform.system().lower()
    if system == "windows":
        cmd = ["ping", "-n", "1", "-w", str(timeout_ms), ip]
    elif system == "darwin":
        cmd = ["ping", "-c", "1", "-W", str(timeout_ms), ip]
    else:
        timeout_s = max(1, round(timeout_ms / 1000))
        cmd = ["ping", "-c", "1", "-W", str(timeout_s), ip]

    start = time.perf_counter()
    try:
        res = subprocess.run(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=2.0)
        if res.returncode == 0:
            return round((time.perf_counter() - start) * 1000, 1)
    except (subprocess.SubprocessError, OSError):
        pass
    return None


def read_arp_table() -> Dict[str, str]:
    """Parse the OS ARP/neighbor cache into {ip: AA:BB:CC:DD:EE:FF}."""
    table: Dict[str, str] = {}
    commands = [["arp", "-a"]]
    if platform.system().lower() == "linux":
        commands.insert(0, ["ip", "neigh"])

    pair_re = re.compile(
        r"(\d{1,3}(?:\.\d{1,3}){3}).*?([0-9a-fA-F]{2}[:-][0-9a-fA-F]{2}[:-][0-9a-fA-F]{2}"
        r"[:-][0-9a-fA-F]{2}[:-][0-9a-fA-F]{2}[:-][0-9a-fA-F]{2})"
    )

    for cmd in commands:
        try:
            out = subprocess.check_output(cmd, text=True, stderr=subprocess.DEVNULL, timeout=5.0)
        except (subprocess.SubprocessError, OSError):
            continue
        for line in out.splitlines():
            m = pair_re.search(line)
            if not m:
                continue
            ip, mac = m.group(1), m.group(2).replace("-", ":").upper()
            if mac in {"FF:FF:FF:FF:FF:FF", "00:00:00:00:00:00"}:
                continue
            table[ip] = mac
        if table:
            break
    return table


def is_randomized_mac(mac: str) -> bool:
    try:
        first_octet = int(mac.split(":")[0], 16)
        return bool(first_octet & 0x02)
    except (ValueError, IndexError):
        return False


def lookup_vendor(mac: str) -> str:
    if not mac or mac == "UNKNOWN":
        return "Unknown"
    prefix = mac[:8].upper()
    if prefix in OUI_VENDORS:
        return OUI_VENDORS[prefix]
    if is_randomized_mac(mac):
        return "Randomized MAC"
    return "Unknown / OEM"


def scan_port(ip: str, port: int, timeout_s: float) -> Optional[int]:
    try:
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
            s.settimeout(timeout_s)
            if s.connect_ex((ip, port)) == 0:
                return port
    except OSError:
        pass
    return None


def scan_ports(ip: str, ports: List[int], timeout_s: float) -> List[int]:
    open_ports: List[int] = []
    with concurrent.futures.ThreadPoolExecutor(max_workers=len(ports)) as ex:
        for res in ex.map(lambda p: scan_port(ip, p, timeout_s), ports):
            if res is not None:
                open_ports.append(res)
    return sorted(open_ports)


def resolve_hostname(ip: str) -> str:
    try:
        host, _, _ = socket.gethostbyaddr(ip)
        return host.split(".")[0]
    except OSError:
        return ""


def infer_device_type(ip: str, gateway: str, hostname: str, ports: List[int], vendor: str) -> str:
    h = hostname.lower()
    v = vendor.lower()
    if ip == gateway or any(k in h for k in ("router", "gateway", "fritz", "unifi")):
        return "router"
    if 554 in ports or "cam" in h or "hikvision" in v:
        return "camera"
    if 631 in ports or 9100 in ports or "print" in h or "laser" in h:
        return "printer"
    if 1883 in ports or any(k in h for k in ("esp", "nest", "bulb", "plug", "sensor", "tv")):
        return "iot"
    if any(k in h for k in ("iphone", "android", "pixel", "galaxy", "phone")):
        return "phone"
    if 445 in ports or 3389 in ports or any(k in h for k in ("desktop", "laptop", "pc", "macbook")):
        return "laptop"
    if 22 in ports or 8080 in ports or "nas" in h or "raspberry" in v or "synology" in v:
        return "server"
    return "unknown"


def build_scan(
    subnet: str,
    network_name: str,
    ports: List[int],
    timeout_s: float,
    workers: int,
    skip_ping: bool,
) -> dict:
    net = ipaddress.ip_network(subnet, strict=False)
    hosts = [str(h) for h in net.hosts()]
    local_ip = detect_local_ip()
    gateway = detect_gateway_guess(subnet)

    latencies: Dict[str, Optional[float]] = {}
    if not skip_ping:
        with concurrent.futures.ThreadPoolExecutor(max_workers=workers) as ex:
            future_map = {ex.submit(ping_host, ip): ip for ip in hosts}
            for fut in concurrent.futures.as_completed(future_map):
                ip = future_map[fut]
                res = fut.result()
                if res is not None:
                    latencies[ip] = res

    arp = read_arp_table()
    discovered_ips = sorted(
        {ip for ip in (set(latencies.keys()) | set(arp.keys()) | {local_ip}) if ipaddress.ip_address(ip) in net},
        key=lambda x: ipaddress.ip_address(x),
    )

    def inspect_host(idx_ip: Tuple[int, str]) -> dict:
        idx, ip = idx_ip
        mac = arp.get(ip, "UNKNOWN")
        vendor = lookup_vendor(mac)
        hostname = resolve_hostname(ip)
        open_ports = scan_ports(ip, ports, timeout_s)
        dev_type = infer_device_type(ip, gateway, hostname, open_ports, vendor)

        if hostname:
            name = hostname
        elif ip == gateway:
            name = "Gateway / Router"
        elif ip == local_ip:
            name = "This Computer"
        else:
            name = f"{dev_type.capitalize()} ({ip.split('.')[-1]})"

        return {
            "id": f"scan-{idx}",
            "name": name,
            "ip": ip,
            "mac": mac,
            "vendor": vendor,
            "type": dev_type,
            "trusted": ip in {gateway, local_ip},
            "latencyMs": int(round(latencies[ip])) if latencies.get(ip) is not None else None,
            "ports": open_ports,
            "notes": (
                "Local host running scanner.py."
                if ip == local_ip
                else ("Detected via local ARP/ping sweep." if ip in arp else "Responded to ping sweep.")
            ),
        }

    with concurrent.futures.ThreadPoolExecutor(max_workers=min(32, max(4, len(discovered_ips)))) as ex:
        devices = list(ex.map(inspect_host, enumerate(discovered_ips, start=1)))

    return {
        "network": {
            "name": network_name,
            "subnet": str(net),
            "gateway": gateway,
            "encryption": "Check Router Settings",
            "dns": "System Default",
            "scannedAt": dt.datetime.now(dt.timezone.utc).replace(microsecond=0).isoformat().replace("+00:00", "Z"),
        },
        "devices": devices,
    }


def parse_args() -> argparse.Namespace:
    local_ip = detect_local_ip()
    default_subnet = detect_default_subnet(local_ip)

    parser = argparse.ArgumentParser(
        description="Scan your own local network and export lanward-scan.json for Lanward."
    )
    parser.add_argument("--subnet", default=default_subnet, help=f"CIDR subnet to scan (default: {default_subnet})")
    parser.add_argument("--name", default="My Home Network", help="Friendly network label for the report")
    parser.add_argument("--output", default="lanward-scan.json", help="Output JSON file path")
    parser.add_argument("--timeout", type=float, default=0.35, help="TCP port probe timeout in seconds (default: 0.35)")
    parser.add_argument("--workers", type=int, default=48, help="Concurrent ping workers (default: 48)")
    parser.add_argument("--no-ping", action="store_true", help="Skip ping sweep and read existing ARP table only")
    return parser.parse_args()


def main() -> int:
    args = parse_args()
    print(f"[Lanward] Scanning {args.subnet} (only scan networks you own or have permission to inspect)...")
    snapshot = build_scan(
        subnet=args.subnet,
        network_name=args.name,
        ports=COMMON_PORTS,
        timeout_s=args.timeout,
        workers=max(1, min(args.workers, 128)),
        skip_ping=args.no_ping,
    )

    out_path = Path(args.output)
    out_path.write_text(json.dumps(snapshot, indent=2), encoding="utf-8")
    print(f"[Lanward] Found {len(snapshot['devices'])} device(s). Saved to {out_path.resolve()}")
    print("[Lanward] Drag and drop that file onto the Lanward Topology Map to visualize it.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
