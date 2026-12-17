# Codegeist 2026 Forge App

Repository for the Atlassian Codegeist 2026 hackathon (`https://codegeist2026.devpost.com/`).

NEXUS is a Jira app for requirement traceability and human review. It finds Jira requirements, shows linked delivery work, flags timestamp-based review signals, and records reviewer decisions with a reason on the source issue. The current build does not inspect code or Bitbucket pull requests.

**Elevator pitch:** Trace every requirement to evidence. Ship with confidence.

Devpost thumbnail: [assets/devpost/nexus-cover.png](assets/devpost/nexus-cover.png) (3:2 PNG).

## Product Promise

NEXUS helps teams inspect Jira requirement-to-work links, see missing relationships, and record a human decision with its reason.

## Working Workflow

1. Add the `nexus-requirement` label to Jira requirement issues.
2. Link each requirement to its delivery issues in Jira.
3. Open **Apps > NEXUS** to inspect linked work, missing links, and timestamp-based review signals.
4. Record a human decision and reason on a requirement. NEXUS stores up to 20 decisions, timestamps, and reviewer account IDs in a Jira issue property.
5. Open the source issues and review history in Jira. Jira permissions control access.

## Product Boundaries

- Jira is the project and workflow home.
- Confluence, Bitbucket, and JSM are connected evidence sources, added only where they support the demonstrated workflow.
- Rovo and Atlassian MCP are interaction surfaces for the same evidence and actions, not separate products.
- Non-Atlassian users can understand shared project evidence and contribute through connected tools; standalone identity and project hosting are out of scope for the Forge submission.
- AI may suggest evidence links or gaps. NEXUS must show source evidence and preserve human review; it must not claim code correctness from issue text alone.

## Competition Focus

Build one polished, judge-installable Forge workflow before expanding integrations. The demo shows live Jira requirements, linked work, a missing-link signal, a changed-requirement signal, and a saved human decision. See [docs/DESIGN.md](docs/DESIGN.md) for the product plan.

## Submission Plan

