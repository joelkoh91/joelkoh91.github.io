---
title: "The Penguin Highlands"
module: "Linux Infra"
published: true
---

**Quest in one line:** I learned to run and harden Ubuntu from the shell: permissions, services, logs and scripts, down to the system calls underneath.

## What the module covered

- Command line, files, editors, users and permissions
- Bash scripting, process and service management, logs
- System calls and debugging with `strace` and `ltrace`

## What I built

- **A boot-time logging service.** A Bash script plus a `systemd` unit that appends a timestamp every 15 seconds, enabled at boot and checked with `systemctl status`.
- **A live process monitor.** A `while true` loop that logs the running-process count with a timestamp every second, streamed to the screen and a second log with `tail -f` and `tee`.
- **Search-and-replace three ways.** The same tool in `sed`, `awk` and Python. Each one escapes special characters, skips writing a `.out` file when nothing matches, and asks whether to abort, overwrite or rename when a file already exists.
- **Small C programs against the kernel.** One prints its own process ID with `getpid()`, built with a `Makefile`; another reads the first 10 bytes of a file using raw `open`, `read`, `write` and `close`.

## How I tested it

- Applied the `setuid` bit to a copy of `touch` so a normal user could create a file in `/etc`, read the permission fields with `ls -alh`, tested deletion rules at directory level, then restored the original permissions.
- Rebooted and confirmed the logging service came back on its own.

## What went wrong, and how I fixed it

- **A binary that would not create its folder.** `strace` showed it was trying to `mkdir` the current directory (`.`) and failing with `EEXIST`.
- **A program that could not find its config.** `strace` on its `openat` calls revealed the file name it was looking for.
- **A password-protected binary.** `ltrace` caught the `strcmp` call that compared my input against the hard-coded password, which unlocked it. Lesson: never hard-code secrets in a binary.

## What I would do in production

Manage services and permissions with configuration management rather than by hand, avoid `setuid` except where unavoidable, and ship logs to a central store instead of local files.
