# Review a requirement in NEXUS

## Install

You need to be an administrator of a Jira Cloud site.

1. Open the [NEXUS install link](https://developer.atlassian.com/console/install/45fc02eb-9f48-45e9-9847-2920dae717b1?signature=AYABeHG5%2FS9jvgOl2accBCKBx0EAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucByZzfVs0pxRzHMLiaLnUG5QAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDENHCd%2By1OIfliWjfgIBEIA7sX7EZrGOl%2BturzbMxykl2Ku%2Fz8GNo8%2BUXCKoNkzAXAC%2BhjmYEtBaxUa6FchM7cAHUjaPptATk5AAafgAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgFg23A8a%2F6KR1zu9nd2SThLAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMLBArhP60KC%2BIcEo9AgEQgDtS0QtHWpp23ZT5jcin03zf72C8O6n2YJt1SHtt%2BzGMiATEqpLqfCTsv1v8ZCfuCmoQraQR0rpCU2XbngAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEAXRV4p6gecmj6ngkHjDZz6sAAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAzvrQZopfGd%2BDuxAAACARCAOxfGFxybrQI2zog4FtxZMGqD9rU%2BKTZxOVZnxj8KzYhxYc6qde8VtNcsij9AG0zv2%2Fsuf1LNI0l%2FubgcAgAAAAAMAAAQAAAAAAAAAAAAAAAAAN6wvyb%2Bf2IjNlHi2C8h%2FaD%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADIJbDXeCaM%2F1nYr5zmH%2Bu%2BwMwde2KLzdu6vLA85DSlhYWKbu6hJ8JfoPTAMCTGNlVFXm27vAFDDVXo1xtL23N%2FHxv8%3D&product=jira).
2. Choose your Jira site, review the permissions and confirm the installation.
3. In Jira, open **Apps > NEXUS**.

Use a Jira project with issue linking enabled and permission to browse, create, edit, link and transition issues. No external account or API key is needed.

## Try it on a project you control

These steps create two Jira issues. Use a project where you can safely create and transition work.

1. Open **Apps > NEXUS**. Choose any role on the welcome screen and select **Continue**. Then select **New requirement**. Choose a project and a standard issue type such as Story.
2. Set the summary to **Export a filtered report**. Enter these two criteria on separate lines and select **Create requirement**.

   ```text
   The export contains only the selected project.
   The file includes a date column.
   ```

3. Select **Link work**, then **Create and link a new Jira issue**. Choose a Task, select a link type such as Relates and name the task **Implement report export**. Select **Create and link**.
4. Open **Record decision**. Verification is unavailable while work or evidence is missing. Select **Cancel**.
5. In your evaluation project, simulate the completed work by selecting **Change status**, choosing a Done transition and confirming. If Jira requires another field or an intermediate transition, open the task in Jira, complete those steps and refresh NEXUS.
6. For each criterion select **Add evidence**. Choose the linked task and enter a result of at least ten characters. For this exercise label the results as simulated. An HTTPS report link is optional.
7. Select **Record decision > Verify requirement**. Enter your reason and select **Save decision**. Open **Requirements**, select **Verified** and reopen the requirement.
8. Select **Edit criteria**. Change only the second line to **The file includes a UTC timestamp**. Save. Coverage drops to 1 of 2. The previous decision stays visible and verification becomes unavailable.
9. Use **Replace evidence** after checking the new criterion. Verify again. Then select **Move to Done in Jira**, choose a transition to Done and select **Update status**.

## Test the AI advisory features (no API key needed)

NEXUS uses Atlassian Forge's built-in LLM module (`@forge/llm`, Claude) inside the Forge resolver. Nothing needs to be configured.

1. Open the requirement you created above. NEXUS automatically reviews up to 12 linked tasks (comparing summary, description, status and the 3 latest comments against your criteria) and marks each **Aligned**, **Needs check** or **Missing coverage**. Use **Review again** after editing a task or requirement.
2. After saving evidence for a criterion, NEXUS checks the note against the criterion and linked task (**Supports this**, **Weak evidence** or **Unclear**). For **Weak evidence** or **Unclear**, select **Improve evidence** to rewrite the note. For any result, select **AI is wrong**, explain what it missed and select **Recheck with this**.
3. Open the **Assistant** to ask about tracked requirements, evidence gaps or next steps. Select **New chat** to start a separate thread; histories persist to your Jira account across tabs and devices.
4. Use the slider icon next to **Status queue** to add, edit, reorder or delete custom queues filtering requirements by trace step, Jira status and assignee.

AI output is advisory only: it cannot read code, open links, write evidence or verify a requirement. Only a human reviewer can record a **Verify requirement** decision.

## Existing issues

Select **Track issue** at the top, enter a Jira key and select **Track issue** in the dialog. NEXUS adds the `nexus-requirement` label. Select **Set criteria** and link the work. If your project has required custom fields, create issues in Jira first and use this path.

## Reading the dashboard

**Needs attention** includes missing criteria, missing work, incomplete work, missing or outdated evidence and follow-up decisions. **Ready for review** means all work is Done and the evidence is current. **Verified** requires a saved verification decision against the current version. A recorded risk or a Jira status alone cannot verify a requirement.

Only the latest 50 matching issues in the current selection contribute to the counts. Use **Refresh** after changes made in Jira.
