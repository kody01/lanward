// Lanward — Risk knowledge base & realistic demo network scenarios.
// All demo data is synthetic and safe for public live previews.

export const PORT_RULES = {
  21: {
    name: "FTP",
    severity: "high",
    penalty: 18,
    summary: "Unencrypted file transfer service.",
    why: "FTP sends usernames, passwords, and files in plain text. Anyone on the same Wi-Fi can sniff credentials.",
    fix: [
      "Disable FTP on the device if you do not actively use it.",
      "Switch to SFTP (SSH) or a password-protected HTTPS web portal instead."
    ]
  },
  22: {
    name: "SSH",
    severity: "low",
    penalty: 4,
    summary: "Remote command-line access (encrypted).",
    why: "SSH itself is secure, but leaving it open on a weak password allows brute-force attempts from other devices on the LAN.",
    fix: [
      "Use SSH key authentication instead of passwords.",
      "Restrict SSH access to trusted devices or disable it when unused."
    ]
  },
  23: {
    name: "Telnet",
    severity: "high",
    penalty: 24,
    summary: "Legacy unencrypted remote shell.",
    why: "Telnet has no encryption and is heavily targeted by IoT botnets (such as Mirai) using default passwords.",
    fix: [
      "Disable Telnet immediately in the device admin interface.",
      "Update device firmware and change default admin credentials."
    ]
  },
  53: {
    name: "DNS",
    severity: "info",
    penalty: 0,
    summary: "Domain name resolution service.",
    why: "Normal on your router or a local DNS resolver (like Pi-hole). Unexpected on laptops or cameras.",
    fix: [
      "Verify this device is supposed to act as a DNS server.",
      "Ensure DNS forwarding is not exposed to the public internet."
    ]
  },
  80: {
    name: "HTTP",
    severity: "medium",
    penalty: 8,
    summary: "Unencrypted web admin panel.",
    why: "Admin logins and settings sent over plain HTTP can be intercepted on shared or compromised Wi-Fi.",
    fix: [
      "Enable HTTPS on the device dashboard if supported.",
      "Keep admin interfaces off guest Wi-Fi networks."
    ]
  },
  443: {
    name: "HTTPS",
    severity: "info",
    penalty: 0,
    summary: "Encrypted web interface.",
    why: "Standard encrypted web access. Safe as long as the device uses a strong password and up-to-date firmware.",
    fix: [
      "Confirm the device password is unique and not a factory default."
    ]
  },
  445: {
    name: "SMB",
    severity: "high",
    penalty: 16,
    summary: "Windows/Samba local file sharing.",
    why: "Open SMB shares are a common way ransomware and worms spread sideways across home and dorm networks.",
    fix: [
      "Turn off file sharing on networks you do not fully trust.",
      "Require strong account passwords and enable OS firewall rules."
    ]
  },
  554: {
    name: "RTSP",
    severity: "high",
    penalty: 15,
    summary: "IP camera video stream port.",
    why: "Many budget cameras expose RTSP streams with weak or blank credentials, letting anyone on the network watch live video.",
    fix: [
      "Set a strong unique password for RTSP streaming.",
      "Move IP cameras to an isolated Guest or IoT VLAN."
    ]
  },
  631: {
    name: "IPP",
    severity: "low",
    penalty: 3,
    summary: "Network printing service.",
    why: "Expected on printers and print servers. Usually low risk on a trusted home network.",
    fix: [
      "Disable wireless direct printing if you only print over your main Wi-Fi."
    ]
  },
  1883: {
    name: "MQTT",
    severity: "medium",
    penalty: 10,
    summary: "Unencrypted smart-home message broker.",
    why: "IoT devices often allow anonymous MQTT connections, leaking sensor readings or allowing fake commands.",
    fix: [
      "Enable username/password authentication and TLS (port 8883).",
      "Isolate smart-home hardware from personal computers."
    ]
  },
  3389: {
    name: "RDP",
    severity: "high",
    penalty: 20,
    summary: "Remote Desktop Protocol.",
    why: "RDP allows full graphical control of a computer. If misconfigured or poorly protected, it is a prime target for intrusion.",
    fix: [
      "Disable Remote Desktop if you do not actively need it.",
      "Require Network Level Authentication (NLA) and never port-forward 3389 to the internet."
    ]
  },
  8080: {
    name: "HTTP-Alt",
    severity: "medium",
    penalty: 7,
    summary: "Alternative web console or proxy.",
    why: "Often used by local dashboards, routers, or development servers running without authentication.",
    fix: [
      "Check which app is listening on port 8080 and shut it down if unneeded.",
      "Bind development servers to localhost (127.0.0.1) instead of 0.0.0.0."
    ]
  },
  9100: {
    name: "JetDirect",
    severity: "low",
    penalty: 4,
    summary: "Raw network printing port.",
    why: "Normal on older laser printers. Anyone on the network can send print jobs without logging in.",
    fix: [
      "Keep printers on a private home network rather than shared Wi-Fi."
    ]
  }
};

