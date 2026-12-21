# NEXUS for Jira

See the [NEXUS design system and build guide](docs/DESIGN-SYSTEM.md) for the Release overview, theme tokens, interaction rules and setup.

NEXUS helps a software team decide whether a requirement still has evidence after the work changes. A reviewer can see which acceptance criterion needs another check, inspect the linked Jira task and record a decision.

[Install the production app on Jira Cloud](https://developer.atlassian.com/console/install/45fc02eb-9f48-45e9-9847-2920dae717b1?signature=AYABeHG5%2FS9jvgOl2accBCKBx0EAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucByZzfVs0pxRzHMLiaLnUG5QAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDENHCd%2By1OIfliWjfgIBEIA7sX7EZrGOl%2BturzbMxykl2Ku%2Fz8GNo8%2BUXCKoNkzAXAC%2BhjmYEtBaxUa6FchM7cAHUjaPptATk5AAafgAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgFg23A8a%2F6KR1zu9nd2SThLAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMLBArhP60KC%2BIcEo9AgEQgDtS0QtHWpp23ZT5jcin03zf72C8O6n2YJt1SHtt%2BzGMiATEqpLqfCTsv1v8ZCfuCmoQraQR0rpCU2XbngAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEAXRV4p6gecmj6ngkHjDZz6sAAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAzvrQZopfGd%2BDuxAAACARCAOxfGFxybrQI2zog4FtxZMGqD9rU%2BKTZxOVZnxj8KzYhxYc6qde8VtNcsij9AG0zv2%2Fsuf1LNI0l%2FubgcAgAAAAAMAAAQAAAAAAAAAAAAAAAAAN6wvyb%2Bf2IjNlHi2C8h%2FaD%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADIJbDXeCaM%2F1nYr5zmH%2Bu%2BwMwde2KLzdu6vLA85DSlhYWKbu6hJ8JfoPTAMCTGNlVFXm27vAFDDVXo1xtL23N%2FHxv8%3D&product=jira) · [Walkthrough](docs/JUDGE-GUIDE.md) · [Privacy](docs/PRIVACY.md) · [Terms](docs/TERMS.md)

## First review

1. In Jira, open **Apps > NEXUS**. The first time, choose your role and select **Continue**. **Release overview** shows how many requirements, delivery tasks and criteria are done and not done.
2. Select **New requirement**, choose a project and issue type, write a summary and enter one acceptance criterion per line. Alternatively, select **Track issue**, enter a Jira key and select **Set criteria**.
3. Select **Link work** to connect an existing issue or create a delivery task. When the work is complete, use **Change status** to move the task to a Done status.
4. Select **Add evidence** for each criterion. Choose the task, describe what you observed and optionally add an HTTPS link to a pull request or test report. You write the evidence. The AI reads it.
5. Select **Record decision**, then **Verify requirement**. This choice appears once all linked work is Done and every criterion has current evidence. Enter the reason and select **Save decision**.
6. Select **Move to Done in Jira** to close the requirement.

## AI review of delivery work

Open a requirement and NEXUS reviews its linked tasks automatically. For up to 12 tasks it compares the summary, description, status and three latest comments with the requirement and its acceptance criteria. Each task gets a result: **Aligned**, **Needs check** or **Missing coverage**, with possible gaps and one thing to check before sign-off.

The review is advice. It does not read code, change Jira or verify anything. It runs again when the requirement or a task changes, or when you select **Review again**.

## AI check of your evidence

The AI reads each evidence note next to the criterion and the linked task. It answers **Supports this**, **Weak evidence** or **Unclear**, with a reason and a suggested fix. For weak or unclear evidence, select **Improve evidence** to rewrite the note. If you disagree with any result, select **AI is wrong**, explain what it missed and select **Recheck with this**. It then checks again with your comment. It cannot open links, and only a person can verify a requirement.

## Assistant chats

The assistant keeps a separate history for each chat. Select **New chat** to start over, pick an earlier chat to continue it, or use the bin icon to delete one. Chats are saved to your own Jira account, so they appear in every tab and on every device where you open NEXUS. Other tabs update at once. Other devices update when you return to NEXUS, or within 20 seconds.

## Roles

Everyone who opens NEXUS chooses one role: Product owner, Developer, Tester or Reviewer. The welcome screen stays open until a role is chosen. To change it later, select your name at the bottom of the sidebar, or the role button at the top on a phone. The same dialog lists who has each role.

Jira admins can add and delete roles there, up to 20. When a role is deleted, the people who had it choose again the next time they open NEXUS. A role describes what someone does. It does not change what they can see or edit.

## Status queues

Select the slider icon next to **Status queue** to add, edit, reorder or delete queues. A queue filters requirements by trace step, Jira status and assignee. There is no fixed limit on the number of queues. They are saved to your own Jira account and appear in the sidebar, as tabs in **Release overview** and as cards in **Requirements**.

## What happens after an edit

Edit one criterion in place. The earlier decision stays in **Sign-off history**. The affected result moves to **Recheck**. Other matching criteria keep their evidence. After checking the work again, use **Replace evidence**, then record a new decision.

Changes to the Jira requirement summary or description affect all its evidence. Updates to a linked task affect the results tied to that task. Changes to the set of links require a fresh review. Use **Refresh** after editing issues outside NEXUS.

## Scope

- The dashboard shows up to 50 recently updated issues labeled `nexus-requirement` per selected project or across all projects. Counts describe that selection.
- NEXUS considers the Jira issue links returned to the current user as delivery work. Keep unrelated links out of the review set. A missing linked issue in the second lookup blocks verification.
- Verification records a human decision. NEXUS does not inspect repositories, execute tests, or enforce a Jira workflow validator. A change can reopen the review while the Jira issue stays Done.
- Jira issue properties hold criteria, current evidence and up to 20 recent decisions. NEXUS checks for changes before saving. Jira property updates are not atomic across simultaneous editors.

## Tests and sample data

```sh
npm test
npm run test:ui
npm run seed -- --site <site>.atlassian.net --project <KEY>
npm run seed -- --site <site>.atlassian.net --project <KEY> --clean
```

`npm test` covers the trace rules, queues, chat sync between devices and AI response handling. `npm run test:ui` builds the interface with sample issues and checks layout from 320 to 2560 pixels, contrast in both themes, control names and the main flows. It needs Python with Playwright and Google Chrome.

`npm run seed` creates 15 sample requirements with their tasks. It reads `FORGE_EMAIL` and `ATLASSIAN_API_KEY` from `.env`. Every sample issue has the label `nexus-demo`. `--clean` deletes only issues with that label that you created in that project.

## Development

The [Forge manifest](manifest.yml) registers a Jira global page built with Forge Custom UI. The [frontend](static/nexus/src/App.jsx) uses the Forge bridge with the current user's Jira permissions. The [Jira client](static/nexus/src/lib/jira.js) handles API requests. The [review rules](static/nexus/src/lib/trace.js) determine coverage and verification.

Use a supported Node.js version, npm and the Forge CLI. For an independent copy, register your own Forge app before deploying.

```sh
npm ci
npm --prefix static/nexus ci
npm run build
forge login
forge lint
forge deploy --non-interactive -e development
forge install --non-interactive --site <site>.atlassian.net --product jira --environment development
```

## Codegeist 2026

NEXUS targets Apps for Software Teams. See the [design system](docs/DESIGN-SYSTEM.md) and [submission draft](docs/DEVPOST-SUBMISSION.md).

