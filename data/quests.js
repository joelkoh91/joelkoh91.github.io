/* ==========================================================================
   QUEST DATA — the only file you need to edit to update the site.
   Modules appear on the map in the order listed in M (a learning path:
   fundamentals, operating systems, scripting, routing, operations, security,
   automation, cloud). Move a whole block to reorder; spells and skills refer to
   modules by id, so nothing else needs changing.
   Change a module's st to "cleared", "current" or "locked" and commit:
   realm count, stats, skills, spells, bosses and odds all update from it.
   (Joel's level is fixed at 10; see js/app.js.)
   Set scroll:true on a module once its write-up in /scrolls/<id>.md is published.
   ========================================================================== */
const CONFIG={
  github:{user:"joelkoh91",repo:"joelkoh91.github.io"},   /* powers the Adventure log */
  contact:{email:"joelkoh91@gmail.com",linkedin:"https://www.linkedin.com/in/kohjoel/",guestbook:""},
  site:"https://joelkoh91.github.io",
  goatcounter:"joelkoh91",               /* GoatCounter code for the visitor counter */
  ccna:{date:"2026-12-19",result:""},    /* set result:"passed" after the exam to claim the legendary drop */
  cpmai:"mid 2027",                      /* target for PMI CPMAI */
  seeking:"Not open to new roles: under bond until January 2030."
};
const M=[
{id:"net-basics",scroll:true,s:"Net basics",z:"The Five-Layer Tower",c:"Enterprise Network Fundamentals",d:"26 to 30 Oct 2026",st:"cleared",boss:"the Packet Phantom",g:{STR:2,INT:1},
 t:"How traffic moves layer by layer, how firewalls stop it, how attackers try to slip past them, and how Windows networks hang together.",
 q:["Five-layer model","Data link and Ethernet","Network layer and IP","TCP and UDP","HTTP and email","Network architecture","Virtual machines","Firewalls","Bypassing firewalls","Windows registry","Windows networking","Active Directory","WMI"],
 bm:[["Packet Loss","drops one packet in five"],["Spoofed Header","lies about where it came from"]]},
{id:"linux",scroll:true,s:"Linux",z:"The Penguin Highlands",c:"Linux Infra",d:"From 5 Oct 2026",st:"cleared",boss:"the Permission-Denied Ogre",g:{CON:2,DEX:1},
 t:"Ubuntu administration from the shell: files and permissions, users, Bash scripts, and reading system and network logs.",
 q:["CLI basics","Linux files","Editors","User management","User settings","Bash scripting","Logs","Network logs","Advanced"],
 bm:[["Permission Denied","slams the door: chmod 000"],["Fork Bomb","spawns copies of itself"]]},
{id:"python",scroll:true,s:"Python",z:"The Serpent's Library",c:"Scripting Basics",d:"12 to 16 Oct 2026",st:"cleared",boss:"the Infinite Loop Serpent",g:{DEX:2},
 t:"Python from first print to object-oriented code, with regex, generators and debugging. Side quests: Exploding Spaceships, Project AlphaGate, Logpuzzle and Snake.",
 q:["Conditions and loops","Functions","Strings","Lists and tuples","Dictionaries","Files","Modules","Regular expressions","List comprehensions","Exceptions","Iterators and generators","Magic methods","OOP","PyCharm debugging"],
 bm:[["IndentationError","twists the scroll's whitespace"],["Infinite Loop","coils tighter and tighter"]]},
{id:"windows",scroll:true,s:"Windows",z:"The Domain Citadel",c:"System Administrator for Windows",d:"From 19 Oct 2026",st:"cleared",boss:"the Group Policy Lich",g:{CON:2,INT:1},
 t:"Running a Windows domain: Active Directory users and groups, Group Policy, file services, PowerShell, backup and recovery.",
 q:["Active Directory","Domain and networking","User and group management","File services","Security and Group Policy","PowerShell administration","Backup and recovery","Disk partitioning"],
 bm:[["Policy Conflict","casts two GPOs that disagree"],["Locked Account","freezes a user at the gate"]]},
{id:"os",scroll:true,s:"OS",z:"The Kernel Depths",c:"Operating Systems",d:"",st:"cleared",boss:"the Deadlock Twins",g:{CON:1,INT:1},
 t:"How Windows works underneath: processes, threads, memory and IPC, and how hooking and injection abuse them.",
 q:["CPU architecture","OS API","Processes and handles","Threads and scheduling","Memory management","Linking and loading","Windows security","Synchronization","IPC","Hooking and injection"],
 bm:[["Deadlock","holds the lock you need"],["DLL Injection","hides inside a trusted process"]]},
{id:"cisco",scroll:true,s:"Cisco",z:"Router's Reach",c:"Cisco Networking",d:"From Nov 2026",st:"cleared",boss:"the OSPF Wyrm",g:{STR:2},
 t:"Building and configuring Cisco networks in Packet Tracer, from switching to dynamic routing with OSPF and EIGRP.",
 q:["Packet Tracer","Networking","Advanced routing","OSPF","EIGRP"],
 bm:[["Routing Loop","sends packets round in circles"],["Hello Timer Mismatch","breaks the adjacency"]]},
{id:"troubleshooting",scroll:false,s:"Troubleshoot",z:"The Broken Bridge Caves",c:"Network Troubleshooting",d:"",st:"cleared",boss:"the DNS Gremlin (it's always DNS)",g:{STR:1,CON:1},
 t:"Bottom-up fault finding, from cables and switching to routing and DNS, plus fixing drivers, resources and share permissions.",
 q:["Layer 1","Layers 2 and 3","DNS","Resource issues","Driver reinstallation","File-sharing permissions"],
 bm:[["NXDOMAIN","makes the name vanish"],["Stale Cache","serves yesterday's answer"]]},
{id:"compliance",scroll:true,s:"Compliance",z:"The Hall of Audits",c:"Network Device Compliance",d:"From 2 Nov 2026",st:"cleared",boss:"the Benchmark Golem",g:{INT:2},
 t:"Auditing devices against CIS Benchmarks, scanning with Nessus, reviewing configs with Nipper, and managing endpoints at scale.",
 q:["CIS benchmarking","Nessus","Nipper","Database usage and compliance","Microsoft Endpoint Configuration Manager"],
 bm:[["Benchmark Fail","marks forty controls red"],["Audit Finding","demands evidence by Friday"]]},
{id:"enterprise",scroll:true,s:"Enterprise",z:"The Iron Bastion",c:"Present and Modern Day Enterprise",d:"From 30 Nov 2026",st:"cleared",boss:"the Alert Swarm",g:{INT:2,CON:1,STR:1},
 t:"Standing up a modern stack: pfSense firewalls with failover, AWS load balancing and CloudFront, Snort and Suricata rules, ESXi and TrueNAS, RAID, Zeek and Zabbix.",
 q:["Advanced networks","Load balancing","Firewall","Snort","Network storage","Virtualisation","RAID","Endpoint security","Zeek","Zabbix"],
 bm:[["Alert Storm","floods the console with noise"],["False Positive","cries wolf at the gate"]]},
{id:"automation",scroll:false,s:"Automation",z:"The Clockwork Forge",c:"Enterprise Scripting and Automation",d:"",st:"cleared",boss:"the Config-Drift Djinn",g:{DEX:2,CON:1},
 t:"Infrastructure as code and configuration management with Terraform, Puppet and Ansible, plus remote Windows control over WinRM.",
 q:["Terraform","Puppet","Ansible","WinRM"],
 bm:[["Config Drift","quietly changes one setting"],["State Lock","claims the state file"]]},
{id:"cloud",scroll:true,s:"Cloud",z:"The Sky Fortress",c:"Cloud System Compliance",d:"",st:"cleared",boss:"the Open-Bucket Kraken",g:{CON:1,DEX:1,INT:1},
 t:"Cloud and containers with a compliance lens: AWS, Docker, Kubernetes and Terraform.",
 q:["AWS","Docker","Kubernetes","Terraform"],
 bm:[["Public Bucket","spills secrets to the sea"],["Crash Loop","restarts a pod forever"]]}
];
const ST={"cleared":"Cleared","current":"Quest underway","locked":"Shrouded in fog"};
const AB=[["STR","Strength","Networking"],["DEX","Dexterity","Scripting and automation"],["CON","Constitution","Systems and infrastructure"],["INT","Intelligence","Security and compliance"],["WIS","Wisdom","Leadership and judgement"],["CHA","Charisma","Partners and stakeholders"]];
const BG={"WIS":[["PMP",2],["MBA (Yonsei)",1],["CSM and ICAgile",1],["Projects led in QA, fintech and ventures",2]],"CHA":[["Alliances at Doxa",2],["Wealth planning at DBS",2],["Two founded ventures",1]]};
const SAVES=["WIS","CHA"];
/* Joel's divine domain: the Knowledge Domain (D&D 5e). Blessings of Knowledge gives expertise in two lore skills. */
const DOMAIN={name:"Knowledge",expertise:["Network Fundamentals","Routing and Switching"],languages:["Python","Cisco IOS"]};
/* skill: name, ability, source (module id, list of ids, or "bg"), background level: 1 proficient, 2 expertise, .5 training now */
const SK=[
["Network Fundamentals","STR","net-basics"],
["Routing and Switching","STR","cisco"],
["Python","DEX","python"],
["Bash and PowerShell","DEX",["linux","windows"]],
["Infrastructure as Code","DEX","automation"],
["Linux Administration","CON","linux"],
["Windows Server and AD","CON","windows"],
["Virtualisation and Storage","CON","enterprise"],
["Cloud and Containers","CON","cloud"],
["Firewalls and IDS","INT",["net-basics","enterprise"]],
["Compliance Auditing","INT","compliance"],
["OS Internals","INT","os"],
["Troubleshooting","WIS","troubleshooting"],
["Project Management","WIS","bg",2],
["Risk Management","WIS","bg",2],
["Agile and Scrum","WIS","bg",1],
["AI Project Management (CPMAI)","WIS","bg",0.5],
["Stakeholder Management","CHA","bg",2],
["Partnerships and Negotiation","CHA","bg",1],
["Client Advisory","CHA","bg",1]
];
/* spell: name, level, school, casting time, range, components, duration, text, arcane focus, source (module id; -1 earlier career; -2 studying now) */
const SP=[
["Guidance of the Shell",0,"Divination","1 action","Any terminal","V, S","Concentration, 1 minute","Lay a hand on a server and whisper in Bash. Files, users and permissions answer, and scripts carry out the work while you sleep.","Ubuntu, Bash","linux"],
["Thaumaturgy: Subnet Sight",0,"Transmutation","1 bonus action","Sight","V","Instantaneous","Glance at an address and its mask, and the network, broadcast address and usable hosts glow before you.","The five-layer model","net-basics"],
["Spare the Dying Link",0,"Necromancy","1 action","Touch","V, S","Instantaneous","Stabilise a failing connection by working up the layers, from link lights to DNS. The cause is usually DNS.","Built-in diagnostic tools","troubleshooting"],
["Toll the Dead: End Task",0,"Necromancy","1 action","One process","V, S","Instantaneous","Ring a dim bell over a hung process. It answers to TerminateProcess, and a process already failing goes down harder.","Win32 API, Process Explorer","os"],
["Command: Serpent Script",1,"Enchantment","1 action","Self","V, S, M (a .py scroll)","Until dismissed","Speak one word and a Python script obeys: parse the logs, rename a thousand files, hunt a pattern with regular expressions.","Python, PyCharm","python"],
["Shield of Faith: Group Policy",1,"Abjuration","1 bonus action","The whole domain","V, S, M (a written policy)","Until dispelled","Bless every machine in the domain with the same protections: passwords, drives, software and lockouts.","Active Directory, PowerShell","windows"],
["Guiding Bolt: Vulnerability Scan",1,"Evocation","1 action","30 devices","V, S","1 round","A bolt of light finds the flaw on every device that strays from the CIS Benchmarks. Nessus names it, Nipper reads the config aloud, and the next strike lands true.","Nessus, Nipper, CIS Benchmarks","compliance"],
["Augury of the Thinking Engine",2,"Divination","1 workshop (ritual)","One AI initiative","V, S, M (clean data)","Six phases","Ask whether an AI quest will bring weal or woe, then guide it from business and data understanding through modelling and evaluation into production.","PMI CPMAI",-2],
["Locate Route: Shortest Path First",2,"Divination","1 action","Every router you touch","V, S","Permanent","Routers learn the land and share it, sending each packet down the swiftest road and around any fallen bridge.","Cisco IOS, OSPF, EIGRP","cisco"],
["Cure Wounds: Backup and Recovery",1,"Evocation","1 action","Touch","V, S","Instantaneous","Lay hands on a server that fell in the night and close its wounds from a tested backup, exactly as it was before the disaster.","Windows backup and recovery","windows"],
["Glyph of Warding: Default Deny",3,"Abjuration","1 hour","The border","V, S, M (two firewalls)","Until dispelled","Inscribe a ward along the border. Nothing passes unless a rule names it, and if one firewall falls its twin takes over.","pfSense with failover","enterprise"],
["Spirit Guardians: Intrusion Sight",3,"Conjuration","1 action","The whole wire","V, S, M (a sensor)","Concentration, 10 minutes","Spectral sentries watch every packet for known evil. Snort and Suricata strike; Zeek writes down all that passes.","Snort, Suricata, Zeek","enterprise"],
["Death Ward: Failover",4,"Abjuration","1 action","The realm","V, S","8 hours","When one host falls, another takes the load. The first blow that should bring the service down leaves it standing, with requests spread across many hosts and cached at the edge.","AWS load balancers, CloudFront, failover","enterprise"],
["Stone Shape: Pocket Realm",4,"Transmutation","1 hour","One host","V, S, M (ample RAM)","Permanent","Shape one machine into many: ESXi hosts nested in VMware Workstation, TrueNAS vaults mirrored with RAID, Zabbix watching the walls.","ESXi, TrueNAS, Zabbix","enterprise"],
["Divination: The Kernel's Weave",4,"Divination","1 action","One process","V, S","Concentration","See the threads, handles and memory of any process, and expose the hooks and injections where dark mages hide.","Windows internals","os"],
["Hallow: Infrastructure as Code",5,"Evocation","24 hours","Any datacentre","V, S, M (a state file)","Until dispelled","Consecrate the ground so every server, network and firewall within rises exactly as written, and stays that way.","Terraform, Ansible, Puppet","automation"],
["Insect Plague: Pod Swarm",5,"Conjuration","1 action","Any cluster","V, S, M (a container image)","Concentration, 10 minutes","Call a swarm from the cloud planes: apps packed into crates that run the same everywhere, herded a thousand at a time, biting anything in the way.","Docker, Kubernetes, AWS","cloud"],
["Turn Undead: Zombie Processes",9,"Channel Divinity","1 action","30 ft","V, S","1 minute","Raise your holy symbol and zombie processes, orphaned VMs and stale accounts flee the system or are destroyed outright.","Linux process and user management","linux"],
["Knowledge of the Ages: Read the RFC",9,"Channel Divinity","1 action","Self","V, S","10 minutes","Draw on the lore of the ages and gain proficiency with any skill or tool for ten minutes: an unfamiliar vendor's CLI, a protocol never met before. The RFCs and the man pages answer.","RFCs, vendor documentation, man pages","net-basics"],
["Read Thoughts: Packet Capture",9,"Channel Divinity","1 action","60 ft","V, S","1 minute","Read the surface thoughts of whatever crosses the wire. Every handshake, query and retry lies open, and you know what the network will try next.","Wireshark, tcpdump","troubleshooting"],
["Blessings of Knowledge",9,"Domain feature","Always on","Self","None","Permanent","Expertise in Network Fundamentals and Routing and Switching, and two extra tongues: Python and Cisco IOS.","CCNA study, Packet Tracer","cisco"],
["Potent Spellcasting",9,"Domain feature","Always on","Self","None","Permanent","Add your Wisdom modifier to the damage of every cleric cantrip, so Toll the Dead tolls louder.","Win32 API, Process Explorer","os"],
["Inspire the Party",9,"Background feature","1 meeting","Everyone in earshot","V","Until the next milestone","Align engineers, executives and partners behind one plan. Each ally adds a d6 to their next deadline.","Stakeholder maps",-1],
["Contingency Plan",9,"Background feature","1 risk workshop","The project","V, M (a risk register)","The whole project","Prepared in advance against named risks. When one strikes, the planned response fires before panic does.","PMP risk management",-1],
["Ritual of the Sprint",9,"Background feature","15 minutes (ritual)","The team","V","Two weeks","Every fortnight the party gathers, reviews what it learned and adapts the plan.","Scrum (CSM)",-1],
["Blessing of Alliance",9,"Background feature","1 long negotiation","One bank, card network or agency","V, S","Contract term","Bind a powerful ally to a shared quest, as with the OCBC partnership, the JTC deep-tier financing pilot and a Visa virtual card sponsorship.","MBA, alliance management",-1]
];
/* skill-check encounters: title, skill, DC, success tale, failure tale */
const ENC=[
["A rogue packet slips past the gate","Firewalls and IDS",15,"He writes a Snort and Suricata rule for the signature, replays captured traffic to prove it fires, tunes away the false positives, and lets Zeek keep the record.","The alert never fires. He replays the capture, finds the rule matched the wrong port, and fixes it. Rules are written twice."],
["The townsfolk cannot reach the file share","Troubleshooting",12,"He works bottom-up: link lights, IP and gateway, DNS resolution, then share and NTFS permissions. It was DNS.","He checks the share for an hour before checking DNS. It was DNS."],
["Two branch keeps cannot find each other","Routing and Switching",14,"He checks OSPF neighbours and areas, confirms the routes in the table, and fixes the mismatched hello timer.","The routes look perfect. Then he notices the cable is in the wrong port. Layer 1, always first."],
["The auditors arrive at dawn","Compliance Auditing",13,"He runs CIS Benchmark checks, scans with Nessus, reads the configs with Nipper, and hands over a prioritised remediation list before breakfast.","Nessus finds forty issues. He sorts them by risk and fixes the critical five first, which is what the auditors wanted anyway."],
["The project is late and the council is restless","Project Management",16,"He re-baselines the scope, names each risk with an owner and a date, and gives every stakeholder the one update they need.","The council wants a miracle. He offers a smaller, earlier release instead, which is the miracle."],
["The king wants an AI oracle by spring","AI Project Management (CPMAI)",15,"He starts with business understanding: what decision the oracle serves, what data exists, and whether a simpler spell would do. The scope survives the council.","He catches himself choosing a model before checking the data. Back to phase two; CPMAI exists for exactly this."],
["Twenty new servers are needed by Friday","Infrastructure as Code",18,"He writes one Terraform module and an Ansible playbook. By Friday all twenty are standing, identical, and in version control.","One server drifts from the rest. He finds the hand-edited setting, folds it back into the playbook and runs it again."]
];
const FLOORS=[["Network Fundamentals",20,"the Subnet Hydra","Subnetting, IPv4 and IPv6, cabling, switching concepts"],["Network Access",20,"the Spanning-Tree Serpent","VLANs, trunking, STP, wireless"],["IP Connectivity",25,"the OSPF Wyrm","Routing tables, static routes, OSPF"],["IP Services",10,"the NAT Mimic","NAT, DHCP, DNS, NTP, SNMP"],["Security Fundamentals",15,"the ACL Gatekeeper","ACLs, port security, VPNs, wireless security"],["Automation and Programmability",10,"the REST Golem","Controllers, REST APIs, JSON, config tools"]];
/* earlier career, oldest first: [chapter title, role and company, dates, loot carried forward] */
const CAMPS=[
["The First Founding","Founder, The Listed (mobile app)","Apr 2014 – Aug 2016","Led 5 developers through 24 monthly sprints to launch on iOS and Android; turned user needs into a prioritised roadmap"],
["The Release Gauntlet","Software QA Engineer, Razer","Aug 2019 – Nov 2021","Designed 20+ test suites for bimonthly releases and hotfixes; defect detection effectiveness above 90%; Windows certification"],
["The Supplier Wars","Project Quality Engineer, Dell Technologies","Nov 2021 – Oct 2022","Power BI defect analytics across 20+ SKUs; oversight of 5 suppliers in China and Vietnam; started the Rapid Response Team escalation model; three Winning Together Awards"],
["The Merchant's Road","Founder, Tanukie (e-commerce)","Apr 2023 – Dec 2024","Built and scaled a Shopify and Shopee store of 3,000+ SKUs; Agile delivery for fast pivots"],
["The Treasury","Wealth Planning Manager, DBS Bank","Jan 2025 – Oct 2025","Structured financial planning for a portfolio of 100+ clients"],
["The Alliance War","Strategic Alliance Manager, Doxa Holdings International","Nov 2025 – Feb 2026","10+ partnerships across government agencies, companies and banks, including a deep-tier financing pilot for construction projects"],
["The Launch of CODE-X","CODE-X Business Project Lead, I AM LOGOS (part-time)","Nov 2025 – Sep 2026","Steered a 10+ person go-to-market across marketing, PR and community; launched on Google Play and the App Store in August 2026"]
];

/* ---- derived lookups: no need to edit below this line ---- */
const SLUGS=M.map(m=>m.id),BOSSMOVES=M.map(m=>m.bm);
const _ix=r=>Array.isArray(r)?r.map(_ix):(typeof r==="string"&&r!=="bg"?SLUGS.indexOf(r):r);
SK.forEach(s=>{s[2]=_ix(s[2])});SP.forEach(s=>{s[9]=_ix(s[9])});
