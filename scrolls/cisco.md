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
- **Port mirroring (SPAN)** to copy traffic to a monitoring port.
- **Routing labs** covering OSPF and EIGRP across multi-router topologies.

## How I tested it

Pings and traceroutes across each tunnel, login tests against the RADIUS server, and routing tables checked on every router.

## What I would do in production

Keep router configs in version control, monitor tunnel health, and remove local fallback logins once RADIUS is proven.