- **Category:** Apps for Software Teams.
- **Demo:** Public YouTube video under five minutes showing the working workflow end to end.
- **Judge access:** Forge installation link with clear setup and test instructions.
- **Install NEXUS:** [Open the Jira Cloud installation page](https://developer.atlassian.com/console/install/45fc02eb-9f48-45e9-9847-2920dae717b1?signature=AYABeHG5%2FS9jvgOl2accBCKBx0EAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucByZzfVs0pxRzHMLiaLnUG5QAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDENHCd%2By1OIfliWjfgIBEIA7sX7EZrGOl%2BturzbMxykl2Ku%2Fz8GNo8%2BUXCKoNkzAXAC%2BhjmYEtBaxUa6FchM7cAHUjaPptATk5AAafgAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgFg23A8a%2F6KR1zu9nd2SThLAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMLBArhP60KC%2BIcEo9AgEQgDtS0QtHWpp23ZT5jcin03zf72C8O6n2YJt1SHtt%2BzGMiATEqpLqfCTsv1v8ZCfuCmoQraQR0rpCU2XbngAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEAXRV4p6gecmj6ngkHjDZz6sAAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAzvrQZopfGd%2BDuxAAACARCAOxfGFxybrQI2zog4FtxZMGqD9rU%2BKTZxOVZnxj8KzYhxYc6qde8VtNcsij9AG0zv2%2Fsuf1LNI0l%2FubgcAgAAAAAMAAAQAAAAAAAAAAAAAAAAAN6wvyb%2Bf2IjNlHi2C8h%2FaD%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADIJbDXeCaM%2F1nYr5zmH%2Bu%2BwMwde2KLzdu6vLA85DSlhYWKbu6hJ8JfoPTAMCTGNlVFXm27vAFDDVXo1xtL23N%2FHxv8%3D&product=jira)
- **Potential bonus:** Best Agents or Best app with Atlassian MCP only after the corresponding Forge module works in the judge-ready build.
- **Judging focus:** Working non-trivial implementation, coherent design, specific impact, differentiated idea, and clear presentation.

## Hackathon Rules & Constraints

- **Theme:** "Build with context. Ship with confidence."
- **Deadline:** Dec 22, 2026 at 12:00 PM PT (Dec 23, 2026 at 03:00 WIB)
- **Judging:** Jan 5 - Feb 3, 2027
- **Categories (pick one):** Apps for Software Teams, Apps for Business Teams, Apps for Specialized Industries
- **Bonus categories ($1,500 each):**
  - Best Agents: uses `rovo:agent`, `rovo:agentConnector`, or reusable `rovo:skill` / `rovo:action`
  - Best app with Atlassian MCP: exposes tools via `rovo:mcp` (can pair with `skill.md`)
  - Best Teamwork Graph integration: ingests or queries data via the Teamwork Graph API
  - Best Marketplace published app: published listing or active review ticket
- **Deliverables:** working Forge installation link, public YouTube demo video under 5 minutes, and English documentation/testing instructions.
- **Note on LLMs:** Forge LLMs API is paid with no free hackathon credits. Use Rovo modules (`rovo:agent`, `rovo:mcp`) for AI features instead.

## Architecture Notes

- **Platform:** Atlassian Forge (`nodejs26.x`, app ID registered in [manifest.yml](manifest.yml)).
- **UI:** React via Forge UI Kit (`@forge/react`) or Custom UI (`@forge/bridge`). Follow [AGENTS.md](AGENTS.md) if using UI Kit (only `@forge/react` components, use `DynamicTable` instead of `Table`, never `@forge/ui`).
- **Current Jira integration:** The global page reads Jira as the signed-in user. It requests `read:jira-work` to find and display issues, and `write:jira-work` to save reviewer decisions to the selected issue.
- **Current requirement flow:** The 50 latest issues labeled `nexus-requirement` load from Jira. Linked delivery issues, missing links, and requirement changes more than one minute later than linked work appear with source links. Decisions are human review records; they do not clear signals or verify code.
- **Future data and storage:** Add each Atlassian integration and Forge storage only when the end-to-end demo needs it. Prefer `.asUser()` for product APIs and keep scopes minimal.
- Avoid external fetch egress unless required so the app keeps "Runs on Atlassian" status and does not depend on external servers during judging.

## Project Files

- [AGENTS.md](AGENTS.md) - Forge development rules and UI Kit component constraints
- [manifest.yml](manifest.yml) - App ID, runtime config, modules, and permission scopes
- [src/frontend/index.jsx](src/frontend/index.jsx) - NEXUS Jira global page
- [docs/JUDGE-GUIDE.md](docs/JUDGE-GUIDE.md) - Judge setup and test steps
- [docs/DEVPOST-SUBMISSION.md](docs/DEVPOST-SUBMISSION.md) - English submission draft
- [docs/DEMO-SCRIPT.md](docs/DEMO-SCRIPT.md) - Under-five-minute video plan
- [docs/PRIVACY.md](docs/PRIVACY.md) - Jira data and reviewer history handling
- [docs/TERMS.md](docs/TERMS.md) - Evaluation terms and product boundaries
- [.gitignore](.gitignore) - Ignores `node_modules/`, `.idea/`, `/.forge/`, `.env`, and `.env.*`

## Local Setup

Requires Node.js (v22.23.4+, v24.22.1+, or v26.12.1+) and `@forge/cli`.

```powershell
forge login
forge lint
forge deploy --non-interactive -e development
forge install --non-interactive --site <site>.atlassian.net --product jira --environment development
forge tunnel
```

Use `forge install --upgrade` after changing scopes or permissions in `manifest.yml`.

Logo-focused Devpost thumbnail: [assets/devpost/nexus-logo-simple.png](assets/devpost/nexus-logo-simple.png).

