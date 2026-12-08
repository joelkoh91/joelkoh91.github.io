---
title: "Router's Reach"
module: "Cisco Networking"
published: true
---

**Quest in one line:** I built secure, routed Cisco networks in Packet Tracer, from switching and dynamic routing to VPNs and centralised authentication.

## What the module covered

- Packet Tracer, switching and routing; OSPF and EIGRP
- Secure remote access and site-to-site connectivity

## What I built

- **RADIUS AAA:** central authentication, authorisation and accounting for network device logins.
- **VPNs:** remote-access VPN, site-to-site VPN, and L2TP and GRE tunnels.
- **Inter-VLAN routing:** VLANs for two departments on one switch, trunked to a router-on-a-stick, with a static route to a second site.
- **Port mirroring (SPAN)** to copy traffic to a monitoring port.
- **Routing labs** covering OSPF and EIGRP across multi-router topologies.

## How I tested it

Pings and traceroutes across each tunnel, login tests against the RADIUS server, and routing tables checked on every router.

## From the lab

<figure><a href="../assets/scrolls/cisco-router-on-a-stick-topology.webp"><img src="../assets/scrolls/cisco-router-on-a-stick-topology.webp" alt="Packet Tracer topology: two routers, two switches and three PCs" width="1253" height="413" loading="lazy"></a><figcaption>Inter-VLAN routing in Packet Tracer: one router serves two VLANs through sub-interfaces, and a static route reaches the second site.</figcaption></figure>

<figure><a href="../assets/scrolls/cisco-vlans-and-trunk.webp"><img src="../assets/scrolls/cisco-vlans-and-trunk.webp" alt="Switch output of show vlan brief and show interfaces trunk" width="897" height="565" loading="lazy"></a><figcaption>VLAN 10 (HR) and VLAN 20 (SALES) on the access switch, carried to the router over an 802.1Q trunk.</figcaption></figure>

<figure><a href="../assets/scrolls/cisco-show-ip-route.webp"><img src="../assets/scrolls/cisco-show-ip-route.webp" alt="Router output of show ip route and show ip interface brief" width="898" height="622" loading="lazy"></a><figcaption>The router's view: a connected sub-interface for each VLAN, plus the static route to the far LAN.</figcaption></figure>

## What I would do in production

Keep router configs in version control, monitor tunnel health, and remove local fallback logins once RADIUS is proven.
