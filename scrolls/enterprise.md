---
title: "The Iron Bastion"
module: "Present and Modern Day Enterprise"
published: true
---

**Quest in one line:** I stood up and defended a modern enterprise in miniature: load-balanced cloud front ends, layered firewalls, intrusion detection, a SIEM and full monitoring.

## What the module covered

- Advanced networks, load balancing, firewalls, Snort
- Network storage, virtualisation, RAID, endpoint security, Zeek and Zabbix

## What I built

- **Cloud front end:** AWS Application and Network Load Balancers with monitoring, and CloudFront in front with its security settings.
- **Firewalls:** Windows Defender Firewall rules and logging; pfSense from basic rules to advanced settings, gateway-group failover, Squid and LightSquid traffic reporting, and Snort in IPS mode.
- **Detection rules:** a four-part Snort series catching a keylogger, an Android banking trojan, the ShinoBOT remote-access trojan and PsExec lateral movement, plus custom Suricata rules.
- **Zeek network monitoring:** traced a JBoss attack from recon to webshell to root code execution, wrote LDAP and Java-class signatures for a Log4Shell capture, and wrote Zeek scripts, including a notice for suspicious SYN traffic.
- **Zabbix:** Linux and Windows agents, SNMP, web-scenario checks for outages and content changes, and trigger tuning to cut noise.
- **Wazuh SIEM:** detected Mimikatz through Sysmon (execution and LSASS access), and flagged known malware by hash.
- **Storage and virtualisation:** TrueNAS, ESXi datastores, and RAID 0, 1 and 5.

## How I tested it

Replayed attack captures through each sensor, triggered test outages for Zabbix, and confirmed every detection fired.

## What went wrong, and how I fixed it

- **The Wazuh agent would not go active.** Switching the VM's disk controller from IDE to SATA fixed it.
- **Zabbix alerts were too noisy at first.** Tuning trigger thresholds kept the alerts that mattered and cut the rest.

## From the lab

<figure><a href="../assets/scrolls/enterprise-wazuh-mimikatz.webp"><img src="../assets/scrolls/enterprise-wazuh-mimikatz.webp" alt="Wazuh threat-hunting view showing a Mimikatz execution alert" width="1918" height="682" loading="lazy"></a><figcaption>Wazuh flags Mimikatz the moment it runs on the Windows client: a custom level-12 rule built on Sysmon events.</figcaption></figure>

<figure><a href="../assets/scrolls/enterprise-zabbix-trigger.webp"><img src="../assets/scrolls/enterprise-zabbix-trigger.webp" alt="Zabbix trigger form with problem and recovery expressions" width="1411" height="676" loading="lazy"></a><figcaption>A Zabbix trigger that fires when CPU stays above 80% for five minutes and only clears below 70%, so it doesn't flap.</figcaption></figure>

<figure><a href="../assets/scrolls/enterprise-raid5-parity.webp"><img src="../assets/scrolls/enterprise-raid5-parity.webp" alt="Windows Storage Spaces showing a parity storage space" width="425" height="470" loading="lazy"></a><figcaption>RAID 5 in Windows Storage Spaces: a parity space striped across the pool's disks.</figcaption></figure>

## What I would do in production

Tune detections against real baseline traffic before blocking anything, and route every alert into one SIEM with clear escalation owners.
