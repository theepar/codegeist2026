<div align="center">

<img src="assets/brand/nexus-logo-256.png" width="88" alt="NEXUS logo">

# NEXUS

**A Jira task can say Done while its sign-off is out of date. NEXUS shows which ones still hold.**

[Install on Jira Cloud][install] · [Demo video][video] · [Judge walkthrough](docs/JUDGE-GUIDE.md) · [Project story](docs/DEVPOST-SUBMISSION.md)

</div>

![A criterion changes from a date to a UTC timestamp. The first criterion stays Current and the second one turns to Recheck.](docs/design-system/recheck.gif)

*One line of a verified requirement changes. Only the evidence for that line needs another check. Recorded in NEXUS on Jira Cloud with sample data.*

## Demo video

[![Watch the 4-minute NEXUS demo](docs/design-system/demo-video.jpg)][video]

*4 minutes, English, with captions. The link downloads an MP4 (52 MB).*

## The problem it solves

A status shows that work was finished. It does not show that the result still matches the requirement. When a requirement changes after sign-off, teams either test everything again or ship without checking.

NEXUS runs inside Jira and links each acceptance criterion to a delivery task and to the result a tester observed. When something changes, it tells you exactly what to check again:

1. A CSV export is verified. Both criteria have current evidence, so coverage is **2 of 2**.
2. The second criterion changes from a date to a UTC timestamp.
3. The project filter evidence stays **Current**. The date evidence moves to **Recheck** and coverage falls to **1 of 2**, even though the Jira task still says Done.
4. A tester repeats that one check, selects **Replace evidence**, and a reviewer records a new decision. The earlier one stays in **Sign-off history**.

![NEXUS Release overview showing requirement progress, review queues, and recent decisions](docs/design-system/release-overview.png)

*Release overview: what is ready, what is not, and what needs attention.*

## What teams can do

![Map from requirements through criteria and tasks to pull requests, with one path lit up](docs/design-system/map.png)

*The map shows what a change reaches. Orange means the evidence needs another check.*

### Track and sign off

| Feature | What it does |
| --- | --- |
| Release overview | See delivery progress, criteria coverage, open work, and recent sign-off decisions within the selected Jira scope. |
| Map | Follow each requirement to its criteria, tasks and pull requests as a graph. Point at a box to light up everything it reaches, and see which tasks serve more than one requirement. Find it under **Requirements > Map** and in the **Map** tab of a requirement. |
| Pull requests | Delivery tasks show their linked pull requests from Teamwork Graph, such as GitHub or Bitbucket. The AI review flags a Done task whose pull request is still open. |
| Status queues | Save personal filters by trace step, Jira status, and assignee. Use them in the sidebar, **Release overview**, or **Requirements**. |
| CSV export | Download or copy the traceability matrix for the requirements currently listed, one line per criterion. |
| Team roles | Choose a role and see who is responsible for requirements, delivery, testing, or review. Jira admins can manage roles. Roles describe responsibilities and leave Jira permissions unchanged. |

### Get help from AI

| Feature | What it does |
| --- | --- |
| AI evidence check | Check a saved note against its criterion and linked task. The result is **Supports this**, **Weak evidence** or **Unclear**. Use **Improve evidence** to revise the note, or select **AI is wrong**, add context, and choose **Recheck with this**. |
| AI task review | Compare up to 12 linked tasks with the criteria. Results show **Aligned**, **Needs check**, or **Missing coverage**. Select **Review again** to rerun the review. |
| Assistant | Ask about tracked requirements, or tell it what to do. Select **Ask the assistant** on a requirement to find out what blocks it. It opens pages and fills in forms for evidence, decisions, links and status changes. You check and save. Every chat answers at the same time. |
| Shared chats | Chats are private by default. **Share** copies one for everyone or for chosen roles. Several people can ask at the same time and see who is asking. Each message shows who wrote it and when. Answers stay hidden from people who cannot open the Jira projects behind them. |
| Notes to requirements | Speak or paste meeting notes. NEXUS turns them into draft requirements with criteria, tasks and open questions. Nothing is in Jira until you create it. |
| Rovo agent and MCP | **NEXUS Release Reviewer** answers in Rovo chat. Open it with **Open in Rovo**. The `release-readiness` skill and two read-only tools work with other Rovo agents and with MCP clients that an admin allows. |

