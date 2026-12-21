# NEXUS — Requirement Trace for Jira

## Elevator pitch

Know what still passes when Jira requirements change. Trace criteria, link tasks, catch stale evidence, and get AI review advice before sign-off.

## Category

Apps for Software Teams

*(Bonus prizes: none claimed unless a Marketplace listing or review ticket is added.)*

## Project story

```markdown
## Inspiration

A report export passed review yesterday. Today the requirement changes from “include a date” to “include a UTC timestamp.” The implementation ticket still says Done. Which part of yesterday's review can the team trust?

## What NEXUS does

NEXUS gives software teams requirement-to-evidence traceability directly inside Jira. Create a requirement or track an existing Jira issue, link delivery work, write acceptance criteria and record what you observed for each criterion.

In the export example, the project filter still keeps its current evidence while the timestamp criterion moves to **Recheck**. Coverage drops from 2 of 2 to 1 of 2, the earlier decision stays in **Sign-off history**, and verification is locked until the updated criterion has fresh evidence and linked work is Done.

NEXUS also uses Atlassian Forge's built-in LLM (`@forge/llm`, Claude) as an advisory reviewer:

- **AI review of delivery work**: compares up to 12 linked tasks (in batches of 4) against the requirement and its acceptance criteria, labeling each task **Aligned**, **Needs check** or **Missing coverage** with gaps and one thing to verify.
- **AI check of evidence**: evaluates each human-written note against the criterion and linked task (**Supports this**, **Weak evidence** or **Unclear**) with a suggested fix. Reviewers can rewrite the note or select **AI is wrong** to add context and recheck.
- **Assistant chats & status queues**: a requirements-grounded assistant synced across tabs and devices to the user's Jira account, plus customizable status queues to slice requirements by trace step, Jira status and assignee.

Each person chooses a role when they first open NEXUS, so the team can see who writes requirements, delivers, tests and reviews. Jira admins can add and delete roles.

The AI never writes evidence, reads repositories, follows external links or approves a requirement. A human always records the final verification decision.

## How we built it

NEXUS runs on Atlassian Forge using a Jira global page with **Forge Custom UI** (React 18, Vite, `@forge/bridge`), a **Forge Resolver** backend (`@forge/resolver`) for the AI features and roles, and the native **Forge LLM** module (`@forge/llm`, `claude-sonnet-5-5`).

- Jira REST APIs run via `@forge/bridge` as the signed-in user with minimal scopes (`read:jira-work`, `read:jira-user`, `write:jira-work`, plus `storage:app` for roles). No external backend, database or API key is required.
- Forge storage (`@forge/kvs`) keeps the shared role list and each person's choice. The resolver checks the Jira admin permission before a role is added or deleted.
- Jira issue properties store criteria, current evidence and sign-off history (up to 20 recent decisions). Jira user properties store each person's chats and status queues. Each evidence record stores a fingerprint of the criterion, requirement content and linked task at the time it was written.
- A prompt-injection guard (`src/llm.js`) blocks suspicious assistant questions before they reach the model. Jira text is sent as escaped data, and a result is flagged when the guard finds suspicious text in it. Schema validation and allowlists constrain every model reply.

## Challenges and lessons

A Jira update can mean many things, and AI output can be wrong or manipulated by untrusted issue text. We learned to separate automated change signals and AI advice from human sign-off. Fingerprints decide when evidence becomes outdated; the AI only advises with strict JSON validation and injection checks; verification is offered only when every criterion has current evidence and every linked task is Done.

## What's next

We want to inspect pull request metadata and test results directly from Bitbucket, add optional Jira workflow validators so requirements cannot bypass verification, and keep expanding evaluation coverage for advisory reviews.
```

## Built with

Atlassian Forge, Jira Cloud, Forge Custom UI, Forge Bridge, Forge Resolver, Forge LLM (`@forge/llm`, Claude), Forge storage, Jira REST API, React, Vite, JavaScript

## Demo video

- Public YouTube link (< 5 min): _Add before submitting on Devpost._

## Access

- [Production installation](https://developer.atlassian.com/console/install/45fc02eb-9f48-45e9-9847-2920dae717b1?signature=AYABeHG5%2FS9jvgOl2accBCKBx0EAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucByZzfVs0pxRzHMLiaLnUG5QAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDENHCd%2By1OIfliWjfgIBEIA7sX7EZrGOl%2BturzbMxykl2Ku%2Fz8GNo8%2BUXCKoNkzAXAC%2BhjmYEtBaxUa6FchM7cAHUjaPptATk5AAafgAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgFg23A8a%2F6KR1zu9nd2SThLAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMLBArhP60KC%2BIcEo9AgEQgDtS0QtHWpp23ZT5jcin03zf72C8O6n2YJt1SHtt%2BzGMiATEqpLqfCTsv1v8ZCfuCmoQraQR0rpCU2XbngAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEAXRV4p6gecmj6ngkHjDZz6sAAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAzvrQZopfGd%2BDuxAAACARCAOxfGFxybrQI2zog4FtxZMGqD9rU%2BKTZxOVZnxj8KzYhxYc6qde8VtNcsij9AG0zv2%2Fsuf1LNI0l%2FubgcAgAAAAAMAAAQAAAAAAAAAAAAAAAAAN6wvyb%2Bf2IjNlHi2C8h%2FaD%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADIJbDXeCaM%2F1nYr5zmH%2Bu%2BwMwde2KLzdu6vLA85DSlhYWKbu6hJ8JfoPTAMCTGNlVFXm27vAFDDVXo1xtL23N%2FHxv8%3D&product=jira)
- [Source](https://github.com/theepar/codegeist2026)
- [Judge walkthrough](https://github.com/theepar/codegeist2026/blob/main/docs/JUDGE-GUIDE.md)
- [Devpost 3:2 thumbnail PNG (2400x1600)](../assets/devpost/nexus-thumbnail-2400x1600.png)
- [Devpost 3:2 thumbnail PNG (1200x800)](../assets/devpost/nexus-thumbnail-1200x800.png)
- [Devpost 3:2 thumbnail JPG (2400x1600)](../assets/devpost/nexus-thumbnail-2400x1600.jpg)
- [Devpost 3:2 thumbnail JPG (1200x800)](../assets/devpost/nexus-thumbnail-1200x800.jpg)
- [4K UHD 16:9 cover](../assets/devpost/nexus-cover-3840x2160.webp)
- [1080p Full HD 16:9 cover](../assets/devpost/nexus-cover-1920x1080.png)
- [Scalable SVG thumbnail master](../assets/devpost/nexus-thumbnail.svg)
- [Multi-resolution N logo pack](../assets/brand)

## Technology and track

NEXUS runs on Atlassian Forge with a Jira global page built in **Forge Custom UI** (React + Vite + `@forge/bridge`), a **Forge Resolver** backend (`@forge/resolver`) and the native **Forge LLM** module (`@forge/llm`, Claude). Jira Cloud supplies projects, requirements, linked delivery issues and workflow transitions. Issue properties keep acceptance criteria, evidence and sign-off history on each requirement, with all Jira requests scoped to the signed-in user.

Software teams often review work that finished before the final acceptance criteria settled. NEXUS shows reviewers which results still hold, flags gaps and weak evidence with advisory AI, and identifies the exact checks to repeat.

The current build targets the **Apps for Software Teams** category. Ensure the public YouTube demo video (< 5 minutes) and production deployment match the documented workflow before submission.
