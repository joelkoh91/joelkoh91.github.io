# The Chronicle of Joel Koh

![Quest checks](https://github.com/joelkoh91/joelkoh91.github.io/actions/workflows/ci.yml/badge.svg)

**Live site:** https://joelkoh91.github.io

![The realm map, character frame and quest log](assets/screenshot.png)

## In three lines

- AI-enabled project manager (MBA, PMP, CSM) who has completed all eleven modules of Red Alpha's Enterprise Specialist Training Programme, cohort 8, Singapore. Earlier: QA engineering (Razer, Dell), wealth planning (DBS), strategic alliances (Doxa), two founded ventures, and the go-to-market launch of CODE-X.
- Hands-on with pfSense, Snort, Suricata, Zeek, Nessus, Nipper, Cisco Packet Tracer (OSPF, EIGRP), Active Directory, PowerShell, Linux and Bash, Python, ESXi, TrueNAS, Zabbix, AWS, Terraform, Ansible, Docker and Kubernetes.
- CCNA 200-301 exam on 19 December 2026; PMI CPMAI targeted for mid 2027. Not open to new roles (under bond until January 2030).

## What the site is

A 16-bit fantasy chronicle of the training. Each module is a keep on a pixel-art map, each skill is a cleric's spell, and the character sheet is worked out from the modules actually completed.

- **Realm map:** 11 modules as keeps, each in its own colours and flying a banner for its topic (a penguin for Linux, a tick for Compliance, a cloud for Cloud), with a day and night cycle that follows Singapore time.
- **Character sheet:** D&D 5e layout for a level 10 cleric of the Knowledge Domain (expertise in Network Fundamentals and Routing and Switching; set in `DOMAIN` in `data/quests.js`). Ability scores and skills are calculated from the modules completed, never typed in; progress shows as realms cleared.
- **Spellbook:** every technical skill written as a cleric spell, with the real tool as its "arcane focus". Each card says what the spell does in battle, or marks it as utility magic used outside battle.
- **Skill checks:** d20 rolls against real operations scenarios, showing the odds.
- **Training grounds:** boss battles fought with the learned spells under D&D 5e rules (attack rolls against AC, saving throws, concentration, spell slots, Divine Intervention), balanced so a thoughtful player wins most fights and the later bosses push back. Each action is tagged offense, defense or utility, and skills from the boss's own realm are highlighted in yellow and are super effective (double effect), a 60-second subnetting challenge, and a firewall-rule defence game.
- **Terminal:** press `~` for a retro shell (`help`, `whoami`, `neofetch`, `cat cv.txt`, `ping joel`).
- **Cisco lab:** in the terminal, `lab` shows a router and switch topology with 11 challenges (`lab 3` for hints, `lab rogue` to plug in a rogue laptop). `ssh R1` or `ssh SW1` opens a simulated IOS CLI with abbreviations, `?` help, Tab completion, `show` filters and pings that really travel the model. A teaching lab, not real IOS.
- **CCNA cheat sheet:** free, unofficial CCNA 200-301 v1.1 study notes at [/ccna-cheat-sheet/](https://joelkoh91.github.io/ccna-cheat-sheet/), built by Jekyll from [`ccna-cheat-sheet.md`](ccna-cheat-sheet.md) with its own plain study layout ([`_layouts/guide.html`](_layouts/guide.html)), separate from the pixel-art theme. Recall answers are click-to-reveal, a contents sidebar follows your place, and printing shows every answer.
- **Achievements** (30, in six groups), an adventure log of recent commits, optional 8-bit sound effects, and optional original chiptune music: a looping map theme that crossfades into a battle loop during boss fights, plus a fanfare for achievements.

## Updating the quest log

Everything lives in [`data/quests.js`](data/quests.js).

1. Change a module's `st` to `"cleared"`, `"current"` or `"locked"`.
2. Commit with a message worth reading, such as `Clear Operating Systems: processes, memory, hooking`. It appears in the site's Adventure log.

The realm count, ability scores, skills, spells, bosses and skill-check odds all update from that one change. Joel's level is fixed at 10.

A keep's colours and banner are set in `REALMS` at the end of [`js/sprites.js`](js/sprites.js), keyed by the module's `id`. A new module without an entry there gets plain stone walls and a red banner until you add one.

### Lab write-ups ("scrolls")

Write-ups live in [`scrolls/`](scrolls/) as Markdown. To add a new one:

1. Copy an existing scroll, keeping the front matter, and write it. Never include real IPs, credentials or course material.
2. Set `scroll:true` on that module in `data/quests.js`, so the quest log links to it.

### Visitor counter

The footer shows a retro visitor counter once it is switched on. It uses [GoatCounter](https://www.goatcounter.com), which sets no cookies and collects no personal data.

1. Sign up at goatcounter.com and pick a code, for example `joelkoh91`.
2. In GoatCounter's settings, tick "Allow adding visitor counts on your website".
3. Put the code in `goatcounter:""` in `data/quests.js` and commit.

Visits are only counted on the live site, never on a local copy or preview. The Adventure log is cached in the visitor's browser for an hour to stay within GitHub's API limit.

## How it's built

Plain HTML, CSS and JavaScript, with no framework and no build step. GitHub Pages serves `index.html` as-is and builds only the scrolls with Jekyll. The pixel art is drawn in code: map sprites on a low-resolution canvas scaled up with crisp pixels, and UI sprites as SVG. The fonts are self-hosted (Jacquarda Bastarda 9, Pixelify Sans, VT323, and Press Start 2P for digits, all under the SIL Open Font License).

```
index.html          the page
css/style.css       styles and self-hosted fonts
data/quests.js      everything you edit: modules, skills, spells, encounters, contact
js/sprites.js       pixel art, the 9-slice window frames, and each realm's colours and banner
js/fx.js            achievements, sound, Singapore day and night
js/music.js         original chiptune scores, rendered in the browser into seamless loops
js/app.js           map, quest log, character sheet, spellbook, skill checks
js/rules.js         boss battle rules (D&D 5e, level 10 cleric): what each spell does, boss stats, boss turns
tools/sim_battles.js plays thousands of battles to check the balance: node tools/sim_battles.js
js/hearth.js        the animated tavern fireplace
js/bfx.js           battle effects for every spell, item and boss move
assets/sfx/         38 8-bit sound effects, made by tools/make_sfx.py
tools/make_sfx.py   rebuilds the sounds from scratch (needs numpy and ffmpeg)
js/games.js         boss battles, Subnet Sigils, Firewall Keep
js/ios.js           the simulated Cisco IOS router and switch: VLANs, trunks, router on a stick, OSPF, EIGRP,
                    static routes, DHCP, NAT/PAT, ACLs, port security, STP, SSH and IPv6, with 11 lab challenges
js/terminal.js      the retro shell
scrolls/            lab write-ups (Markdown, built by Jekyll)
ccna-cheat-sheet.md the CCNA study guide (built by Jekyll with _layouts/guide.html)
.github/workflows/  CI: JS syntax, HTML validation, link check, Lighthouse
```

Every push runs the **Quest checks** workflow: JavaScript syntax, HTML validation, an offline link check and a Lighthouse audit.

To preview it locally, run `python3 -m http.server` in this folder and open http://localhost:8000.
