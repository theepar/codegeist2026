# Devpost Submission Draft

## Project Name

NEXUS

## Elevator Pitch

Trace every requirement to evidence. Ship with confidence.

## Category

Apps for Software Teams

## About the Project

```markdown
## Inspiration

Teams track requirements and delivery work in Jira, but it is easy for a requirement to have no linked implementation task. That gap is hard to spot when teams review work near a release.

## What NEXUS does

NEXUS is an Atlassian Forge app that brings requirement traceability and human review into Jira. It finds issues labeled `nexus-requirement`, shows linked delivery issues and statuses, counts missing work links, and flags requirements updated after their linked work. Reviewers can record a decision and reason on the requirement issue, then inspect the saved history.

The current app uses live Jira data visible to the signed-in user. The timestamp comparison is a review signal, not proof that code is stale. A Jira link does not prove code correctness. NEXUS does not yet inspect Bitbucket pull requests, manage releases, or connect incidents.

## How we built it

NEXUS runs on Atlassian Forge with Jira UI Kit. Its global page uses the Forge bridge to read Jira as the current user. Jira permissions control which issues appear and whether a reviewer can save a decision. The app stores review history in Jira issue properties and sends no project data to an external service.

## Challenges

The key design challenge is keeping traceability useful without overstating what a link or timestamp proves. NEXUS shows observable Jira relationships, links to their source issues, and keeps reviewer decisions inspectable.

## What's next

The next step is to connect Jira requirements to Bitbucket pull-request evidence and bring release and incident context into the same review trail.
```

## Built With

- Atlassian Forge
- Jira Cloud
- Forge UI Kit
- JavaScript
- React

## Try It Out Links

- Installation link: [Install NEXUS on Jira Cloud](https://developer.atlassian.com/console/install/45fc02eb-9f48-45e9-9847-2920dae717b1?signature=AYABeHG5%2FS9jvgOl2accBCKBx0EAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucByZzfVs0pxRzHMLiaLnUG5QAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDENHCd%2By1OIfliWjfgIBEIA7sX7EZrGOl%2BturzbMxykl2Ku%2Fz8GNo8%2BUXCKoNkzAXAC%2BhjmYEtBaxUa6FchM7cAHUjaPptATk5AAafgAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgFg23A8a%2F6KR1zu9nd2SThLAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMLBArhP60KC%2BIcEo9AgEQgDtS0QtHWpp23ZT5jcin03zf72C8O6n2YJt1SHtt%2BzGMiATEqpLqfCTsv1v8ZCfuCmoQraQR0rpCU2XbngAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEAXRV4p6gecmj6ngkHjDZz6sAAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAzvrQZopfGd%2BDuxAAACARCAOxfGFxybrQI2zog4FtxZMGqD9rU%2BKTZxOVZnxj8KzYhxYc6qde8VtNcsij9AG0zv2%2Fsuf1LNI0l%2FubgcAgAAAAAMAAAQAAAAAAAAAAAAAAAAAN6wvyb%2Bf2IjNlHi2C8h%2FaD%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADIJbDXeCaM%2F1nYr5zmH%2Bu%2BwMwde2KLzdu6vLA85DSlhYWKbu6hJ8JfoPTAMCTGNlVFXm27vAFDDVXo1xtL23N%2FHxv8%3D&product=jira)
- Source code: [Public GitHub repository](https://github.com/theepar/codegeist2026)

## Project Media

- Thumbnail: `assets/devpost/nexus-logo-simple.png`
- Demo video: add the public YouTube URL after recording a video under five minutes.

## Bonus Prize

Do not select a bonus category until the submitted app includes and demonstrates the corresponding working module.
