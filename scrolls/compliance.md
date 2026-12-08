---
title: "The Hall of Audits"
module: "Network Device Compliance"
published: true
---

**Quest in one line:** I audited systems against recognised baselines and fixed what failed: Linux, MySQL and Windows endpoints.

## What the module covered

- CIS Benchmarks, Nessus and Nipper
- Database usage and compliance
- Microsoft Endpoint Configuration Manager (MECM)

## What I built

- **A CIS audit-and-fix script** in Bash for Ubuntu 24.04: 20 rules covering file permissions, service hardening and kernel parameters, with interactive remediation.
- **A secured MySQL server:** hardened installation, a sample schema, and least-privilege access moved from per-user grants into reusable read and write roles, with full account lifecycle (create, lock, rename, drop).
- **An MECM primary site** with its IIS and BITS prerequisites, pushing the client agent to domain-joined Windows 10 machines.

## How I tested it

- Ran the MySAT script against MySQL 8.0 to produce a CIS and GDPR compliance report.
- Confirmed effective permissions with `SHOW GRANTS ... USING` and `current_user()`.
- Ran table maintenance (`ANALYZE`, `OPTIMIZE`, `CHECK`, `REPAIR`) and full create, read, update and delete queries, including multi-table joins.
- Checked the MECM client push landed on each Windows client.

## What went wrong, and how I fixed it

MECM would not install until its IIS and BITS prerequisites were in place; I worked through them one by one until the site came up.

## From the lab

<figure><a href="../assets/scrolls/compliance-mysat-checks.webp"><img src="../assets/scrolls/compliance-mysat-checks.webp" alt="MySAT security check results for the MySQL server" width="620" height="850" loading="lazy"></a><figcaption>MySAT's checks against the hardened MySQL server: role separation passes, and the logging and auditing gaps it flags become the fix list.</figcaption></figure>

## What I would do in production

Run benchmark scans on a schedule with results tracked over time, and handle exceptions through a written risk-acceptance process instead of ad hoc changes.
