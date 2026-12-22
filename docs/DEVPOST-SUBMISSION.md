# NEXUS — Requirement Trace for Jira

## Elevator pitch

When Jira requirements change, NEXUS flags stale evidence and shows teams exactly what to recheck. AI can spot gaps. Reviewers get the final say.

## Category

Apps for Software Teams

## Bonus prize

The form accepts one bonus prize. Choose **Best Agents**, because it needs the least setup on a judge's site. NEXUS also meets the rules of two others, and the story shows them:

- **Best Agents.** NEXUS includes the `rovo:agent` module **NEXUS Release Reviewer**. It also includes the reusable `rovo:skill` `release-readiness` and two read-only actions, `list-requirements` and `check-requirement`, that other agents can use as tools. The agent uses the same rules as the app to say what is ready for sign-off, what blocks the rest and which evidence is out of date.
- **Best app with Atlassian MCP.** The `rovo:mcp` module exposes both actions through the Atlassian MCP server. The open source [skill file](../skills/release-readiness/SKILL.md) teaches another agent how to use them.
- **Best apps with Teamwork Graph integration.** NEXUS reads the pull requests linked to each delivery task through the curated query `jiraWorkItemLinkedExternalPullRequests`, as the signed-in user. They appear under **Delivery work** and in the **Map**, a graph that leads from each requirement through its criteria and tasks to the pull requests. The AI task review, the assistant and the Rovo agent use them, so a task marked Done with an open pull request gets flagged before sign-off.

NEXUS has no Marketplace listing, so leave the Marketplace link empty.

## Project story

```markdown
## Inspiration

Software teams sign off releases in Jira, but a Done task does not show that a later change made its test result out of date.

A report export passed review yesterday. Today the requirement changes from “include a date” to “include a UTC timestamp.” The implementation ticket still says Done. Which part of yesterday's review can the team trust?

## What NEXUS does

NEXUS connects each acceptance criterion to a Jira task and a result recorded by a tester. Teams can start with an existing issue or create a requirement in Jira.

In the export example, the tester checked two things. The file contained only the selected project's rows, and each row had a date. Changing the second criterion leaves the filter evidence **Current** and marks the date evidence **Recheck**. Coverage drops from 2 of 2 to 1 of 2. The reviewer can still see the earlier decision in **Sign-off history** and knows exactly which check to repeat.

The **Map** draws these links as a graph. Point at a task to light up every criterion and requirement that a change to it reaches. Each task also shows its pull requests from Teamwork Graph. If a task is Done but its pull request is still open, the AI review flags it.

Three tools help the team investigate gaps before sign-off.

- **AI review** compares linked tasks with the criteria and suggests what to verify.
- **AI check** compares a tester's note with the criterion and linked task. For **Weak evidence** or **Unclear**, the tester can select **Improve evidence** to revise the note. Even a **Supports this** result can be challenged with **AI is wrong**.
- **Assistant** answers questions about tracked requirements. For example, “Which checks do I need to repeat before I sign off on the report export?” Select **Ask the assistant** on a requirement to find out what blocks it.

In browsers with speech recognition, such as Chrome, the whole app also works by voice. Turn on “Hey NEXUS”, say “Hey NEXUS, check the evidence of PAY-104”, and it opens the requirement and reads the result aloud. A person can create tasks, fill in forms and press any button by speaking English, Mandarin, Spanish, French, Japanese or Indonesian. Before voice saves a form or deletes something, NEXUS sums up what will change and asks. A click or a spoken “yes” confirms it. Spoken notes become draft requirements with criteria, tasks and open questions.

A chat is private until its owner shares it with everyone or with chosen roles. Several people can ask at the same moment, and each message shows who wrote it and when. The server hides an answer from anyone who cannot open the Jira projects behind it.

Teams can export the whole trace as CSV, one line per criterion, for an audit or a release meeting.

In Rovo chat, the **NEXUS Release Reviewer** agent answers the same questions. Its skill and read-only tools work in other agents too.

Each person chooses a role on first use. Jira admins can add and delete roles. Reviewers can customize **Status queue** filters by trace step, Jira status and assignee. A queue for **Recheck evidence** brings the export back to the reviewer's attention as soon as the criterion changes.

The AI never saves evidence, follows external links or approves a requirement. A human always records the final verification decision.

## How we built it

NEXUS runs as a Jira global page built with **Forge Custom UI** (React 18, Vite and `@forge/bridge`). **Forge Resolver** (`@forge/resolver`) exposes the assistant, the evidence and task checks, the breakdown of notes, roles and shared chats. The AI features use **Forge LLM** (`@forge/llm`, `claude-sonnet-5-5`, and `claude-haiku-5-5` for quick voice commands). The **Rovo agent**, its skill and the **MCP** tools read the same live Jira records as the chat.

- The UI calls Jira REST APIs as the signed-in user with `read:jira-work`, `read:jira-user` and `write:jira-work`. No external backend, database or API key is required.
- Teamwork Graph (`read:graph:issue:jira`, `read:graph:pull-request:external`) adds the pull requests of each delivery task, permission-filtered for the user.
- Every answer starts from a fresh read of Jira as the person who asks. NEXUS adds the full record of the issues a question is about: description, evidence notes, tasks and recent comments. Restricted comments are left out.
- Forge storage (`@forge/kvs`, `storage:app`) keeps the shared role list, each person's choice and shared chats. The server checks access and Jira permissions on every read of a shared chat. The resolver uses `@forge/api` as the signed-in user to check Jira admin permission before adding or deleting a role.
- Jira issue properties store criteria, current evidence and sign-off history (up to 20 recent decisions). Jira user properties store each person's chats and status queues. When someone saves evidence, NEXUS stores a fingerprint of the criterion, the requirement and the task. If one of them changes, the fingerprint no longer matches and the evidence shows **Recheck**.
- The prompt injection guard in `src/llm.js` normalizes text to detect suspicious instructions. Assistant rejects flagged questions before calling the model and restricts suggested actions when Jira data looks suspicious. Task and evidence checks flag suspicious text and validate verdicts against allowed labels.

## Challenges and lessons

Voice had to be fast and safe at once. Words that match a visible control or an issue key run in the browser without AI. Everything else goes to a small model that may only return steps from a fixed list, and when Jira text looks like instructions to the AI, voice cannot type into fields or open filled-in forms. We tested it with real speech through Chrome's speech service, including loud noise and a very quiet voice.

The tricky part was deciding how much of a review to reopen. Editing one criterion can leave the other results intact. Updating a shared task can affect several results because its last update time is part of each fingerprint. NEXUS enables **Verify requirement** only when every linked task is accessible and Done and every criterion has current evidence. An AI verdict cannot unlock verification or block it.

## What's next

We want to add test results from Bitbucket to the pull requests NEXUS already reads, add optional Jira workflow validators so requirements cannot bypass verification, and keep expanding evaluation coverage for advisory reviews.
```

