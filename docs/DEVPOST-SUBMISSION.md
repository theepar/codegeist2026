# NEXUS: Requirement Trace for Jira

## Elevator pitch

When Jira requirements change, NEXUS flags stale evidence and shows teams exactly what to recheck. AI points out gaps, and a reviewer makes the decision.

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

A report export passed review yesterday. Today the requirement changes from "include a date" to "include a UTC timestamp". The task still says Done. Which part of yesterday's review can the team trust?

## What NEXUS does

NEXUS connects each acceptance criterion to a Jira task and to the result a tester recorded. When something changes, it shows exactly which checks to repeat.

In the export example, the tester checked two things: the file contains only the selected project, and each row has a date. Changing the second criterion keeps the first result **Current** and marks the second one **Recheck**. The earlier decision stays in the history.

- **Map:** a graph from each requirement through its criteria and tasks to its pull requests from Teamwork Graph. Point at a task to see everything a change to it reaches.
- **AI evidence check:** compares a tester's note with the criterion and flags weak or unclear evidence. If the AI is wrong, the tester can say why and check again.
- **AI task review:** compares the linked tasks with the criteria. It can flag a Done task whose pull request is still open.
- **Assistant:** answers questions such as "What blocks this release?" from live Jira data. Chats are private until someone shares them, and several people can ask at the same time.
- **Rovo agent:** NEXUS Release Reviewer answers the same questions in Rovo chat. Its skill and read-only tools also work with other agents and through the Atlassian MCP server.
- **Voice:** in browsers with speech recognition, such as Chrome, people can use the app by speaking English, Mandarin, Spanish, French, Japanese or Indonesian. NEXUS asks for a yes before it saves a form or deletes something.
- **CSV export:** the whole trace, one line per criterion.

The AI never approves a requirement. A person always records the final decision.

## How we built it

NEXUS is a Jira global page built with **Forge Custom UI** (React and Vite), **Forge Resolver** and **Forge storage**. The AI features use **Forge LLM** with Claude. There is no external backend and no API key.

- The app reads and changes Jira with the permissions of the signed-in user.
- Jira issue properties store the criteria, evidence and decisions. With each result, NEXUS saves a fingerprint of the criterion, the requirement and the task. If one of them changes, the fingerprint no longer matches and the evidence shows **Recheck**.
- The server checks access every time someone opens a shared chat. It hides answers about Jira projects the reader cannot open.
- Text from Jira can contain instructions aimed at the AI. NEXUS treats it as data, flags it and limits what the AI may suggest.

## Challenges we faced

The hardest part was deciding how much of a review to reopen. Editing one criterion should not throw away the other results, but one shared task can affect several requirements.

Voice had to be fast and safe at the same time. Clear commands run in the browser without AI. Everything else goes to a small model that can only choose from a fixed list of steps. NEXUS also waits until the person has finished speaking.

## What we learned

- "Done" and "proven" are different things, and teams need to see both.
- AI helps most when it points at a gap and lets a person decide.
- Confirmation needs care. In an early version, "I can't approve this" counted as a yes, because it contains the word "approve". Now only a clear yes counts.

## What's next

We want to add test results from Bitbucket and a Jira workflow check that stops a requirement from moving forward without current evidence.
```

## Built with

atlassian-forge, jira-cloud, forge-custom-ui, forge-bridge, forge-resolver, forge-llm, forge-storage, claude, rovo, rovo-agent, model-context-protocol, teamwork-graph, jira-rest-api, web-speech-api, react, vite, javascript, node.js

## Demo video

**Public YouTube link (under 5 minutes)**

_Paste the public URL here before submitting on Devpost._

A [copy of the video](https://github.com/theepar/codegeist2026/releases/download/demo-video/NEXUS-Demo.mp4) is attached to the GitHub release.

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
