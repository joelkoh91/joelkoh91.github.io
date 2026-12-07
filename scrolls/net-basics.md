---
title: "The Five-Layer Tower"
module: "Enterprise Network Fundamentals"
published: true
---

**Quest in one line:** I learned the network stack by building its pieces myself: a traceroute, a caching DNS server and a hardened web server, all from raw sockets.

## What the module covered

- The five-layer model: Ethernet, IP, TCP and UDP, HTTP and email
- Network architecture, virtual machines, firewalls and how they are bypassed
- Windows networking, the registry, Active Directory and WMI

## What I built

- **A traceroute** in Python with Scapy.
- **A caching DNS server** on UDP 53 with three tiers: a local table, an in-memory cache with counting-down TTLs, and upstream forwarding, passing `NXDOMAIN` errors through correctly.
- **An HTTP/1.1 file server** on raw TCP sockets that detects file types, allows only `GET`, and blocks `../` directory traversal by confining every path to the web root.
- **A redirect-loop server** cycling three pages with `302` responses, to see how clients defend themselves.

## How I tested it

- `nslookup`, `dig` and Wireshark captures to tell cache hits from misses.
- `curl --path-as-is` to send traversal attempts that browsers would normally clean up, confirming the `403` response.
- Chrome stopped the redirect loop after about 20 hops (`ERR_TOO_MANY_REDIRECTS`), and so did `curl -L` at its own limit.

## What went wrong, and how I fixed it

- **Browsers hid the bug I was testing for.** They normalise `../` before sending, so only raw `curl` proved the traversal guard worked.

## What I would do in production

Use a proven DNS server and web server rather than hand-built ones, and keep these builds as tools for understanding and testing.