## Built with

atlassian-forge, jira-cloud, forge-custom-ui, forge-bridge, forge-resolver, forge-llm, forge-storage, claude, rovo, rovo-agent, model-context-protocol, teamwork-graph, jira-rest-api, web-speech-api, react, vite, javascript, node.js

## Demo video

**Public YouTube link (under 5 minutes)**

_Paste the public URL here before submitting on Devpost._

Record the [judge walkthrough](JUDGE-GUIDE.md) in Jira. Show the verified export with both checks current, then change only the date criterion. Keep the Done task visible as coverage drops to 1 of 2. Show the AI feedback, record the simulated UTC result and finish with the reviewer's new decision alongside the previous one.

The contest asks for a video that also shows the bonus prize features. A plan for about four minutes, in English and recorded in Chrome:

| Time | Show |
| --- | --- |
| 0:00 | The problem in one sentence, then **Release overview** |
| 0:20 | Change one criterion. Its evidence turns to **Recheck** and the other stays **Current** |
| 1:10 | The AI check and review, then new evidence and the new decision |
| 1:50 | **Map** with a pull request from Teamwork Graph. A Done task with an open pull request gets flagged |
| 2:30 | **NEXUS Release Reviewer** in Rovo chat answers what blocks the release |
| 3:00 | The same tools through the Atlassian MCP server, or the `rovo:mcp` part of `manifest.yml` if no client is connected |
| 3:20 | By voice: “Check the evidence”, then a decision with “Save” and “Yes” |
| 3:50 | One closing sentence on who decides: a person |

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

## Before submitting

- Add a payment method to the Atlassian developer account. Without one, Atlassian can deactivate the app from January 1, 2027, before judging starts.
- Do not select **Generate new link** for the app in the developer console. It turns off the installation link above.

- Check the production installation on a test site against the [judge walkthrough](JUDGE-GUIDE.md).
- Confirm that the public video plays while signed out and shows the same workflow as the installed build.