export const DEMO_SCENARIOS = {
  "clean-home": {
    id: "clean-home",
    label: "Clean Home Wi-Fi",
    description: "Well-maintained home network with modern encryption and minimal open services.",
    network: {
      name: "OakStreet_5G",
      subnet: "192.168.1.0/24",
      gateway: "192.168.1.1",
      encryption: "WPA3-Personal",
      dns: "1.1.1.1 (DoH)",
      scannedAt: "2026-12-22T18:40:00Z"
    },
    devices: [
      {
        id: "rtr-1",
        name: "Home Gateway",
        ip: "192.168.1.1",
        mac: "A4:2B:8C:10:44:01",
        vendor: "Ubiquiti",
        type: "router",
        trusted: true,
        latencyMs: 1,
        ports: [53, 443],
        notes: "Firmware 4.1.x up to date. Remote admin disabled."
      },
      {
        id: "pc-1",
        name: "Workstation Laptop",
        ip: "192.168.1.24",
        mac: "3C:52:82:AA:19:7B",
        vendor: "ASUS",
        type: "laptop",
        trusted: true,
        latencyMs: 4,
        ports: [],
        notes: "Firewall enabled. No inbound listening ports exposed."
      },
      {
        id: "phn-1",
        name: "Pixel Phone",
        ip: "192.168.1.31",
        mac: "D8:6C:63:42:F1:08",
        vendor: "Google",
        type: "phone",
        trusted: true,
        latencyMs: 12,
        ports: [],
        notes: "Private randomized MAC enabled."
      },
      {
        id: "phn-2",
        name: "iPhone (Family)",
        ip: "192.168.1.37",
        mac: "F0:98:9D:12:88:2A",
        vendor: "Apple",
        type: "phone",
        trusted: true,
        latencyMs: 14,
        ports: [],
        notes: "Automatic security updates enabled."
      },
      {
        id: "nas-1",
        name: "Backup NAS",
        ip: "192.168.1.10",
        mac: "00:11:32:7E:99:C4",
        vendor: "Synology",
        type: "server",
        trusted: true,
        latencyMs: 2,
        ports: [443],
        notes: "HTTPS enforced. Two-factor authentication active."
      },
      {
        id: "prt-1",
        name: "Desk Printer",
        ip: "192.168.1.50",
        mac: "10:60:4B:31:0F:72",
        vendor: "HP",
        type: "printer",
        trusted: true,
        latencyMs: 6,
        ports: [631],
        notes: "USB + local IPP printing only."
      },
      {
        id: "iot-1",
        name: "Smart Thermostat",
        ip: "192.168.1.72",
        mac: "18:B4:30:22:11:9E",
        vendor: "Nest",
        type: "iot",
        trusted: true,
        latencyMs: 18,
        ports: [],
        notes: "Cloud-managed, no local ports exposed."
      }
    ]
  },

  "risky-smarthome": {
    id: "risky-smarthome",
    label: "Smart Home with Risks",
    description: "Mixed home network with an unknown camera, legacy Telnet, and open RDP.",
    network: {
      name: "Home_WiFi_2.4G",
      subnet: "192.168.0.0/24",
      gateway: "192.168.0.1",
      encryption: "WPA2-Personal",
      dns: "ISP Default (Unencrypted)",
      scannedAt: "2026-12-22T18:52:00Z"
    },
    devices: [
      {
        id: "rtr-2",
        name: "ISP Router",
        ip: "192.168.0.1",
        mac: "C0:56:27:44:21:00",
        vendor: "TP-Link",
        type: "router",
        trusted: true,
        latencyMs: 1,
        ports: [53, 80, 8080],
        notes: "HTTP admin panel reachable without TLS."
      },
      {
        id: "pc-2",
        name: "Gaming Desktop",
        ip: "192.168.0.15",
        mac: "70:85:C2:9B:33:E1",
        vendor: "MSI",
        type: "laptop",
        trusted: true,
        latencyMs: 2,
        ports: [445, 3389],
        notes: "Both SMB file sharing and Remote Desktop are exposed on the LAN."
      },
      {
        id: "cam-1",
        name: "Unknown IP Camera",
        ip: "192.168.0.88",
        mac: "44:19:B6:77:01:FE",
        vendor: "Unknown / OEM",
        type: "camera",
        trusted: false,
        latencyMs: 24,
        ports: [23, 80, 554],
        notes: "Device not recognized. Telnet and RTSP video stream open."
      },
      {
        id: "iot-2",
        name: "DIY Sensor Hub",
        ip: "192.168.0.94",
        mac: "24:6F:28:5A:C0:12",
        vendor: "Espressif",
        type: "iot",
        trusted: true,
        latencyMs: 19,
        ports: [80, 1883],
        notes: "Unencrypted MQTT broker running on the main network."
      },
      {
        id: "nas-2",
        name: "Old Media Box",
        ip: "192.168.0.12",
        mac: "00:24:D7:10:88:3F",
        vendor: "D-Link",
        type: "server",
        trusted: true,
        latencyMs: 3,
        ports: [21, 80, 445],
        notes: "Legacy firmware still enables plain-text FTP."
      },
      {
        id: "phn-3",
        name: "Phone (Main)",
        ip: "192.168.0.41",
        mac: "66:A1:2C:55:D9:10",
        vendor: "Samsung",
        type: "phone",
        trusted: true,
        latencyMs: 11,
        ports: [],
        notes: "No inbound ports detected."
      },
      {
        id: "prt-2",
        name: "Office LaserJet",
        ip: "192.168.0.60",
        mac: "00:1E:0B:91:22:45",
        vendor: "HP",
        type: "printer",
        trusted: true,
        latencyMs: 5,
        ports: [80, 631, 9100],
        notes: "Legacy JetDirect port 9100 enabled."
      },
      {
        id: "unk-1",
        name: "Unidentified Device",
        ip: "192.168.0.147",
        mac: "9E:34:11:08:7C:A2",
        vendor: "Randomized MAC",
        type: "unknown",
        trusted: false,
        latencyMs: 31,
        ports: [22],
        notes: "Joined recently. Confirm whether this belongs to a guest."
      }
    ]
  },

  "dorm-wifi": {
    id: "dorm-wifi",
    label: "Dorm / Shared Network",
    description: "Crowded shared subnet where open file shares and dev servers create exposure.",
    network: {
      name: "DormHall_Floor3",
      subnet: "10.24.3.0/24",
      gateway: "10.24.3.1",
      encryption: "WPA2-Enterprise",
      dns: "10.24.0.10",
      scannedAt: "2026-12-22T19:02:00Z"
    },
    devices: [
      {
        id: "rtr-3",
        name: "Floor Switch / AP",
        ip: "10.24.3.1",
        mac: "00:1A:1E:77:01:AA",
        vendor: "Aruba",
        type: "router",
        trusted: true,
        latencyMs: 1,
        ports: [53, 443],
        notes: "Managed campus hardware."
      },
      {
        id: "pc-3",
        name: "Your Laptop",
        ip: "10.24.3.19",
        mac: "88:B1:11:4E:02:F4",
        vendor: "Lenovo",
        type: "laptop",
        trusted: true,
        latencyMs: 3,
        ports: [445, 8080],
        notes: "Local dev server bound to 0.0.0.0 is visible to neighbors."
      },
      {
        id: "pc-4",
        name: "Roommate PC",
        ip: "10.24.3.28",
        mac: "A8:A1:59:33:1C:78",
        vendor: "Acer",
        type: "laptop",
        trusted: true,
        latencyMs: 4,
        ports: [3389],
        notes: "RDP exposed to the entire floor subnet."
      },
      {
        id: "unk-2",
        name: "Unknown Raspberry Pi",
        ip: "10.24.3.105",
        mac: "B8:27:EB:40:91:DD",
        vendor: "Raspberry Pi",
        type: "server",
        trusted: false,
        latencyMs: 7,
        ports: [22, 80, 8080],
        notes: "Unverified mini-server on a shared dorm subnet."
      },
      {
        id: "tv-1",
        name: "Common Room TV",
        ip: "10.24.3.64",
        mac: "54:2A:1B:63:88:11",
        vendor: "LG",
        type: "iot",
        trusted: true,
        latencyMs: 9,
        ports: [80],
        notes: "Smart TV control interface on local LAN."
      },
      {
        id: "unk-3",
        name: "Unverified Handset",
        ip: "10.24.3.211",
        mac: "2E:7F:90:AA:13:5C",
        vendor: "Randomized MAC",
        type: "unknown",
        trusted: false,
        latencyMs: 22,
        ports: [],
        notes: "Normal on shared Wi-Fi, verify before trusting."
      }
    ]
  }
};
