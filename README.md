# NEXUS for Jira

NEXUS helps a software team decide whether a requirement still has evidence after the work changes. A reviewer can see which acceptance criterion needs another check, inspect the linked Jira task and record a decision.

[Install the production app on Jira Cloud](https://developer.atlassian.com/console/install/45fc02eb-9f48-45e9-9847-2920dae717b1?signature=AYABeHG5%2FS9jvgOl2accBCKBx0EAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucByZzfVs0pxRzHMLiaLnUG5QAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDENHCd%2By1OIfliWjfgIBEIA7sX7EZrGOl%2BturzbMxykl2Ku%2Fz8GNo8%2BUXCKoNkzAXAC%2BhjmYEtBaxUa6FchM7cAHUjaPptATk5AAafgAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgFg23A8a%2F6KR1zu9nd2SThLAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMLBArhP60KC%2BIcEo9AgEQgDtS0QtHWpp23ZT5jcin03zf72C8O6n2YJt1SHtt%2BzGMiATEqpLqfCTsv1v8ZCfuCmoQraQR0rpCU2XbngAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEAXRV4p6gecmj6ngkHjDZz6sAAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAzvrQZopfGd%2BDuxAAACARCAOxfGFxybrQI2zog4FtxZMGqD9rU%2BKTZxOVZnxj8KzYhxYc6qde8VtNcsij9AG0zv2%2Fsuf1LNI0l%2FubgcAgAAAAAMAAAQAAAAAAAAAAAAAAAAAN6wvyb%2Bf2IjNlHi2C8h%2FaD%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADIJbDXeCaM%2F1nYr5zmH%2Bu%2BwMwde2KLzdu6vLA85DSlhYWKbu6hJ8JfoPTAMCTGNlVFXm27vAFDDVXo1xtL23N%2FHxv8%3D&product=jira) · [Walkthrough](docs/JUDGE-GUIDE.md) · [Privacy](docs/PRIVACY.md) · [Terms](docs/TERMS.md)

## First review

1. In Jira, open **Apps > NEXUS**. Select **How it works** for the in-app guide.
2. Select **New requirement**, choose a project and issue type, write a summary and enter one acceptance criterion per line. Alternatively, select **Track existing issue**, enter its Jira key and select **Set criteria**.
3. Choose **Link work** to connect an existing issue or create a delivery task. Open the Jira link to inspect the work. When the work is complete, use **Change status** to move the task to a Done status.
4. Choose **Add evidence** for each criterion. Select the issue, describe the result you observed and optionally add an HTTPS link to a pull request or test report.
5. Choose **Record decision**. Select **Verify requirement** once all linked work is Done and every criterion has current evidence. Enter the reason and select **Save decision**.
6. To close the Jira requirement, choose **Update requirement status** and select the appropriate transition. **All requirements** returns to the dashboard.

## What happens after an edit

Edit one criterion in place. The earlier decision stays in **Review history**. The affected result moves to **Recheck**. Other matching criteria keep their evidence. After checking the work again, use **Replace evidence**, then record a new decision.

Changes to the Jira requirement summary or description affect all its evidence. Updates to a linked task affect the results tied to that task. Changes to the set of links require a fresh review. Use **Refresh** after editing issues outside NEXUS.

## Scope

- The dashboard shows up to 50 recently updated issues labeled `nexus-requirement` per selected project or across all projects. Counts describe that selection.
- NEXUS considers the Jira issue links returned to the current user as delivery work. Keep unrelated links out of the review set. A missing linked issue in the second lookup blocks verification.
- Verification records a human decision. NEXUS does not inspect repositories, execute tests, or enforce a Jira workflow validator. A change can reopen the review while the Jira issue stays Done.
- Jira issue properties hold criteria, current evidence and up to 20 recent decisions. NEXUS checks for changes before saving. Jira property updates are not atomic across simultaneous editors.

## Development

The [Forge manifest](manifest.yml) registers a Jira global page built with UI Kit. The [frontend](src/frontend/index.jsx) uses the Forge bridge with the current user's Jira permissions. The [Jira client](src/frontend/jira.js) handles API requests. The [review rules](src/frontend/trace.js) determine coverage and verification.

Use a supported Node.js version, npm and the Forge CLI. For an independent copy, register your own Forge app before deploying.

```sh
npm ci
forge login
forge lint
forge deploy --non-interactive -e development
forge install --non-interactive --site <site>.atlassian.net --product jira --environment development
```

## Codegeist 2026

NEXUS targets Apps for Software Teams. See the [product scope](docs/DESIGN.md), [demo script](docs/DEMO-SCRIPT.md) and [submission draft](docs/DEVPOST-SUBMISSION.md).

