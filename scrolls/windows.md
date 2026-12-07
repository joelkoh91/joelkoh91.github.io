---
title: "The Domain Citadel"
module: "System Administrator for Windows"
published: true
---

**Quest in one line:** I built and ran a small Windows domain end to end: directory, policy, file services, monitoring scripts, backup and a live storage migration.

## What the module covered

- Active Directory, users, groups and OUs; Group Policy and security
- File services, PowerShell administration, backup and recovery, disk partitioning

## What I built

- **A domain with structure.** OUs, user and computer provisioning in PowerShell, Fine-Grained Password Policies, and separate firewall and file-auditing GPOs for servers and clients.
- **Folder Redirection.** A GPO that moves users' Documents onto a central network share.
- **A domain firewall policy** covering ICMP, SMB, DHCP, DNS and IIS traffic.
- **PowerShell tools:** a monitor that watches the System log for Critical and Error events and emails alerts through a local SMTP relay; a software inventory that reads both 32-bit and 64-bit uninstall keys and exports timestamped reports; and a service-management script.
- **Core services:** DHCP scopes, IIS, and combined NTFS and SMB share permissions.

## How I tested it

- Fired test events with `eventcreate` to prove the monitor alerted.
- Ran Windows Server Backup jobs against the redirected Documents folder.
- Migrated the user share to a new 10 GB NTFS volume with `robocopy /E /COPYALL /ZB /SECFIX`, kept every permission and owner, and re-pointed the share without breaking Folder Redirection.

## What went wrong, and how I fixed it

- **Server Manager "manageability" alerts.** Caused by a reboot still pending after installing SMTP, plus firewall rules blocking WinRM polling; fixed both.
- **Backup conflicts.** Backing up to the same server risked Volume Shadow Copy clashes, so I moved the backup target to a share on the client machine.

## What I would do in production

Store GPO and script changes in version control, back up off-site with tested restores, and alert into a monitoring platform rather than by email.
