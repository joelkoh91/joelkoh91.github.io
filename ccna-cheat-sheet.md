---
layout: guide
title: "CCNA 200-301 v1.1 Cheat Sheet"
description: "Free, unofficial CCNA 200-301 v1.1 study notes: all six exam domains, subnetting, commands, exam traps and a six-week study plan, checked against the Official Cert Guide."
updated: 2026-12-17
permalink: /ccna-cheat-sheet/
---

> **About this sheet.** Free, unofficial study notes for the Cisco CCNA 200-301 v1.1 exam, compiled by [Joel Koh](https://joelkoh91.github.io/). Facts are checked against Cisco's exam topics, Cisco documentation and the *CCNA 200-301 Official Cert Guide*; full references are at the end. Not affiliated with or endorsed by Cisco. CCNA and Cisco are trademarks of Cisco Systems, Inc.

Licence: [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/). Share and adapt it with credit; not for commercial use.

**On this page:** [Exam facts](#exam-facts) · [1 Network Fundamentals](#domain-1) · [Subnetting](#subnetting) · [2 Network Access](#domain-2) · [3 IP Connectivity](#domain-3) · [4 IP Services](#domain-4) · [5 Security](#domain-5) · [6 Automation](#domain-6) · [Commands](#commands) · [Command mind map](#command-mind-map) · [Exam traps](#exam-traps) · [Study plan](#study-plan) · [Sources](#sources)

## Exam facts and how to use this sheet {#exam-facts}

> **Version notice:** this sheet covers the **v1.1** exam only, which Cisco runs until 2 Feb 2027. It has not been updated for v2.0.

This sheet covers **CCNA 200-301 v1.1**. Cisco runs v1.1 until **2 Feb 2027**; from 3 Feb 2027 v2.0 is the only version, with no overlap ([CertCrush](https://www.certcrush.app/blog/ccna-v2-0-2027-changes-sit-v1-1-first)). If you sit the exam after that date, check v2.0's exam topics against this sheet. Book early: test-centre and online slots fill up before a version retires.

- **Format:** 120 minutes, US$300. Multiple choice, drag-and-drop, and lab simulations.
- **Pass mark and question count:** Cisco publishes neither. Treat any figure you see online as an estimate.
- **No going back:** you cannot return to a previous question. Settle each answer before you click Next.

| Domain | Weight | Objectives | What it covers |
| --- | --- | --- | --- |
| 3.0 IP Connectivity | 25% | 3.1–3.5 | Routing table, longest match, static routes, OSPFv2, FHRP |
| 1.0 Network Fundamentals | 20% | 1.1–1.13 | Devices, cabling, TCP/UDP, IPv4/IPv6, subnetting, wireless, virtualization, switching |
| 2.0 Network Access | 20% | 2.1–2.9 | VLANs, trunks, CDP/LLDP, EtherChannel, RSTP, WLAN architecture |
| 5.0 Security Fundamentals | 15% | 5.1–5.10 | Threats, passwords, ACLs, port security, DHCP snooping, DAI, AAA, VPNs, WPA |
| 4.0 IP Services | 10% | 4.1–4.9 | NAT, NTP, DHCP, DNS, SNMP, Syslog, QoS, SSH, FTP/TFTP |
| 6.0 Automation and Programmability | 10% | 6.1–6.7 | SDN, controllers, REST, JSON, Ansible/Terraform, AI/ML |

**How to use this sheet:** each domain section ends with **Recall checks**. Each question hides its answer: answer it in your head, then click to check. Do this on each pass rather than re-reading, because active recall is what sticks. The command sheet and exam traps near the end are for the final week.

Weights from [Computing for Geeks](https://computingforgeeks.com/ccna-exam-topics/), checked against Cisco's v1.1 exam topics.

## Domain 1 — Network Fundamentals (20%) {#domain-1}

Know the OSI layers, Ethernet and fibre standards, TCP vs UDP with their ports, and IPv4/IPv6 address types. These feed into every other domain.

*Read more (OCG):* Vol 1 Ch 1–7, 22–24, 26; Vol 2 Ch 1, 13–15.

### OSI and TCP/IP models

Mnemonic, top down: **All People Seem To Need Data Processing**.

| # | OSI layer | TCP/IP layer | PDU | Examples |
| --- | --- | --- | --- | --- |
| 7 | Application | Application | Data | HTTP, DNS, SSH, DHCP |
| 6 | Presentation | Application | Data | TLS, JPEG, ASCII |
| 5 | Session | Application | Data | Session setup and teardown |
| 4 | Transport | Transport | Segment (TCP) / Datagram (UDP) | TCP, UDP, port numbers |
| 3 | Network | Internet | Packet | IPv4, IPv6, ICMP, OSPF; routers |
| 2 | Data Link | Link | Frame | Ethernet, 802.11, MAC; switches |
| 1 | Physical | Link | Bits | Cables, connectors, NICs, hubs |

Encapsulation adds headers going down the stack. De-encapsulation strips them going up. Communication between the same layer on two hosts is called same-layer interaction.

### Device roles and topologies (1.1, 1.2)

| Device | Layer | Role |
| --- | --- | --- |
| Router | 3 | Forwards packets between networks by IP; separates broadcast domains |
| L2 switch | 2 | Forwards frames by MAC within a LAN; each port is its own collision domain |
| L3 switch | 2–3 | Switching plus inter-VLAN routing using SVIs |
| Firewall / NGFW | 3–7 | Stateful filtering; NGFW adds app awareness, IPS, URL filtering |
| IPS | 3–7 | Inline; detects and blocks known attack signatures |
| AP | 1–2 | Bridges wireless clients onto the wired LAN |
| WLC | — | Centrally manages lightweight APs. Catalyst Center (formerly DNA Center) is the controller for the wider network |
| Endpoint / server | — | Client devices and providers of services |
| PoE | 1 | Powers APs, phones and cameras over Ethernet (PSE → PD) |

- **2-tier (collapsed core):** access + distribution/core combined. Small to medium campuses.
- **3-tier:** access (end hosts) → distribution (L3 boundary, policy) → core (fast transport, no heavy policy).
- **Spine-leaf (data centre):** every leaf connects to every spine. Leaves never connect to leaves, spines never to spines. Hosts connect to leaves. Any host to any host is always the same number of hops.
- **SOHO:** one device often combines router, switch, firewall, AP and modem.
- **WAN:** leased line, MPLS, Internet VPN, Metro Ethernet. **On-prem vs cloud:** who owns and runs the hardware.

### Cabling and interfaces (1.3, 1.4)

| Standard | Speed | Medium | Max length |
| --- | --- | --- | --- |
| 10BASE-T | 10 Mbps | Copper UTP (Cat3+) | 100 m |
| 100BASE-TX | 100 Mbps | Copper UTP (Cat5) | 100 m |
| 1000BASE-T | 1 Gbps | Copper UTP (Cat5e), all 4 pairs | 100 m |
| 10GBASE-T | 10 Gbps | Copper UTP (Cat6a) | 100 m |
| 1000BASE-SX | 1 Gbps | Multimode fibre | 550 m (OM2); 1 km (OM3) |
| 1000BASE-LX | 1 Gbps | Single-mode fibre (also MMF) | 5 km on SMF (IEEE; the exam answer, per the OCG); 550 m on MMF. Cisco's LX/LH SFPs reach 10 km |
| 10GBASE-SR / LR | 10 Gbps | MMF / SMF | ~400 m / 10 km |

- **Straight-through:** unlike devices (PC–switch, router–switch). **Crossover:** like devices (switch–switch, PC–PC, router–router, PC–router). **Auto MDI-X** fixes the wrong cable automatically on modern gear.
- 10/100 Mbps uses pins 1, 2 (transmit on PC) and 3, 6 (receive on PC). Gigabit uses all four pairs bidirectionally.
- **SMF:** narrow core, laser, long distance, more expensive. **MMF:** wider core, LED/VCSEL, shorter, cheaper. Fibre is immune to EMI. Shared media (hub, half duplex, CSMA/CD, collisions possible) vs point-to-point (switch port to one device, full duplex, no collisions).
- Fibre connectors: LC (small, common on SFPs), SC, ST. Transceivers: SFP (1G), SFP+ (10G).

**Interface errors to recognise in `show interfaces`:**

| Symptom | Likely cause |
| --- | --- |
| Late collisions | Duplex mismatch (one side half duplex) |
| Collisions on a full-duplex link | Should be zero; check duplex settings |
| CRC / input errors | Bad cable, EMI, faulty NIC or port |
| Runts (< 64 bytes) | Collisions or a duplex mismatch |
| Giants (> 1518 bytes) | MTU mismatch or a faulty NIC |
| down/down | Cable unplugged, wrong speed, far end shut |
| administratively down | `shutdown` on this interface |
| up/down | Layer 2 problem: encapsulation, keepalives, err-disabled |

**Ethernet frame:** Preamble 7 B + SFD 1 B (Layer 1, not counted in frame size) → Dest MAC 6 → Src MAC 6 → Type/Length 2 → Payload 46–1500 → FCS 4. Frame size is 64–1518 bytes. EtherType 0x0800 = IPv4, 0x86DD = IPv6, 0x0806 = ARP, 0x8100 = 802.1Q tag.

### TCP vs UDP (1.5)

| Feature | TCP | UDP |
| --- | --- | --- |
| Connection | Connection-oriented (3-way handshake) | Connectionless |
| Reliability | Sequencing, ACKs, retransmission | None |
| Flow control | Sliding window | None |
| Header | 20 bytes minimum | 8 bytes |
| Use cases | Web, email, file transfer, SSH | Voice, video, DNS queries, DHCP, TFTP, SNMP, Syslog |

- **3-way handshake:** SYN → SYN-ACK → ACK. **Close:** FIN → ACK → FIN → ACK (4-way).
- Port ranges: well-known 0–1023, registered 1024–49151, ephemeral 49152–65535.

| Port | Protocol | Transport |
| --- | --- | --- |
| 20, 21 | FTP data, control | TCP |
| 22 | SSH / SCP / SFTP | TCP |
| 23 | Telnet | TCP |
| 25 | SMTP | TCP |
| 53 | DNS | UDP (TCP for zone transfers and large replies) |
| 67, 68 | DHCP server, client | UDP |
| 69 | TFTP | UDP |
| 80 | HTTP | TCP |
| 110 | POP3 | TCP |
| 123 | NTP | UDP |
| 143 | IMAP | TCP |
| 161, 162 | SNMP agent, traps | UDP |
| 443 | HTTPS | TCP |
| 514 | Syslog | UDP |
| 1812, 1813 | RADIUS auth, accounting | UDP |
| 49 | TACACS+ | TCP |
| 3389 | RDP | TCP |

### IPv4 addressing (1.6, 1.7)

| Class | First octet | Default mask | Purpose |
| --- | --- | --- | --- |
| A | 1–126 | /8 | Unicast (127 = loopback) |
| B | 128–191 | /16 | Unicast |
| C | 192–223 | /24 | Unicast |
| D | 224–239 | — | Multicast |
| E | 240–255 | — | Reserved / experimental |

- **Private (RFC 1918):** 10.0.0.0/8, 172.16.0.0/12 (172.16–172.31), 192.168.0.0/16. Need NAT to reach the Internet.
- **Special:** 127.0.0.0/8 loopback; 169.254.0.0/16 APIPA (DHCP failed); 0.0.0.0 unspecified / default route; 255.255.255.255 limited broadcast.
- Network address = all host bits 0. Broadcast = all host bits 1. Usable hosts = 2^h − 2. /31 is allowed on point-to-point links (2 usable, no network/broadcast). /32 is a single host route.

### IPv6 addressing (1.8, 1.9)

128 bits, written as 8 groups of 4 hex digits (hextets). Two shortening rules: drop leading zeros in each hextet, and replace **one** longest run of all-zero hextets with `::` (only once per address).

| Type | Prefix | Notes |
| --- | --- | --- |
| Global unicast (GUA) | 2000::/3 | Publicly routable. Typical layout: /48 global routing prefix, /16 subnet ID, /64 interface ID |
| Unique local (ULA) | FC00::/7 (in practice FD00::/8) | Private, like RFC 1918. Not routed on the Internet |
| Link-local (LLA) | FE80::/10 | Auto-created on every IPv6 interface. Used as next hop and by routing protocols. Never routed |
| Multicast | FF00::/8 | Replaces broadcast (IPv6 has no broadcast) |
| Loopback | ::1/128 | Like 127.0.0.1 |
| Unspecified | ::/128 | Source before an address is known; ::/0 = default route |
| Anycast | Any unicast address | Same address on several devices; nearest one answers. `ipv6 address X anycast` |

**Multicast groups to memorise:** FF02::1 all nodes, FF02::2 all routers, FF02::5 all OSPF routers, FF02::6 OSPF DRs/BDRs, FF02::9 RIP, FF02::A EIGRP, FF02::1:2 DHCPv6 relay agents, FF02::1:FFxx:xxxx solicited-node (last 24 bits of the unicast address). Scopes: FF01 interface-local, FF02 link-local, FF05 site-local, FF08 organisation-local, FF0E global.

**Modified EUI-64** (interface ID from a 48-bit MAC):

1. Split the MAC in half and insert FFFE in the middle.
2. Flip the 7th bit of the first byte (the U/L bit). Example: 00 → 02, 02 → 00, 0C → 0E.
3. Example: MAC 0012.3456.789A → 0212:34FF:FE56:789A.

- **Address assignment:** static, EUI-64 (`ipv6 address 2001:db8::/64 eui-64`), SLAAC (`ipv6 address autoconfig`), DHCPv6 (stateful) or stateless DHCPv6.
- **NDP (ICMPv6, replaces ARP):** RS 133, RA 134, NS 135, NA 136. **DAD** sends an NS to its own address to check for duplicates.
- `ipv6 unicast-routing` is required for a router to route IPv6.

### Verify IP settings on clients (1.10)

| OS | Command |
| --- | --- |
| Windows | `ipconfig /all` (also `ipconfig /release`, `/renew`, `/flushdns`) |
| macOS | `ifconfig`, `networksetup -getinfo Wi-Fi`, `netstat -rn` |
| Linux | `ip address`, `ip route`, `ifconfig` (legacy) |

Check four things: IP address, mask/prefix, default gateway, DNS server.

### Wireless principles (1.11)

| Standard | Name | Band | Max data rate |
| --- | --- | --- | --- |
| 802.11 | — | 2.4 GHz | 2 Mbps |
| 802.11b | — | 2.4 GHz | 11 Mbps |
| 802.11a | — | 5 GHz | 54 Mbps |
| 802.11g | — | 2.4 GHz | 54 Mbps |
| 802.11n | Wi-Fi 4 | 2.4 / 5 GHz | 600 Mbps |
| 802.11ac | Wi-Fi 5 | 5 GHz | 6.93 Gbps |
| 802.11ax | Wi-Fi 6 / 6E | 2.4 / 5 / 6 GHz | 9.6 Gbps |

- **Non-overlapping 2.4 GHz channels:** 1, 6, 11. Reuse them in a honeycomb so neighbouring cells never share a channel. 5 GHz has many non-overlapping channels.
- Wireless is **half duplex** and uses **CSMA/CA** (wired half duplex used CSMA/CD).
- **BSS:** one AP and its clients, identified by the **BSSID** (AP radio MAC). **SSID:** the human-readable network name. **ESS:** several APs with the same SSID so clients can roam. **IBSS:** ad hoc, no AP. **MBSS:** mesh. **Distribution system:** the wired network the AP connects to.
- AP roles: repeater, workgroup bridge, outdoor bridge (point-to-point or point-to-multipoint).
- Frame types: management (beacon, probe, auth, association), control (RTS, CTS, ACK), data.
- RF terms: absorption, reflection, refraction, diffraction, scattering. Frequency = cycles per second (Hz). Amplitude = signal strength.

### Virtualization and cloud (1.12)

- **Type 1 (bare-metal) hypervisor:** runs on hardware, e.g. VMware ESXi. **Type 2 (hosted):** runs on an OS, e.g. VirtualBox.
- **VMs** each run a full guest OS. **Containers** share the host OS kernel, so they are lighter and start faster (Docker; orchestrated by Kubernetes).
- **VRF:** splits one router into several virtual routers with separate routing tables. Overlapping IPs are allowed across VRFs.
- **Cloud service models:** SaaS (use the app), PaaS (deploy your code), IaaS (rent servers and networks).
- **Deployment models:** public, private, community, hybrid.
- **NIST's five cloud traits:** on-demand self-service, broad network access, resource pooling, rapid elasticity, measured service.

### Switching concepts (1.13)

1. **Learn:** the switch records the **source** MAC and its ingress port in the MAC address table (dynamic entries age out after 300 seconds by default).
2. **Forward/filter:** a known destination MAC goes out only its port. A frame never goes back out the port it came in on.
3. **Flood:** unknown unicast, broadcast (FFFF.FFFF.FFFF) and multicast go out all ports in the VLAN except the ingress port.

- **ARP:** broadcast request ("who has 10.1.1.1?"), unicast reply. Check with `arp -a` (PC) or `show arp` (router).
- Each switch port is a separate collision domain. Each VLAN, or each router interface, is a separate broadcast domain.

### Recall checks

<div class="recall">
<details><summary>Which multicast address do all OSPF routers listen on?</summary><p>FF02::5 (IPv4: 224.0.0.5)</p></details>
<details><summary>Late collisions in <code>show interfaces</code> usually mean what?</summary><p>Duplex mismatch</p></details>
<details><summary>Convert MAC 1C1C.1C1C.1C1C to an EUI-64 interface ID.</summary><p>1E1C:1CFF:FE1C:1C1C</p></details>
<details><summary>What are the non-overlapping 2.4 GHz channels?</summary><p>1, 6, 11</p></details>
<details><summary>Which transport does TFTP use, and on which port?</summary><p>UDP 69</p></details>
<details><summary>What is the minimum Ethernet frame size?</summary><p>64 bytes</p></details>
<details><summary>Compress 2001:0DB8:0000:0000:0000:0FF0:0000:0001.</summary><p>2001:DB8::FF0:0:1</p></details>
</div>

## Subnetting quick reference {#subnetting}

Aim to subnet any address in under 30 seconds, in your head. Subnetting shows up in addressing, routing, ACL wildcard and OSPF questions, so speed here buys time everywhere else.

*Read more (OCG):* Vol 1 Ch 11–14 (IPv4), Ch 23 (IPv6).

### The one table to write down in the exam's first minute

| Mask octet | Bits on | Prefix (2nd octet) | Prefix (3rd octet) | Prefix (4th octet) | Block size | Hosts (4th-octet prefix) |
| --- | --- | --- | --- | --- | --- | --- |
| 128 | 1 | /9 | /17 | /25 | 128 | 126 |
| 192 | 2 | /10 | /18 | /26 | 64 | 62 |
| 224 | 3 | /11 | /19 | /27 | 32 | 30 |
| 240 | 4 | /12 | /20 | /28 | 16 | 14 |
| 248 | 5 | /13 | /21 | /29 | 8 | 6 |
| 252 | 6 | /14 | /22 | /30 | 4 | 2 |
| 254 | 7 | /15 | /23 | /31 | 2 | 2 (point-to-point only) |
| 255 | 8 | /16 | /24 | /32 | 1 | 1 (host route) |

**Powers of 2:** 2, 4, 8, 16, 32, 64, 128, 256, 512, 1024, 2048, 4096. Hosts = 2^(host bits) − 2. Subnets = 2^(borrowed bits).

### Five-step method

1. Find the **interesting octet**: the one where the mask is neither 255 nor 0.
2. **Block size** = 256 − mask value in that octet.
3. **Network ID** = the largest multiple of the block size that is ≤ the address's value in that octet. Octets after it become 0.
4. **Broadcast** = next network ID − 1. Octets after it become 255.
5. **Usable range** = network + 1 to broadcast − 1.

**Example A — 192.168.10.100/27:** mask .224, block 32. Multiples: 0, 32, 64, **96**, 128. Network 192.168.10.96, broadcast .127, hosts .97–.126 (30 usable).

**Example B — 172.16.77.130/21:** interesting octet is the 3rd (mask 248), block 8. Multiples: … 64, **72**, 80. Network 172.16.72.0, broadcast 172.16.79.255, hosts 172.16.72.1–172.16.79.254 (2^11 − 2 = 2046 usable).

**Example C — 10.200.13.5/12:** interesting octet is the 2nd (mask 240), block 16. Multiples: … 192, 208. Network 10.192.0.0, broadcast 10.207.255.255.

### VLSM: allocate largest first

Split 192.168.1.0/24 for LANs of 100, 50 and 20 hosts plus one point-to-point link:

| Need | Prefix | Subnet | Usable range | Broadcast |
| --- | --- | --- | --- | --- |
| 100 hosts | /25 | 192.168.1.0 | .1–.126 | .127 |
| 50 hosts | /26 | 192.168.1.128 | .129–.190 | .191 |
| 20 hosts | /27 | 192.168.1.192 | .193–.222 | .223 |
| 2 hosts (WAN) | /30 | 192.168.1.224 | .225–.226 | .227 |

Pick the smallest prefix whose usable hosts ≥ the need. Remember the −2: 62 hosts fit a /26, but 63 need a /25.

### Wildcard masks and summarisation

- **Wildcard = 255.255.255.255 − subnet mask.** /24 → 0.0.0.255; /26 → 0.0.0.63; /30 → 0.0.0.3. A 0 bit means "must match", a 1 bit means "don't care".
- `0.0.0.0` wildcard = one exact host (`host` keyword). `255.255.255.255` = any address (`any`).
- **Summary route:** write the networks in binary, count the matching leading bits. 10.1.0.0/24 to 10.1.3.0/24 → 10.1.0.0/22.

### IPv6 subnetting

IPv6 LANs are almost always /64. Subnetting means counting in the subnet-ID hextet. From 2001:db8:a:0::/48 you get /64s 2001:db8:a:0::/64, 2001:db8:a:1::/64 and so on up to 2001:db8:a:ffff::/64 (65,536 subnets).

### Recall checks

<div class="recall">
<details><summary>10.10.10.10/29: network and broadcast?</summary><p>10.10.10.8, 10.10.10.15</p></details>
<details><summary>Smallest prefix for 500 hosts?</summary><p>/23 (510 usable)</p></details>
<details><summary>Wildcard for 255.255.240.0?</summary><p>0.0.15.255</p></details>
<details><summary>Is 172.20.47.255/20 a usable host address?</summary><p>No. The /20 runs 172.20.32.0–172.20.47.255, so .47.255 is the broadcast.</p></details>
<details><summary>Summarise 192.168.4.0/24 to 192.168.7.0/24.</summary><p>192.168.4.0/22</p></details>
</div>

## Domain 2 — Network Access (20%) {#domain-2}

This domain is configuration-heavy: expect VLAN, trunk, EtherChannel and STP labs, plus WLC GUI screenshots. Practise every command block below in Packet Tracer.

*Read more (OCG):* Vol 1 Ch 8–10, 27, 29; Vol 2 Ch 9 (CDP/LLDP).

### VLANs and inter-VLAN routing (2.1)

- VLAN ranges: 1 default (can't delete); 2–1001 normal; 1002–1005 reserved (legacy Token Ring/FDDI); 1006–4094 extended. 0 and 4095 are reserved.
- Each VLAN is its own broadcast domain and its own subnet. Hosts in different VLANs need a router or L3 switch to talk.

```
vlan 10
 name SALES
interface g0/1
 switchport mode access
 switchport access vlan 10
 switchport voice vlan 20      ! IP phone traffic tagged in VLAN 20
```

| Method | How it works | Key commands |
| --- | --- | --- |
| Router on a stick (ROAS) | One router port, trunk to the switch, one subinterface per VLAN | `interface g0/0.10` → `encapsulation dot1q 10` → `ip address …`; native VLAN: `encapsulation dot1q 1 native` |
| L3 switch with SVIs | Virtual VLAN interface is the default gateway | `ip routing` → `interface vlan 10` → `ip address …` → `no shutdown` |
| Routed port on L3 switch | Physical port acts like a router port | `interface g1/0/1` → `no switchport` → `ip address …` |

An SVI comes up only if the VLAN exists and at least one access or trunk port in that VLAN is up/up and forwarding (STP).

### Trunking (2.2)

- **802.1Q tag:** 4 bytes inserted after the source MAC. TPID 0x8100 (16 bits), PCP (3 bits, CoS for QoS), DEI (1 bit), VID (12 bits → 4094 usable VLANs). ISL is Cisco-legacy and not supported on modern switches.
- **Native VLAN** traffic is sent **untagged** (default VLAN 1). A native VLAN mismatch causes traffic leaks; CDP logs the mismatch. Best practice: change the native VLAN to an unused VLAN.

```
interface g0/1
 switchport trunk encapsulation dot1q   ! only on switches that also support ISL
 switchport mode trunk
 switchport trunk allowed vlan 10,20,30
 switchport trunk allowed vlan add 40   ! forget "add" and you replace the list
 switchport trunk native vlan 999
 switchport nonegotiate                 ! disables DTP
```

**DTP (Cisco proprietary) — result of each combination:**

| Mode | Access | Trunk | Dynamic desirable | Dynamic auto |
| --- | --- | --- | --- | --- |
| Access | Access | Mismatch | Access | Access |
| Trunk | Mismatch | Trunk | Trunk | Trunk |
| Dynamic desirable | Access | Trunk | Trunk | Trunk |
| Dynamic auto | Access | Trunk | Trunk | **Access** |

**VTP (Cisco, v1/v2/v3):** server (create/edit VLANs), client (sync only), transparent (local VLANs; forwards ads in v2). Synchronises VLANs by **configuration revision number**, so a switch with a higher number can wipe the domain's VLANs. Most networks use transparent mode or turn it off.

### CDP and LLDP (2.3)

|  | CDP | LLDP |
| --- | --- | --- |
| Standard | Cisco proprietary | IEEE 802.1AB |
| Default on Cisco | Enabled | Disabled |
| Timers (send / hold) | 60 s / 180 s | 30 s / 120 s (reinit delay 2 s) |
| Enable globally | `cdp run` | `lldp run` |
| Per interface | `cdp enable` | `lldp transmit`, `lldp receive` |
| Verify | `show cdp neighbors [detail]` | `show lldp neighbors [detail]` |

`detail` shows the neighbour's IP address, platform and IOS version. Both are Layer 2 only: neighbours must be directly connected.

### EtherChannel (2.4)

Bundles 2–8 physical links into one logical link so STP doesn't block them, adding bandwidth and redundancy.

| Protocol | Modes | Forms a channel when… |
| --- | --- | --- |
| LACP (IEEE 802.3ad, now 802.1AX) | `active`, `passive` | active + active, or active + passive |
| PAgP (Cisco) | `desirable`, `auto` | desirable + desirable, or desirable + auto |
| Static | `on` | on + on only |

Passive + passive and auto + auto **never** form. LACP supports up to 16 links (8 active, 8 standby).

```
interface range g0/1 - 2
 channel-group 1 mode active
interface port-channel 1
 switchport mode trunk
! Layer 3 EtherChannel: add "no switchport" on members and port-channel, IP on port-channel
port-channel load-balance src-dst-ip
```

Member ports must match **speed, duplex, access/trunk mode, access VLAN, allowed VLANs and native VLAN**. Verify with `show etherchannel summary`: look for **SU** (Layer 2, in use) or **RU** (Layer 3) and **P** (bundled) on each port.

### Spanning Tree: STP, RSTP, Rapid PVST+ (2.5)

**Bridge ID** = priority (default 32768) + extended system ID (VLAN number) + MAC. Priority changes in steps of **4096**. Lowest BID wins. On VLAN 1 the default shows as 32769.

**Election order:**

1. **Root bridge:** lowest bridge ID. All its ports are designated.
2. **Root port (one per non-root switch):** lowest total cost to root → lowest neighbour BID → lowest neighbour port ID.
3. **Designated port (one per segment):** on the switch with the lowest cost to root → lowest BID.
4. Everything else: **blocking** (STP) or **alternate/backup** (RSTP).

| Speed | STP cost (short method, as tested) |
| --- | --- |
| 10 Mbps | 100 |
| 100 Mbps | 19 |
| 1 Gbps | 4 |
| 10 Gbps | 2 |

**Long method** (IEEE 2004+, enabled with `spanning-tree pathcost method long`): 10 Mbps = 2,000,000; 100 Mbps = 200,000; 1 Gbps = 20,000; 10 Gbps = 2,000; 100 Gbps = 200. Cost follows the speed the link is actually running at, not its maximum.

| Classic STP (802.1D) | RSTP (802.1w) | Learns MACs? | Forwards? |
| --- | --- | --- | --- |
| Disabled | Discarding | No | No |
| Blocking | Discarding | No | No |
| Listening (15 s) | Discarding | No | No |
| Learning (15 s) | Learning | Yes | No |
| Forwarding | Forwarding | Yes | Yes |

- **Timers:** hello 2 s, forward delay 15 s, max age 20 s (10 × hello). Classic convergence: up to 50 s.
- **RSTP roles:** root, designated, **alternate** (backup path to root, replaces a root port), **backup** (backup to the same segment, rare). **Link types:** point-to-point (full duplex), shared (half duplex), edge (PortFast).
- Root primary sets priority 24576 (or 4096 below the current root); root secondary sets 28672. Cisco default is **PVST+**. Set `spanning-tree mode rapid-pvst` for Rapid PVST+ (one RSTP instance per VLAN).

```
spanning-tree vlan 10 root primary        ! sets priority to 24576 or lower
spanning-tree vlan 10 priority 4096
interface g0/5
 spanning-tree portfast                   ! access/host ports only
 spanning-tree bpduguard enable           ! err-disables port if a BPDU arrives
spanning-tree portfast bpduguard default  ! global: on all PortFast ports
```

| Feature | What it does |
| --- | --- |
| PortFast | Skips listening/learning on host ports |
| BPDU Guard | Err-disables the port if any BPDU arrives |
| BPDU Filter | Stops sending and processing BPDUs (risky) |
| Root Guard | Puts the port in root-inconsistent state if a superior BPDU arrives |
| Loop Guard | Puts the port in loop-inconsistent state if BPDUs stop arriving on a non-designated port |

Recover err-disabled ports with `shutdown` then `no shutdown`, or `errdisable recovery cause bpduguard`.

### Wireless architectures and AP modes (2.6)

| Architecture | How it works |
| --- | --- |
| Autonomous | Each AP configured and managed on its own. Small sites |
| Lightweight + WLC (split-MAC) | AP handles real-time tasks (beacons, encryption, ACKs). WLC handles management, security, RF and roaming. Tunnelled over **CAPWAP**: UDP **5246** control (DTLS encrypted), UDP **5247** data (encryption optional) |
| Cloud-based | APs managed from the cloud, e.g. Meraki. Data traffic stays local |

**WLC deployments:** unified (hardware appliance, ~6000 APs), cloud (VM, ~3000), embedded (in a switch, ~200), Mobility Express (on an AP, ~100). These AP counts are the Official Cert Guide's; current hardware varies.

| AP mode | Purpose |
| --- | --- |
| Local | Default. Serves clients; all traffic tunnelled to the WLC |
| FlexConnect | Switches traffic locally if the CAPWAP tunnel to the WLC drops |
| Monitor | No clients. Scans for rogues and intrusions |
| Sniffer | Captures 802.11 traffic and sends it to an analyser (e.g. Wireshark) |
| Rogue detector | Listens on the wired side for rogue device MACs |
| SE-Connect | Spectrum analysis of all channels |
| Bridge / Mesh | AP-to-AP backhaul links |
| Flex+Bridge | FlexConnect on a mesh AP |

### WLAN components and connections (2.7)

- **WLC ports (physical):** service port (out-of-band management, access port, one VLAN), distribution system port (data and in-band management, usually a trunk, can be bundled), console, redundancy port (HA pair).
- **WLC interfaces (logical):** management (CAPWAP and in-band management), redundancy management, **virtual** (DHCP relay and web auth; not routable), service port, **dynamic** (maps a WLAN/SSID to a VLAN, like an SVI).
- **LAG** on a WLC = static EtherChannel: switch side must be `channel-group X mode on` (no LACP or PAgP).
- Switch port to a lightweight AP in local mode: **access** port (all traffic tunnelled). To FlexConnect or autonomous APs: **trunk** (local VLAN switching).

### Device management access (2.8)

Console (out of band), Telnet (TCP 23, plaintext, avoid), SSH (TCP 22), HTTP/HTTPS (GUI), TACACS+/RADIUS (centralised authentication), cloud-managed dashboards.

### WLAN configuration in the WLC GUI (2.9, 5.10)

1. **RADIUS server (Enterprise security only):** Security > AAA > RADIUS > Authentication > New. Skip for WPA2-PSK.
2. **Dynamic interface:** Controller > Interfaces > New. Give it a name and the wired VLAN it maps to, then its IP, gateway and DHCP server.
3. **New WLAN:** WLANs > Create New > Go. Enter the profile name, SSID and WLAN ID.
4. **General tab:** enable the WLAN; bind it to the dynamic interface from step 2.
5. **Security > Layer 2:** WPA2 policy, AES (CCMP) encryption, auth key management **PSK**, enter the passphrase (or 802.1X for Enterprise).
6. **QoS tab:** Platinum (voice), Gold (video), Silver (best effort, default), Bronze (background).
7. **Advanced tab:** session timeout, FlexConnect local switching, etc. Click **Apply**.

### Recall checks

<div class="recall">
<details><summary>Dynamic auto on both ends forms what?</summary><p>Access link, no trunk</p></details>
<details><summary>LACP modes that form a channel?</summary><p>active + active, active + passive</p></details>
<details><summary>Two switches with priority 32768: which becomes root?</summary><p>The one with the lower MAC address</p></details>
<details><summary>Port cost of a 1 Gbps link?</summary><p>4</p></details>
<details><summary>What happens when a PortFast + BPDU Guard port receives a BPDU?</summary><p>It goes err-disabled</p></details>
<details><summary>CAPWAP control and data ports?</summary><p>UDP 5246, UDP 5247</p></details>
<details><summary>Which AP mode keeps switching locally if the WLC is lost?</summary><p>FlexConnect</p></details>
<details><summary><code>switchport trunk allowed vlan 40</code> on a trunk carrying 10, 20, 30 does what?</summary><p>Replaces the list: only VLAN 40 remains</p></details>
</div>

## Domain 3 — IP Connectivity (25%) {#domain-3}

The biggest domain. Read a routing table on sight, predict which route wins, configure static routes and single-area OSPFv2, and explain FHRP.

*Read more (OCG):* Vol 1 Ch 15–21, 25; Vol 2 Ch 12 (FHRP).

### Reading the routing table (3.1)

```
O    10.1.1.0/24 [110/2] via 192.168.12.2, 00:05:12, GigabitEthernet0/0
|    |            |   |      |              |         \-- exit interface
|    |            |   |      |              \-- age of route
|    |            |   |      \-- next hop
|    |            |   \-- metric
|    |            \-- administrative distance
|    \-- destination prefix / mask
\-- route source code
```

| Code | Meaning |
| --- | --- |
| C | Connected network |
| L | Local: the interface's own IP, as a /32 (IPv6: /128) |
| S | Static |
| S\* | Static default route (candidate default) |
| O | OSPF intra-area |
| O IA | OSPF inter-area |
| O E1 / E2 | OSPF external type 1 / type 2 |
| D / D EX | EIGRP internal / external |
| R | RIP |
| B | BGP |

"Gateway of last resort is not set" means no default route: packets matching nothing are dropped.

### Forwarding decisions (3.2): how the router picks a route

1. **Longest prefix match** always wins first. For a packet to 10.1.1.5, a /32 beats a /24, which beats a /8, which beats 0.0.0.0/0.
2. Same prefix from **different sources** → lowest **administrative distance** goes into the table.
3. Same prefix and same source → lowest **metric**. Equal metrics → ECMP load balancing (OSPF default: 4 paths).

| Route source | AD |
| --- | --- |
| Connected | 0 |
| Static | 1 |
| eBGP | 20 |
| EIGRP (internal) | 90 |
| IGRP | 100 |
| OSPF | 110 |
| IS-IS | 115 |
| RIP | 120 |
| EIGRP (external) | 170 |
| iBGP | 200 |
| Unusable | 255 |

Mnemonic for the IGP order: **E**IGRP 90 < **O**SPF 110 < **I**S-IS 115 < **R**IP 120 ("Every Ostrich Is Royal").

### Static routing (3.3)

| Type | IPv4 | IPv6 |
| --- | --- | --- |
| Default | `ip route 0.0.0.0 0.0.0.0 203.0.113.1` | `ipv6 route ::/0 2001:db8::1` |
| Network | `ip route 10.2.0.0 255.255.0.0 10.0.12.2` | `ipv6 route 2001:db8:2::/64 2001:db8:12::2` |
| Host | `ip route 10.2.2.2 255.255.255.255 10.0.12.2` | `ipv6 route 2001:db8:2::2/128 …` |
| Floating (backup) | `ip route 0.0.0.0 0.0.0.0 10.0.13.3 115` | `ipv6 route ::/0 2001:db8:13::3 115` |

- **Next-hop forms:** next-hop IP only (recursive lookup); exit interface only (fine on serial, avoid on Ethernet because it relies on proxy ARP); fully specified (interface + next hop).
- **IPv6 link-local next hop** must name the exit interface: `ipv6 route ::/0 g0/0 fe80::1`.
- **Floating static:** give the backup an AD **higher** than the primary (e.g. 115 to back up OSPF at 110). It only appears in the table when the primary disappears.

### Single-area OSPFv2 (3.4)

- Link-state IGP. Each router floods **LSAs**, builds an identical **LSDB** for the area, then runs **Dijkstra's SPF** to find best paths.
- Single-area designs use **area 0** (the backbone). Uses IP protocol 89. Multicast: 224.0.0.5 (all OSPF routers), 224.0.0.6 (DR/BDR).
- **LSA types to know:** Type 1 Router (every router), Type 2 Network (generated by the DR), Type 5 External (from an ASBR, e.g. `default-information originate`).

**Router ID selection (in order):** 1. `router-id` command → 2. highest loopback IP → 3. highest IP on an up interface. Changing it needs `clear ip ospf process`.

**Neighbour states:** Down → Init → **2-Way** → ExStart → Exchange → Loading → **Full**.

- 2-Way: each router has seen its own RID in the other's hello. DR/BDR are elected here.
- ExStart/Exchange: master/slave chosen (higher RID = master), DBD packets swapped. **Stuck here = MTU mismatch.**
- Loading: LSR/LSU/LSAck exchanged. Full: LSDBs synchronised.
- DROthers stay at **2-Way** with each other on a broadcast segment. That is normal.

**Neighbour requirements (must match):** area ID, subnet and mask, hello and dead timers, authentication, area type (stub flag). Also needed: interfaces up/up, no ACL filtering OSPF, OSPF process not shut down. **Must differ:** router ID. Also: interfaces must not be passive. MTU and OSPF network type must match too, but those two faults still list the neighbour (an MTU mismatch sticks at ExStart/Exchange); every other fault makes it vanish from show ip ospf neighbor (OCG Vol 1, Table 21-3).

| Network type | DR/BDR? | Hello / Dead | Default on |
| --- | --- | --- | --- |
| Broadcast | Yes | 10 s / 40 s | Ethernet |
| Point-to-point | No | 10 s / 40 s | Serial (HDLC/PPP) |
| Non-broadcast (NBMA) | Yes | 30 s / 120 s | Frame Relay (legacy) |

**DR/BDR election:** highest OSPF interface **priority** (default 1; 0 = never DR/BDR), then highest **RID**. Election is **non-preemptive**: a better router joining later does not take over until the DR fails or the process is reset.

**Cost** = reference bandwidth ÷ interface bandwidth. Default reference is **100 Mbps**, so FastEthernet, GigE and 10 GigE all cost 1. Fix with `auto-cost reference-bandwidth 100000` (in Mbps) on **every** router. Path cost = sum of outgoing interface costs to the destination.

```
router ospf 1                              ! process ID is local only
 router-id 1.1.1.1
 network 10.0.12.0 0.0.0.3 area 0          ! wildcard mask
 passive-interface g0/2                    ! advertise the LAN, send no hellos
 default-information originate             ! advertise this router's default route
 auto-cost reference-bandwidth 100000
interface g0/0
 ip ospf 1 area 0                          ! interface method (alternative to network)
 ip ospf cost 10
 ip ospf priority 255
 ip ospf network point-to-point
 ip ospf hello-interval 5
```

### First Hop Redundancy Protocols (3.5)

Hosts have one default gateway. FHRP lets two or more routers share a **virtual IP and virtual MAC**, so the gateway survives a router failure.

|  | HSRP | VRRP | GLBP |
| --- | --- | --- | --- |
| Standard | Cisco | IEEE / open (RFC 5798) | Cisco |
| Roles | Active / Standby | Master / Backup | AVG / AVF (up to 4) |
| Multicast | v1 224.0.0.2, v2 224.0.0.102 | 224.0.0.18 | 224.0.0.102 |
| Virtual MAC | v1 0000.0c07.acXX, v2 0000.0c9f.fXXX | 0000.5e00.01XX | 0007.b400.XXYY |
| Preemption default | **Off** | **On** | AVG off; AVF on |
| Load balancing | Per VLAN/group only | Per VLAN/group only | **Yes, per host** within one group |

- HSRP election: highest priority (default 100), then highest interface IP. Use `standby 1 preempt` so a recovered primary takes back over.
- HSRP v2 supports IPv6 and group numbers up to 4095.

```
interface g0/0
 standby version 2
 standby 1 ip 10.1.1.254         ! the virtual IP hosts use as gateway
 standby 1 priority 110
 standby 1 preempt
```

### Recall checks

<div class="recall">
<details><summary>Routes 10.0.0.0/8 via OSPF and 10.1.0.0/16 via static. Which serves 10.1.5.5?</summary><p>The /16 static: longest prefix match</p></details>
<details><summary>Same /24 learned by OSPF and EIGRP. Which is installed?</summary><p>EIGRP (AD 90 vs 110)</p></details>
<details><summary>AD for a floating static backing up OSPF?</summary><p>Anything above 110, e.g. 115</p></details>
<details><summary>OSPF neighbours stuck in ExStart. Likely cause?</summary><p>MTU mismatch</p></details>
<details><summary>Two DROthers on the same LAN: what state between them?</summary><p>2-Way</p></details>
<details><summary>OSPF cost of a 1 Gbps link with default reference bandwidth?</summary><p>1</p></details>
<details><summary>Which FHRP is open standard and preempts by default?</summary><p>VRRP</p></details>
<details><summary>What does <code>L</code> mean in the routing table?</summary><p>Local /32 route for the router's own interface IP</p></details>
</div>

## Domain 4 — IP Services (10%) {#domain-4}

Only 10%, but it is fact-dense and easy marks: NAT terms and config, Syslog levels, SNMP versions, DHCP steps, QoS markings and SSH setup come up repeatedly.

*Read more (OCG):* Vol 2 Ch 7, 9–12.

### NAT (4.1)

| Term | Meaning |
| --- | --- |
| Inside local | Inside host's private IP (e.g. 192.168.1.10) |
| Inside global | Inside host's address as seen on the Internet (the public IP) |
| Outside global | Remote host's real public IP |
| Outside local | Remote host's IP as seen from inside (usually = outside global) |

**Rule of thumb:** inside/outside = whose address; local/global = where you see it from. The v1.1 blueprint names static NAT and pools; PAT (overload) isn't named but is still worth knowing.

```
interface g0/0
 ip nat inside
interface g0/1
 ip nat outside

! Static NAT (one-to-one, permanent; for servers)
ip nat inside source static 192.168.1.10 203.0.113.10

! Dynamic NAT (pool, one-to-one while in use)
access-list 1 permit 192.168.1.0 0.0.0.255
ip nat pool POOL1 203.0.113.20 203.0.113.30 netmask 255.255.255.0
ip nat inside source list 1 pool POOL1

! PAT / NAT overload (many-to-one, unique by port)
ip nat inside source list 1 interface g0/1 overload
```

Verify: `show ip nat translations`, `show ip nat statistics`. Clear dynamic entries: `clear ip nat translation *`.

### NTP (4.2)

- UDP **123**. **Stratum** = distance from the reference clock: stratum 0 is an atomic or GPS clock; 1 is a server directly attached to it; max 15; **16 = unsynchronised**.
- Modes: server, client, symmetric active (peer), broadcast client.
- Why it matters: accurate timestamps for Syslog, certificate validity, and correlating events across devices.

```
ntp server 10.0.0.1 prefer
ntp master 5                    ! make this router an NTP server at stratum 5
ntp peer 10.0.0.2
ntp authenticate
ntp authentication-key 1 md5 SECRET
ntp trusted-key 1
clock timezone SGT 8
```

Verify: `show ntp status`, `show ntp associations` (`*` = synced peer), `show clock detail`.

### DHCP and DNS (4.3, 4.6)

**DHCP DORA:** Discover (client broadcast) → Offer → Request (client broadcast) → Ack. Release (client → server) gives the address back. Server UDP 67, client UDP 68.

```
ip dhcp excluded-address 192.168.1.1 192.168.1.10
ip dhcp pool LAN
 network 192.168.1.0 255.255.255.0
 default-router 192.168.1.1
 dns-server 8.8.8.8
 domain-name example.com
 lease 0 5 30                    ! days hours minutes

! DHCP relay: on the interface that faces the CLIENTS
interface g0/1
 ip helper-address 10.0.0.100

! Router as DHCP client
interface g0/0
 ip address dhcp
```

Verify: `show ip dhcp binding`, `show ip dhcp pool`.

**DNS** resolves names to IPs (UDP 53; TCP 53 for zone transfers and responses > 512 bytes).

| Record | Purpose |
| --- | --- |
| A | Name → IPv4 |
| AAAA | Name → IPv6 |
| CNAME | Alias → canonical name |
| MX | Mail server for a domain |
| PTR | IP → name (reverse lookup) |
| NS | Authoritative name server |

Router commands: `ip name-server 8.8.8.8`, `ip domain lookup` (on by default), `ip dns server` (act as a DNS server), `ip host R2 10.0.0.2` (static entry). Windows: `nslookup`, `ipconfig /displaydns`.

### SNMP (4.4)

- **Manager** (NMS) polls **agents** on devices. Variables live in the **MIB**, each with an **OID**.
- Ports: agent UDP **161**, manager receives traps/informs on UDP **162**.
- Messages: **Get**, GetNext, GetBulk (v2c+) → read. **Set** → change a value. **Trap** → unacknowledged alert. **Inform** (v2c+) → acknowledged alert. **Response**.

| Version | Security |
| --- | --- |
| v1 | Community strings in plaintext |
| v2c | Community strings; adds GetBulk and Inform |
| v3 | Users. Levels: noAuthNoPriv, authNoPriv (auth only), **authPriv** (auth + encryption) |

`snmp-server community RO_STRING ro` / `snmp-server community RW_STRING rw`.

### Syslog (4.5)

Mnemonic for levels 0→7: **Every Awesome Cisco Engineer Will Need Ice cream Daily**.

| Level | Name | Example |
| --- | --- | --- |
| 0 | Emergency | System unusable |
| 1 | Alert | Action needed immediately |
| 2 | Critical | Critical condition |
| 3 | Error | Error condition |
| 4 | Warning | Warning condition |
| 5 | Notification | Normal but significant (interface up/down) |
| 6 | Informational | Informational messages |
| 7 | Debugging | `debug` output |

- Setting a level logs **that level and everything more severe (lower number)**. `logging console 4` logs levels 0–4.
- Message format: `seq:timestamp: %FACILITY-SEVERITY-MNEMONIC: description` e.g. `%LINK-3-UPDOWN`.
- Destinations: console (`logging console`), VTY lines (`terminal monitor`, per session), buffer (`logging buffered 8192 6`), external server (`logging host 10.0.0.50` / `logging trap 6`).
- `logging synchronous` on `line con 0` stops log messages breaking your typing. Add `service timestamps log datetime msec` and `service sequence-numbers`.

### QoS (4.7)

**Voice targets:** one-way delay ≤ 150 ms, jitter ≤ 30 ms, loss ≤ 1%.

1. **Classify** traffic: ACLs, NBAR (deep packet inspection), or existing markings.
2. **Mark** it: Layer 2 **PCP/CoS** (3 bits in the 802.1Q tag, values 0–7; voice = 5) or Layer 3 **DSCP** (6 bits in the IP header ToS byte).
3. **Queue** it: **CBWFQ** guarantees bandwidth per class; **LLQ** adds a strict-priority queue for voice/video (policed so it can't starve others).
4. **Avoid congestion:** tail drop causes **TCP global synchronisation**. **RED/WRED** drop packets randomly before the queue fills (WRED drops lower-priority markings first).
5. **Police or shape:** **policing** drops or re-marks excess traffic; **shaping** buffers it and sends later (smooths, adds delay).

| DSCP marking | Decimal | Typical use (Cisco QoS baseline) |
| --- | --- | --- |
| EF | 46 | Voice |
| AF41 | 34 | Interactive video |
| CS3 | 24 | Call signalling |
| AF31 | 26 | Mission-critical data |
| AF21 | 18 | Transactional data |
| AF11 | 10 | Bulk data |
| CS0 / DF | 0 | Best effort |

**AF formula:** AFxy = 8x + 2y. x = class (1–4, higher is better); y = drop precedence (1–3, higher drops **first**). **CS formula:** CSx = 8x.

**Trust boundary:** where the network starts trusting markings. Ideally at the IP phone (it marks voice; the switch trusts the phone but not the PC behind it).

### SSH (4.8)

```
hostname R1
ip domain name example.com          ! hostname + domain name form the RSA key name
crypto key generate rsa modulus 2048 ! 768+ bits needed for SSHv2
ip ssh version 2
username admin secret Str0ngP@ss
line vty 0 15
 login local
 transport input ssh
 access-class 10 in                 ! optional: restrict which IPs can SSH in
```

Verify: `show ip ssh`, `show ssh`. Switches also need an SVI with an IP and `ip default-gateway` for remote management.

### FTP and TFTP (4.9)

|  | FTP | TFTP |
| --- | --- | --- |
| Transport | TCP 21 (control), 20 (data, active mode) | UDP 69 |
| Authentication | Username and password | None |
| Features | Directory listing, active/passive modes | Read/write files only; lock-step ACKs |
| Use | General file transfer | Simple, fast IOS/config transfers on a LAN |

- **Active FTP:** server opens the data connection from port 20 to the client. **Passive FTP:** client opens the data connection to a port the server names (firewall-friendly).
- IOS upgrade: `copy tftp: flash:` (or `copy ftp: flash:`), then `boot system flash:<new-image>.bin`, `write memory`, `reload`. Check with `show flash` and `show version`.
- FTP credentials on IOS: `ip ftp username` / `ip ftp password`.

### Recall checks

<div class="recall">
<details><summary>The public IP your PC appears as on the Internet is which NAT term?</summary><p>Inside global</p></details>
<details><summary>Keyword that turns dynamic NAT into PAT?</summary><p>overload</p></details>
<details><summary><code>logging console 3</code> shows which levels?</summary><p>0–3 (Emergency to Error)</p></details>
<details><summary>Which SNMP message is acknowledged, Trap or Inform?</summary><p>Inform</p></details>
<details><summary>Which SNMPv3 level encrypts?</summary><p>authPriv</p></details>
<details><summary>DSCP value of AF31?</summary><p>26</p></details>
<details><summary>Where do you configure <code>ip helper-address</code>?</summary><p>On the interface receiving client broadcasts</p></details>
<details><summary>NTP stratum meaning "not synchronised"?</summary><p>16</p></details>
<details><summary>Policing vs shaping: which buffers excess traffic?</summary><p>Shaping</p></details>
</div>

## Domain 5 — Security Fundamentals (15%) {#domain-5}

ACLs and Layer 2 security (port security, DHCP snooping, DAI) are the configuration-heavy parts. The rest is vocabulary: learn the terms precisely, because the options are worded to look alike.

*Read more (OCG):* Vol 2 Ch 2–6, 8; Vol 1 Ch 28 (wireless security).

### Key concepts and attacks (5.1, 5.2)

- **CIA triad:** confidentiality (only authorised people see it), integrity (not altered), availability (accessible when needed).
- **Vulnerability** = a weakness. **Exploit** = something that uses the weakness. **Threat** = the potential for an exploit to be used. **Mitigation** = what reduces the risk.

| Attack | What happens |
| --- | --- |
| DoS / DDoS | Overwhelm a target, e.g. TCP SYN flood (half-open connections). DDoS uses a botnet |
| Spoofing | Fake source address: DHCP exhaustion (starvation), ARP spoofing/poisoning |
| Reflection / amplification | Spoofed requests make servers flood the victim; small request → large reply (DNS, NTP) |
| Man-in-the-middle | Attacker sits between hosts, e.g. via ARP poisoning or a rogue DHCP server |
| Reconnaissance | Gathering info (nslookup, whois, scans) before an attack |
| Malware | Trojan horse (packaged inside other software), virus (injects itself into other software), worm (propagates automatically) |
| Social engineering | Phishing, spear phishing (targeted), whaling (executives), vishing (voice), smishing (SMS), pharming (uses legitimate services to send users to a compromised site), watering hole (compromises a site the victims visit), tailgating |
| Password attacks | Guessing, dictionary, brute force |

**Security programme elements:** user awareness (e.g. fake phishing tests), user training (formal), physical access control (badges, locks).

### Device passwords (5.3)

```
enable secret Cisco123                        ! type 5 (MD5) hash
enable algorithm-type scrypt secret Cisco123  ! type 9 (scrypt), strongest
service password-encryption                   ! type 7: weak, reversible; hides plaintext only
username admin algorithm-type scrypt secret Pa55
line con 0
 password ConPass
 login                                        ! use the line password
 exec-timeout 5 0                             ! 5 min idle logout
line vty 0 15
 login local                                  ! use the local username database
```

- If both `enable password` and `enable secret` exist, **secret wins**.
- Hash types: 0 plaintext, 4 (deprecated), 5 MD5, 7 Vigenère (reversible), 8 PBKDF2-SHA-256 (enable algorithm-type sha256 secret), 9 scrypt (enable algorithm-type scrypt secret). Only one enable secret can exist; configuring another replaces it.

### Password policies and alternatives (5.4)

- Policy: length (8+ chars), mixed character types, no reuse, regular changes, account lockout.
- **MFA:** two or more of something you **know** (password), **have** (token, phone), **are** (biometric). Two passwords is not MFA.
- **Digital certificates:** a CA signs an entity's public key to prove identity (PKI).
- **Biometrics:** fingerprint, face, iris.

### IPsec and remote-access VPNs (5.5)

| Type | Use | Tech |
| --- | --- | --- |
| Site-to-site | Joins two sites over the Internet; permanent | IPsec tunnel between routers/firewalls |
| GRE over IPsec | Site-to-site that must carry multicast or routing protocols | GRE inside IPsec |
| DMVPN | Hub-and-spoke config with dynamic spoke-to-spoke tunnels | mGRE + NHRP + IPsec |
| Remote access | One user's device to the corporate network | TLS client (e.g. Cisco Secure Client / AnyConnect) |

IPsec pieces: **ESP** (IP protocol 50; encryption + integrity + authentication), **AH** (IP 51; integrity and authentication only, no encryption), **IKE** (UDP 500), **NAT-T** (UDP 4500).

### Access control lists (5.6)

| Type | Numbers | Matches | Place it |
| --- | --- | --- | --- |
| Standard | 1–99, 1300–1999 | Source IP only | **Close to the destination** |
| Extended | 100–199, 2000–2699 | Protocol, source/dest IP, source/dest port | **Close to the source** |

- Processed **top down, first match wins**, then stops. An **implicit `deny any`** sits at the end, so an ACL needs at least one permit.
- One ACL per **interface, per direction, per protocol** (IPv4/IPv6).
- Named ACLs (and numbered ones in config mode) let you insert or delete single lines by **sequence number** (default steps of 10).
- Port operators: `eq`, `gt`, `lt`, `neq`, `range`.

```
! Standard: block host 10.1.1.5, allow the rest of 10.1.1.0/24
ip access-list standard BLOCK_HOST
 10 deny host 10.1.1.5
 20 permit 10.1.1.0 0.0.0.255
interface g0/1
 ip access-group BLOCK_HOST out

! Extended: allow only web from 10.1.1.0/24 to server 10.2.2.10
access-list 110 permit tcp 10.1.1.0 0.0.0.255 host 10.2.2.10 eq 443
access-list 110 permit tcp 10.1.1.0 0.0.0.255 host 10.2.2.10 eq 80
access-list 110 deny ip any any log
interface g0/0
 ip access-group 110 in

! Restrict VTY (SSH) access
line vty 0 15
 access-class 10 in
```

Verify: `show access-lists` (shows hit counts), `show ip interface g0/0`. Remove a line: `ip access-list extended 110` → `no 20`.

### Layer 2 security (5.7)

**Port security** limits which MAC addresses may use a port (default max **1**).

```
interface g0/5
 switchport mode access                       ! required: won't run on dynamic ports
 switchport port-security
 switchport port-security maximum 2
 switchport port-security mac-address sticky  ! learn MACs into running-config
 switchport port-security violation restrict
```

| Violation mode | Drops traffic | Log + SNMP | Violation counter | Port state |
| --- | --- | --- | --- | --- |
| shutdown (default) | Yes | Yes | +1 | **err-disabled** |
| restrict | Yes | Yes | +1 per frame | Up |
| protect | Yes | No | No | Up |

Verify: `show port-security interface g0/5`. Aging is off by default: `switchport port-security aging time 10`.

**DHCP snooping** stops rogue DHCP servers and DHCP starvation.

- Ports are **untrusted** by default. Mark uplinks toward the real DHCP server **trusted**.
- Untrusted ports drop server messages (OFFER, ACK, NAK). Client messages are checked: source MAC must match the CHADDR field.
- Builds the **DHCP snooping binding table** (MAC, IP, VLAN, port). Can rate-limit DHCP messages, err-disabling the port if exceeded.
- Gotcha: the switch inserts **Option 82** by default. If clients then get no address, use `no ip dhcp snooping information option`.

```
ip dhcp snooping
ip dhcp snooping vlan 10
interface g0/1
 ip dhcp snooping trust
interface range g0/2 - 24
 ip dhcp snooping limit rate 10
```

**Dynamic ARP Inspection (DAI)** stops ARP spoofing. It checks ARP messages on **untrusted** ports against the DHCP snooping binding table (or ARP ACLs for static hosts) and drops mismatches.

```
ip arp inspection vlan 10
interface g0/1
 ip arp inspection trust
ip arp inspection validate src-mac dst-mac ip   ! optional extra checks
```

### AAA (5.8)

- **Authentication:** who are you? **Authorization:** what may you do? **Accounting:** what did you do?

|  | RADIUS | TACACS+ |
| --- | --- | --- |
| Standard | Open | Cisco |
| Transport | UDP 1812 / 1813 | TCP 49 |
| Encrypts | Password only | Entire payload |
| AuthN and AuthZ | Combined | Separate |
| Typical use | Network access (802.1X, VPN) | Device administration (command authorisation) |

**802.1X** (port-based network access control): **supplicant** (client) → **authenticator** (switch or AP) → **authentication server** (RADIUS, e.g. Cisco ISE). Uses EAP; EAPoL between supplicant and authenticator.

```
aaa new-model
radius server ISE
 address ipv4 10.0.0.20 auth-port 1812 acct-port 1813
 key RadiusKey
aaa authentication login default group radius local
```

### Wireless security (5.9, 5.10)

| Protocol | Encryption | Integrity | Status |
| --- | --- | --- | --- |
| WEP | RC4 | — | Broken. Never use |
| WPA | TKIP (RC4) | MIC | Legacy |
| WPA2 | **AES-CCMP** | CBC-MAC | Common today |
| WPA3 | **GCMP in most CCNA courseware. Cisco: 128-bit AES-CCMP by default; GCMP-256 in the optional 192-bit Enterprise mode** | GMAC | Newest: adds **SAE** (replaces PSK handshake), **PMF** required, forward secrecy |

- **Personal** mode = pre-shared key (PSK); WPA3-Personal uses SAE. **Enterprise** mode = 802.1X with a RADIUS server.
- **EAP methods:** LEAP (Cisco, weak), EAP-FAST (Cisco, PAC), PEAP (server certificate only; tunnelled), **EAP-TLS** (certificates on both server and client; most secure).
- **4-way handshake:** builds the session encryption keys after authentication.
- WPA2-PSK in the WLC GUI: see the steps in Domain 2 (2.9).

### Recall checks

<div class="recall">
<details><summary>Where do you place a standard ACL?</summary><p>As close to the destination as possible</p></details>
<details><summary>What does every ACL end with?</summary><p>An implicit deny any</p></details>
<details><summary>Port security default violation mode and max MACs?</summary><p>shutdown, 1</p></details>
<details><summary>Which violation mode drops silently with no log?</summary><p>protect</p></details>
<details><summary>What does DAI use to validate ARP?</summary><p>The DHCP snooping binding table</p></details>
<details><summary>Which AAA protocol encrypts the whole payload and uses TCP 49?</summary><p>TACACS+</p></details>
<details><summary>Is password + PIN multi-factor?</summary><p>No: both are something you know</p></details>
<details><summary>WPA3 replaces PSK with what?</summary><p>SAE (Simultaneous Authentication of Equals)</p></details>
<details><summary>Which EAP method needs certificates on the client and server?</summary><p>EAP-TLS</p></details>
</div>

## Domain 6 — Automation and Programmability (10%) {#domain-6}

All conceptual: no coding, but you must read JSON, map HTTP verbs to CRUD, know the SDN layers and APIs, and tell Ansible, Puppet, Chef and Terraform apart.

*Read more (OCG):* Vol 2 Ch 16–19. The 2020 OCG predates v1.1, so AI/ML and Terraform aren't in it: use Jeremy's IT Lab Day 59 and Day 63 for those.

### Why automate, and the three planes (6.1, 6.2)

- **Benefits:** fewer human errors, consistent configs, faster changes at scale, lower cost, easier compliance checks.

| Plane | Job | Examples |
| --- | --- | --- |
| Data (forwarding) | Moves user traffic | Forwarding frames/packets, NAT, ACL checks, encapsulation |
| Control | Decides how to forward | OSPF, STP, ARP, MAC learning |
| Management | Manages the device | SSH, SNMP, Syslog, NTP |

**Traditional networking:** each device has its own distributed control plane and is configured one box at a time over CLI. **Controller-based (SDN):** a controller centralises (part of) the control plane and pushes config/policy to many devices through APIs.

### SDN and controller architecture (6.3)

| Layer | Contents | Talks via |
| --- | --- | --- |
| Application | Apps that tell the controller what they want | **Northbound interface (NBI)**: usually REST APIs |
| Control | The SDN controller (e.g. Cisco Catalyst Center, formerly DNA Center) | — |
| Infrastructure | Switches, routers, APs | **Southbound interface (SBI)**: OpenFlow, NETCONF, RESTCONF, OpFlex, SSH/SNMP |

- **Underlay:** the physical network and its routing that carries everything. **Overlay:** virtual tunnels built on top. **Fabric:** underlay + overlay together.
- **Cisco SD-Access:** underlay uses **IS-IS**; overlay control plane **LISP**; data plane **VXLAN**; policy plane **Cisco TrustSec (SGTs)**. Node roles: edge (hosts connect), border (exits the fabric), control (LISP map server).
- **Catalyst Center vs traditional management:** central GUI and policy, intent-based networking (say *what*, not *how*), automated device provisioning, AI-driven assurance and troubleshooting, software image management.

### AI and machine learning (6.4)

- **Predictive AI:** learns from historical data to forecast or classify, e.g. predicting link failures, spotting traffic anomalies, capacity planning. Network assurance tools rely on this.
- **Generative AI:** creates new content from a prompt (text, configs, code, summaries), e.g. an assistant drafting a config or explaining a log.
- **ML types:** supervised (labelled data), unsupervised (finds patterns in unlabelled data), reinforcement (learns by reward). Deep learning uses many-layered neural networks.

### REST APIs (6.5)

**REST constraints:** client-server, **stateless**, cacheable, uniform interface, layered system, code on demand (optional).

| CRUD | HTTP verb | Purpose |
| --- | --- | --- |
| Create | **POST** | Make a new resource |
| Read | **GET** | Retrieve a resource |
| Update | **PUT** (replace) / **PATCH** (modify part) | Change a resource |
| Delete | **DELETE** | Remove a resource |

| Code class | Meaning | Common codes |
| --- | --- | --- |
| 1xx | Informational | 102 Processing |
| 2xx | Success | 200 OK, 201 Created |
| 3xx | Redirection | 301 Moved Permanently |
| 4xx | Client error | 400 Bad Request, 401 Unauthorized, 403 Forbidden, 404 Not Found |
| 5xx | Server error | 500 Internal Server Error |

- Request parts: URI (e.g. `https://controller/api/v1/network-device`), verb, headers (e.g. `Content-Type: application/json`, auth token), body.
- Auth types: basic (username/password), bearer token, API key, OAuth.

### Configuration management tools (6.6)

The v1.1 blueprint names **Ansible and Terraform** ("recognize the capabilities"). Puppet and Chef were in the older v1.0 blueprint and Jeremy's IT Lab still covers them, so know them at a glance only.

| Tool | Agent? | Push / pull | Protocol to device | File | Notes |
| --- | --- | --- | --- | --- | --- |
| **Ansible** | **Agentless** | Push | SSH, NETCONF | **Playbook** (YAML) | Inventory, modules; configures existing devices |
| **Terraform** | Agentless | Push | Provider APIs | Config in **HCL** | Declarative infrastructure as code; tracks resources in a state file |
| Puppet | Agent (or external proxy agent) | Pull | HTTP (REST) | **Manifest** (Puppet DSL) | Declares the end state |
| Chef | Agent | Pull | HTTP (REST) | **Recipe**, run list (Ruby) | Recipes grouped in cookbooks |

- **Configuration drift:** devices slowly diverge from the standard config through manual changes. These tools detect and fix it.
- Memory hook: **A**nsible = **A**gentless, written in **Y**AML.

### JSON (6.7)

- Data types: **string** ("text"), **number** (10, 1.5), **boolean** (true/false, lowercase), **null**, **object** `{ }` (unordered key:value pairs), **array** `[ ]` (ordered list).
- Keys are always strings in double quotes. Pairs are separated by commas; no trailing comma. Whitespace doesn't matter.

```json
{
  "hostname": "R1",
  "interfaces": [
    {"name": "GigabitEthernet0/0", "ip": "10.0.0.1", "enabled": true},
    {"name": "GigabitEthernet0/1", "ip": null, "enabled": false}
  ],
  "ospf_area": 0
}
```

Compare: **XML** uses `<tag>value</tag>` (NETCONF). **YAML** uses indentation and `key: value`, starts with `---` (Ansible).

### Recall checks

<div class="recall">
<details><summary>Is OSPF control plane or data plane?</summary><p>Control plane</p></details>
<details><summary>Which interface faces the apps, NBI or SBI?</summary><p>Northbound (REST APIs)</p></details>
<details><summary>HTTP verb to create a resource?</summary><p>POST</p></details>
<details><summary>HTTP 401 vs 403?</summary><p>401 = not authenticated; 403 = authenticated but not allowed</p></details>
<details><summary>Which config tool is agentless and uses YAML?</summary><p>Ansible</p></details>
<details><summary>In JSON, which brackets hold an ordered list?</summary><p>Square brackets [ ]</p></details>
<details><summary>SD-Access data plane protocol?</summary><p>VXLAN</p></details>
<details><summary>Forecasting a link failure from past data is generative or predictive AI?</summary><p>Predictive</p></details>
</div>

## Verification command cheat sheet {#commands}

Sims test whether you can find the fault fast. Know which `show` command answers which question. From config mode, prefix it with `do` (e.g. `do show ip int brief`).

### IOS basics

| Mode | Prompt | Get there with |
| --- | --- | --- |
| User EXEC | `R1>` | Log in |
| Privileged EXEC | `R1#` | `enable` |
| Global config | `R1(config)#` | `configure terminal` |
| Interface config | `R1(config-if)#` | `interface g0/0` |
| Line config | `R1(config-line)#` | `line vty 0 15` |

- **running-config** lives in RAM (lost on reload). **startup-config** lives in NVRAM. Save with `copy running-config startup-config` or `write memory`.
- `erase startup-config` + `reload` = factory reset. Keyboard: `Ctrl+Shift+6` cancels a hung ping/trace; `no ip domain-lookup` stops typos being resolved as hostnames.

### Show commands by question

| Question | Command |
| --- | --- |
| Are my interfaces up, with the right IPs? | `show ip interface brief` / `show ipv6 interface brief` |
| Errors, duplex, speed, MTU, counters? | `show interfaces g0/0` |
| Which ports are access or trunk, and in which VLAN? | `show interfaces status` |
| Which VLANs exist and which access ports are in them? | `show vlan brief` |
| Which VLANs cross this trunk? Native VLAN? | `show interfaces trunk` |
| A port's switchport mode, DTP and VLAN settings? | `show interfaces g0/1 switchport` |
| Which MAC is on which port? | `show mac address-table [dynamic]` |
| Who is the root bridge? Port roles and states? | `show spanning-tree [vlan 10]` |
| Is the EtherChannel bundled? | `show etherchannel summary` |
| Who is directly connected? | `show cdp neighbors detail` / `show lldp neighbors detail` |
| How will this router forward to X? | `show ip route [X]` / `show ipv6 route` |
| OSPF neighbours and their state? | `show ip ospf neighbor` |
| OSPF timers, cost, network type, DR/BDR, area? | `show ip ospf interface [brief]` |
| OSPF RID, reference bandwidth, process details? | `show ip protocols` / `show ip ospf` |
| OSPF LSDB contents? | `show ip ospf database` |
| HSRP state and virtual IP? | `show standby [brief]` |
| NAT translations? | `show ip nat translations` / `show ip nat statistics` |
| DHCP leases handed out? | `show ip dhcp binding` |
| NTP synced? | `show ntp status` / `show ntp associations` |
| ACL contents and hit counts? | `show access-lists` |
| Which ACL is on an interface? | `show ip interface g0/0` |
| Port security status and violations? | `show port-security interface g0/5` |
| DHCP snooping bindings? | `show ip dhcp snooping binding` |
| IOS version, uptime, config register? | `show version` |
| Files in flash? | `show flash` |
| ARP cache? | `show arp` / `show ip arp` |
| IPv6 neighbours (NDP)? | `show ipv6 neighbors` |
| Logs? | `show logging` |
| Users logged in? | `show users` |

### Connectivity testing

- `ping` → `!` success, `.` timeout, `U` unreachable. The first ping often loses one packet (`.!!!!`) while ARP resolves.
- Extended ping: `ping 10.2.2.2 source loopback0` (tests the return route too).
- `traceroute` (router) / `tracert` (Windows) shows each hop; `* * *` = no reply from that hop.
- `telnet <ip> <port>` or `ssh -l user <ip>` to test reachability of a service.

## CLI command mind map {#command-mind-map}

Every command the CCNA tests, filed by the CLI mode you type it in. Learn the overview first, then use the four maps as a checklist: any line you can't explain is one to revise.

<figure class="mindmap">
<a href="/assets/ccna/mm-overview.svg" title="Open full size"><img src="/assets/ccna/mm-overview.svg" alt="Mind map of Cisco IOS CLI modes: user EXEC, privileged EXEC, global config and its sub-modes, with the command that enters each one and its prompt" loading="lazy"></a>
<figcaption>CLI modes: how to enter each one and its prompt · <a href="/assets/ccna/mm-overview.svg">open full size</a></figcaption>
</figure>

The prompt always tells you which mode you're in. In a sim, when a command is rejected, check the prompt before you check the syntax.

### Privileged EXEC

<figure class="mindmap">
<a href="/assets/ccna/mm-privileged-exec.svg" title="Open full size"><img src="/assets/ccna/mm-privileged-exec.svg" alt="Mind map of privileged EXEC commands grouped into 7 topics" loading="lazy"></a>
<figcaption>Privileged EXEC (R1#) · 7 topics, 60 commands · <a href="/assets/ccna/mm-privileged-exec.svg">open full size</a></figcaption>
</figure>

In a sim, these are your eyes: run `show ip interface brief` and `show running-config` first, then the topic's own show command.

### Global config

<figure class="mindmap">
<a href="/assets/ccna/mm-global-config.svg" title="Open full size"><img src="/assets/ccna/mm-global-config.svg" alt="Mind map of global configuration commands grouped into 8 topics" loading="lazy"></a>
<figcaption>Global config (R1(config)#) · 8 topics, 69 commands · <a href="/assets/ccna/mm-global-config.svg">open full size</a></figcaption>
</figure>

If a setting names no interface, line or process, it belongs here. Type a global command inside a sub-mode and IOS quietly runs it and drops you back to global config, so check the prompt before your next interface command.

### Interface config

<figure class="mindmap">
<a href="/assets/ccna/mm-interface-config.svg" title="Open full size"><img src="/assets/ccna/mm-interface-config.svg" alt="Mind map of interface configuration commands grouped into 8 topics" loading="lazy"></a>
<figcaption>Interface config (R1(config-if)#) · 8 topics, 58 commands · <a href="/assets/ccna/mm-interface-config.svg">open full size</a></figcaption>
</figure>

These settings apply only to the interface in the prompt. The most-missed one in labs is `no shutdown` on a router port.

### Other sub-modes

<figure class="mindmap">
<a href="/assets/ccna/mm-other-submodes.svg" title="Open full size"><img src="/assets/ccna/mm-other-submodes.svg" alt="Mind map of the line, OSPF, VLAN, subinterface, DHCP pool, named ACL and RADIUS sub-modes and their commands" loading="lazy"></a>
<figcaption>Other sub-modes · 8 groups, 34 commands · <a href="/assets/ccna/mm-other-submodes.svg">open full size</a></figcaption>
</figure>

Each of these opens from a global config command and has its own prompt. When a command is rejected, read the prompt first: you are often one level too high or too low.

## Exam traps and memory hooks {#exam-traps}

Most lost marks come from a handful of near-identical options. Read every option before choosing, and watch for these.

### Traps that catch people

| Trap | The correct fact |
| --- | --- |
| Choosing the route with the lowest AD first | **Longest prefix match** is checked first; AD only breaks ties for the same prefix |
| Thinking a better OSPF router takes over as DR | DR/BDR election is **non-preemptive** |
| Assuming HSRP preempts | HSRP preempt is **off** by default; VRRP's is **on** |
| Expecting OSPF cost to differ on 1G and 10G | Both cost 1 with the default 100 Mbps reference bandwidth |
| `switchport trunk allowed vlan X` to add a VLAN | That **replaces** the list. Use `allowed vlan add X` |
| Dynamic auto + dynamic auto forms a trunk | It forms an **access** link |
| LACP passive + passive, or PAgP auto + auto | **Never** forms a channel |
| Standard ACL placed near the source | Standard → near **destination**; extended → near **source** |
| An ACL with only deny lines | Blocks everything, because of the implicit deny any |
| `ip helper-address` on the server-side interface | Goes on the interface facing the **clients** |
| `service password-encryption` is secure | Type 7 is **reversible**. Use `secret` (type 5/8/9) |
| Port security on a dynamic port | Port must be **access** or **trunk** set statically |
| An SVI stays down after `no shutdown` | VLAN must exist and have an active port in it |
| Inside global = private IP | Inside global is the **public** IP of the inside host |
| `logging console 4` shows only level 4 | Shows level 4 **and lower** (0–4) |
| WPA2 uses TKIP | WPA2 uses **AES-CCMP**; WPA used TKIP |
| Two passwords = MFA | MFA needs two different **categories** |
| IPv6 has broadcast | No broadcast; multicast (FF02::1) replaces it |
| `::` used twice in one IPv6 address | Only **once** per address |
| PortFast on a switch-to-switch link | PortFast is for **host** ports only |
| Usable hosts = 2^h | Usable hosts = 2^h **− 2** (except /31 and /32) |

### Memory hooks

- **OSI top-down:** All People Seem To Need Data Processing.
- **Syslog 0–7:** Every Awesome Cisco Engineer Will Need Ice cream Daily.
- **IGP AD:** EIGRP 90, OSPF 110, IS-IS 115, RIP 120 ("Every Ostrich Is Royal").
- **OSPF neighbour states:** Down, Init, 2-Way, ExStart, Exchange, Loading, Full ("Dogs In 2 EXtra EXpensive Limos Fly").
- **DHCP:** DORA (Discover, Offer, Request, Ack).
- **Standard ACL placement:** "**S**tandard near **D**estination, **E**xtended near **S**ource" (SD-ES).
- **STP root port tie-breaks:** cost → neighbour BID → neighbour port ID.
- **Ansible = Agentless, YAML.** Puppet and Chef pull with agents.
- **CRUD:** POST, GET, PUT/PATCH, DELETE.
- **AFxy = 8x + 2y**, EF = 46.

### On exam day

1. In the first minute, write the subnetting table and the Syslog levels on the erasable notepad.
2. Budget about 1 minute per multiple-choice question so labs get 5–10 minutes each.
3. In a sim, run `show running-config` and `show ip int brief` first, then fix. Save with `copy run start` if asked.
4. You can't go back. If stuck, eliminate wrong answers, pick the best remaining one, and move on.

## Six-week study plan {#study-plan}

Count back six weeks from your exam date, and book the exam before you start so the deadline is real. The plan puts IP Connectivity first because it carries the most weight (25%). If you have less time, shorten each week rather than dropping a domain.

**Every day (30–45 min):** 10 subnetting problems against the clock, then flashcards (Jeremy's IT Lab includes free Anki decks). Every lab: build it in Packet Tracer from a blank topology, not just by following the video.

### Week 1: baseline and gaps

- Book the exam with Pearson VUE (test centre or online)
- Take one full-length timed practice exam to get a baseline per domain
- Finish the rest of your main video course (e.g. Jeremy's IT Lab), weakest domain first
- Write down your three weakest objectives and target them in the weeks below

### Week 2: IP Connectivity (25%)

- Routing table reading: route codes, AD, longest prefix match drills
- Static and floating static routes, IPv4 and IPv6
- OSPF labs: neighbours, DR/BDR, cost, passive interfaces, default route
- Break OSPF on purpose (timers, area, MTU) and fix it with show commands
- HSRP lab with preempt

### Week 3: Network Fundamentals and Access (40%)

- IPv6: compression, EUI-64, address types, static routes
- VLANs, trunks, ROAS and SVI inter-VLAN routing labs
- EtherChannel (LACP, PAgP, static) and STP root/port role prediction
- Wireless: standards, AP modes, WLC ports and interfaces, WLAN GUI steps

### Week 4: Security and IP Services (25%)

- Standard and extended ACL labs, including editing by sequence number
- Port security, DHCP snooping and DAI lab
- NAT (static, dynamic, PAT), DHCP server and relay, NTP, SSH labs
- Memorise Syslog levels, SNMP versions, DSCP values, AAA protocols

### Week 5: Automation and full practice exams

- Domain 6: planes, SDN layers, REST verbs and codes, JSON, config tools, AI/ML
- Two full-length timed practice exams
- Review every wrong answer and note it in your own copy of this sheet

### Week 6 to exam day: consolidate

- Read the Exam traps and Command cheat sheet sections daily
- One last timed practice exam; aim for comfortable margins in every domain
- Redo only your weakest labs
- Day before: light review, check ID and booking details, sleep

When practice scores stay consistently high across all six domains, you are ready. If one domain lags, move a week's spare time to it rather than re-reading strong areas.

## Sources and verification {#sources}

Last checked on 8 Dec 2026 against Cisco's official v1.1 exam topics, Cisco product documentation, and the *CCNA 200-301 Official Cert Guide* (OCG), Volumes 1 and 2. Every v1.1 objective (1.1–6.7) is covered. Where the OCG and Cisco's product documentation disagree (for example, 1000BASE-LX reach or WPA3 encryption), the sheet gives the OCG's answer first, because exam questions follow the book. Each domain section lists the OCG chapters to read for more detail.

The notes are paraphrased summaries and facts, not copied text. Spotted an error? Corrections are welcome via [joelkoh91.github.io](https://joelkoh91.github.io/).

**Gap to know about:** the 2020 OCG was written for v1.0. It doesn't cover the v1.1 additions (AI/ML, Terraform), and it still covers Puppet and Chef, which v1.1 dropped. For the new topics, use Jeremy's IT Lab and Cisco's v1.1 exam topics.

### References

**Official study material**

- Odom, W. (2020). *CCNA 200-301 Official Cert Guide, Volume 1*. Cisco Press. ISBN 978-0-13-579273-5.
- Odom, W. (2020). *CCNA 200-301 Official Cert Guide, Volume 2*. Cisco Press. ISBN 978-1-58714-713-5.
- Cisco Systems. [200-301 CCNA exam overview](https://www.cisco.com/site/us/en/learn/training-certifications/exams/ccna.html) and [CCNA v1.1 exam topics](https://learningnetwork.cisco.com/s/ccna-v1-1-exam-topics).

**Cisco product documentation**

- [GLBP configuration guide](https://www3-realm.cisco.com/en/US/docs/ios/12_2s/feature/guide/fs_glbp2.html) (GLBP defaults)
- [Cisco SFP modules for Gigabit Ethernet data sheet](https://www3-realm.cisco.com/en/US/prod/collateral/modules/ps5455/ps6577/product_data_sheet0900aecd8033f885.pdf) (fibre reach)
- [Cisco QoS baseline white paper](https://www3-realm.cisco.com/en/US/technologies/tk543/tk759/technologies_white_paper0900aecd80295aa1.pdf) (DSCP markings, voice targets)
- [Cisco WPA3 deployment guide](https://www.cisco.com/c/en/us/products/collateral/wireless/catalyst-9100ax-access-points/wpa3-dep-guide-og.pdf) (WPA3 encryption)

**Course and exam information**

- McDowell, J. *Jeremy's IT Lab: Free CCNA 200-301 Complete Course* (YouTube video course, Days 1–63 plus Mega Lab).
- [Computing for Geeks: CCNA exam topics](https://computingforgeeks.com/ccna-exam-topics/) (domain weights)
- [CertCrush: CCNA v2.0 in 2027](https://www.certcrush.app/blog/ccna-v2-0-2027-changes-sit-v1-1-first) (v1.1 retirement and v2.0 start dates)