### Work by voice

![Voice confirmation that lists a decision before it is saved](docs/design-system/voice-confirmation.png)

*NEXUS asks before a spoken command saves a form.*

Select **Speak** and use the whole app by voice: open a requirement or task, check evidence, create tasks, fill in forms, press any button.

- **It lets you finish.** NEXUS acts about two seconds after you stop talking, and waits longer when a sentence sounds unfinished.
- **It asks first.** Before it saves a form, deletes something or posts to a shared chat, it lists what will happen. Answer with a click or a spoken yes or no.
- **Six languages:** English, Mandarin, Spanish, French, Japanese and Indonesian. It starts with the language of your Jira profile when it is one of these.
- **Say “numbers”** to see a number on every control, then say the number to press it.
- **“Hey NEXUS”** opens it hands-free. This is off until you turn it on.

Voice needs a browser with speech recognition, such as Chrome. Other browsers, including Brave, may not provide a speech service. You can always type instead. See [what happens to your voice](docs/PRIVACY.md#voice).

A person records every verification decision. AI reviews the Jira text and evidence notes supplied by the app. It cannot open evidence links, inspect repositories, run tests, save evidence or approve requirements.

## Get started in Jira

To install the app, you need to be a Jira site admin and an organization admin. Use a project with issue linking enabled. To run the full walkthrough, you need permission to browse, create, edit, link, and transition issues. NEXUS uses your Jira permissions and requires no separate account or AI API key.

1. Open **Apps > NEXUS**. Choose a role on first use and select **Continue**.
2. Select **New requirement** to create a Jira issue, or use **Track issue** to add an existing issue. Enter one acceptance criterion per line.
3. Use **Link work** to connect an existing delivery task or create one. When the task is complete, use **Change status** to move it to a Done status.
4. Select **Add evidence** for each criterion. Choose the linked task and describe what you observed. An HTTPS link to a test report or pull request is optional.
5. Select **Record decision > Verify requirement** once all linked tasks are accessible and Done and every criterion has current evidence. Record your reason. If needed, use **Move to Done in Jira** to close the requirement issue separately.

## Architecture and limits

```mermaid
flowchart LR
  user([Signed-in Jira user]) --> ui["NEXUS page<br/>React, Forge Custom UI"]
  ui -->|"@forge/bridge"| jira[("Jira REST API<br/>issues, links, properties")]
  ui --> resolver[Forge resolver]
  resolver --> llm["Forge LLM<br/>Claude"]
  resolver --> kvs[("Forge Key-Value Store<br/>roles, shared chats")]
  resolver --> reader[Release reader]
  agents["Rovo agent and MCP clients"] -->|"two read-only tools"| reader
  reader --> jira
  reader --> tg["Teamwork Graph<br/>pull requests"]
```

Every request to Jira and Teamwork Graph runs as the signed-in user, with that person's permissions.

- **Jira Cloud and Forge Custom UI** serve the global page. React 18 and Vite build the frontend in [`static/nexus`](static/nexus). It calls Jira REST APIs through `@forge/bridge` as the signed-in user.
- **Forge Resolver and Forge LLM** handle the role and AI features. The [resolver](src/index.js) exposes `assistant`, `voiceCommand`, `checkEvidence`, `reviewTasks`, `breakDown` and the shared chat functions. They use the native Forge LLM module with Claude Sonnet, and Claude Haiku for quick voice commands, up to 60 requests per person per hour and 150 per site per day. Forge LLM has no free allowance and is billed to the owner of the app. When a limit is reached, only the AI features pause. The chats and the Rovo agent read Jira through the same [release reader](src/release.js) as the signed-in user.
- **Jira issue properties** store criteria, current evidence, and up to 20 recent decisions. Jira user properties store personal chats and queues. Forge Key-Value Store holds the shared role list, each user's selected role and shared chats. The [Teamwork Graph reader](src/graph.js) uses a curated query for pull requests and two read-only scopes.
- The dashboard loads up to 50 recently updated issues labeled `nexus-requirement` in the selected Jira scope. An inaccessible linked issue blocks verification. Keep unrelated links out of the review set.
- Editing the requirement summary or description can make all its evidence stale. Updating a linked task affects evidence tied to that task. Changes to the link set require a fresh review. NEXUS checks for changes before saving, but simultaneous Jira property writes can still conflict.

## Develop and test

Run the commands from the repository root. Use Node.js 26 to match the [Forge runtime](manifest.yml), npm, and the Atlassian Forge CLI. UI tests also require Python, Playwright, and Google Chrome. They use sample Jira data and a test bridge.

```sh
npm ci
npm --prefix static/nexus ci
npm test
npm run build
python -m pip install playwright
npm run test:ui
```

Unit tests cover trace and verification rules, Jira data handling, roles, queues, chat sync, access to shared chats, voice commands in six languages, and AI response handling. UI tests cover layouts from 320 to 2560 pixels, both themes, and 39 user flows.

On Windows with Chrome, `python tests/voice/real_speech.py` speaks to the app through Chrome's speech service. It needs an internet connection and an English Windows voice.

### Deploy to a development site

Sign in to Forge. If you are deploying an independent copy, run `forge register` once to give it a separate app ID. Omit registration when working on an existing app you can deploy. [Forge registration reference](https://developer.atlassian.com/platform/forge/cli-reference/register/)

```sh
forge login
npm run build
forge lint
forge deploy --non-interactive -e development
forge install --non-interactive --site your-site.atlassian.net --product jira --environment development
```

Replace `your-site.atlassian.net` with your development site. For a test project with example requirements, see [sample data](#sample-data).

### Sample data

The optional seeder creates 15 requirements and 17 linked tasks. Put `FORGE_EMAIL` and `ATLASSIAN_API_KEY` in an ignored local `.env` file, then use a test project. Replace both example arguments before running.

```sh
npm run seed -- --site your-site.atlassian.net --project DEMO --plan
npm run seed -- --site your-site.atlassian.net --project DEMO
```

To remove the sample issues, rerun the command with `--clean`. It deletes issues labeled `nexus-demo` in that project that the authenticated user created.

## Documentation

- [Judge walkthrough](docs/JUDGE-GUIDE.md) covers the first review, stale evidence, AI advice, and re-verification.
- [Design system](docs/DESIGN-SYSTEM.md) covers the interface, themes, and interaction rules.
- [Codegeist 2026 submission draft](docs/DEVPOST-SUBMISSION.md) describes the project for **Apps for Software Teams**.
- [Privacy policy](docs/PRIVACY.md) · [Terms of use](docs/TERMS.md)

[video]: https://github.com/theepar/codegeist2026/releases/download/demo-video/NEXUS-Demo.mp4
[install]: https://developer.atlassian.com/console/install/45fc02eb-9f48-45e9-9847-2920dae717b1?signature=AYABeHG5%2FS9jvgOl2accBCKBx0EAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucByZzfVs0pxRzHMLiaLnUG5QAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDENHCd%2By1OIfliWjfgIBEIA7sX7EZrGOl%2BturzbMxykl2Ku%2Fz8GNo8%2BUXCKoNkzAXAC%2BhjmYEtBaxUa6FchM7cAHUjaPptATk5AAafgAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgFg23A8a%2F6KR1zu9nd2SThLAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMLBArhP60KC%2BIcEo9AgEQgDtS0QtHWpp23ZT5jcin03zf72C8O6n2YJt1SHtt%2BzGMiATEqpLqfCTsv1v8ZCfuCmoQraQR0rpCU2XbngAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEAXRV4p6gecmj6ngkHjDZz6sAAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAzvrQZopfGd%2BDuxAAACARCAOxfGFxybrQI2zog4FtxZMGqD9rU%2BKTZxOVZnxj8KzYhxYc6qde8VtNcsij9AG0zv2%2Fsuf1LNI0l%2FubgcAgAAAAAMAAAQAAAAAAAAAAAAAAAAAN6wvyb%2Bf2IjNlHi2C8h%2FaD%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADIJbDXeCaM%2F1nYr5zmH%2Bu%2BwMwde2KLzdu6vLA85DSlhYWKbu6hJ8JfoPTAMCTGNlVFXm27vAFDDVXo1xtL23N%2FHxv8%3D&product=jira
