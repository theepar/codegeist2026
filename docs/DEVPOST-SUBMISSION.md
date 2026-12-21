# NEXUS

## Elevator pitch

When a Jira requirement changes, NEXUS shows reviewers which results still hold and which checks to repeat.

## Category

Apps for Software Teams

## Project story

```markdown
## Inspiration

A report export passed review yesterday. Today the requirement changes from “include a date” to “include a UTC timestamp.” The implementation ticket still says Done. Which part of yesterday's review can the team trust?

## What NEXUS does

NEXUS gives a software team a way to answer that question in Jira. Create a requirement or track an existing ticket, link the work and record what you observed for each acceptance criterion. A reviewer can follow the source links, request follow-up or verify the result.

In the export example, the project filter still has current evidence. The timestamp needs another check. Coverage drops from two criteria to one. The earlier review stays visible, and the reviewer can see why the requirement needs attention.

## How we built it

The app runs on Atlassian Forge. A Jira global page uses UI Kit and the Forge bridge to work with issues the signed-in user can access. We use Jira issue links, workflow transitions and issue properties. Each result stores a fingerprint of the criterion, the requirement content and the linked work when the result was recorded.

## Challenges and lessons

A Jira update can mean many things. We learned to separate a change signal from a human decision. NEXUS asks for a new check when the source changes. It only offers verification when every criterion has current evidence and the linked work is Done. The reviewer still decides whether the evidence is convincing.

## What's next

We want to read pull request details directly from Bitbucket. Today reviewers can attach an HTTPS link and inspect it themselves.
```

## Built with

Atlassian Forge, Jira Cloud, Forge UI Kit, Forge Bridge, Jira REST API, JavaScript, React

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

NEXUS uses a Forge Jira global page, UI Kit and the Forge bridge. Jira Cloud supplies the project, requirements, delivery issues and available transitions. Issue properties keep acceptance evidence and decisions on each requirement. The app reads and writes as the current user.

Software teams often review work that was finished before the final acceptance criteria were agreed. NEXUS lets developers and reviewers see which results still apply and which ones need another check.

The current build targets the main category. The public video and production version should match the demonstrated workflow before submission.
