# Review a requirement in NEXUS

## Install

You need to be an administrator of a Jira Cloud site, and an organization admin, because NEXUS reads pull requests through Teamwork Graph. On a free Atlassian site, the person who created the site is both.

1. Open the [NEXUS install link](https://developer.atlassian.com/console/install/45fc02eb-9f48-45e9-9847-2920dae717b1?signature=AYABeHG5%2FS9jvgOl2accBCKBx0EAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucByZzfVs0pxRzHMLiaLnUG5QAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDENHCd%2By1OIfliWjfgIBEIA7sX7EZrGOl%2BturzbMxykl2Ku%2Fz8GNo8%2BUXCKoNkzAXAC%2BhjmYEtBaxUa6FchM7cAHUjaPptATk5AAafgAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgFg23A8a%2F6KR1zu9nd2SThLAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMLBArhP60KC%2BIcEo9AgEQgDtS0QtHWpp23ZT5jcin03zf72C8O6n2YJt1SHtt%2BzGMiATEqpLqfCTsv1v8ZCfuCmoQraQR0rpCU2XbngAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEAXRV4p6gecmj6ngkHjDZz6sAAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAzvrQZopfGd%2BDuxAAACARCAOxfGFxybrQI2zog4FtxZMGqD9rU%2BKTZxOVZnxj8KzYhxYc6qde8VtNcsij9AG0zv2%2Fsuf1LNI0l%2FubgcAgAAAAAMAAAQAAAAAAAAAAAAAAAAAN6wvyb%2Bf2IjNlHi2C8h%2FaD%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADIJbDXeCaM%2F1nYr5zmH%2Bu%2BwMwde2KLzdu6vLA85DSlhYWKbu6hJ8JfoPTAMCTGNlVFXm27vAFDDVXo1xtL23N%2FHxv8%3D&product=jira).
2. Choose your Jira site, review the permissions and confirm the installation.
3. In Jira, open **Apps > NEXUS**.

Use a Jira project with issue linking enabled and permission to browse, create, edit, link and transition issues. No external account or API key is needed.

## Try it on a project you control

Use a test project where you can create and transition two Jira issues. The goal is to verify a report export, change one criterion and see which evidence still counts.

1. Open **Apps > NEXUS**. On first use, choose a role and select **Continue**. Select **New requirement**, your project and a standard issue type such as Story.
2. Set the summary to **Export a filtered report**. Enter these two criteria on separate lines and select **Create requirement**.

   ```text
   The export contains only the selected project.
   The file includes a date column.
   ```

3. Select **Link work > Create and link a new Jira issue**. Choose a relationship such as Relates and issue type Task. Name it **Implement report export** and select **Create and link**.
4. Open **Record decision**. The dialog explains why **Verify requirement** is unavailable. Select **Cancel**.
5. Under **Delivery work**, select **Change status**, choose a transition to Done and select **Update status**. If your workflow requires extra steps or fields, complete them in Jira and select **Refresh from Jira** in NEXUS.
6. Under **Criteria and evidence**, select **Add evidence** for each criterion. Choose the linked task, enter the matching simulated result and select **Save evidence**. Leave the optional HTTPS link blank.

   - `Simulated test. Selected Atlas. All 12 exported rows belonged to Atlas.`
   - `Simulated test. The CSV had a Date column with 2026-12-21 in the first row.`

7. Check that **Current evidence** reads **2 of 2**. Select **Record decision > Verify requirement**. Enter `Both simulated checks passed.` and select **Save decision**. The trace now reads **Verified**.
8. Select **Edit criteria**. Replace only the second line with `The file includes a UTC timestamp.` and select **Save criteria**. The filter stays **Current**. The timestamp shows **Recheck**. Coverage falls to **1 of 2**. Open **Sign-off history** to see the earlier decision, then return to **Criteria and evidence**.

## Test the AI advisory features (no API key needed)

Try these checks before replacing the date evidence. NEXUS uses Forge LLM (`@forge/llm`, Claude). The wording and verdicts can vary.

1. Under **Delivery work**, inspect the automatic review. NEXUS compares the first 12 linked tasks against the criteria in batches of up to four. It considers each task's summary, description, status and up to three recent comments. Look for **Aligned**, **Needs check** or **Missing coverage**. Select **Review again** to rerun it.
2. Read **AI check** beside each saved note. A date alone leaves the time zone untested. For **Weak evidence** or **Unclear**, **Improve evidence** opens the editor. Cancel to keep the example unchanged. For any verdict, including **Supports this**, you can select **AI is wrong**, explain what it missed and choose **Recheck with this**. A recheck leaves the saved note intact.
3. Open **Assistant**. If the history panel is hidden, select **Chats**. Select **New chat** and ask “Which criterion in Export a filtered report needs another check, and why?” Compare the answer with the trace. Start another chat and reopen the first thread from the history panel. Saved chats sync across devices through your Jira account.

AI advice cannot change coverage or approve a requirement. The model cannot inspect code, open links or save evidence. Only a human reviewer can verify the requirement.

## Find the changed requirement and verify it again

1. Next to **Status queue**, select **Customize queues > Add queue**. Name it **Retest**. Under **Trace step**, select **Recheck evidence**. Leave **Jira status** unselected and **Assignee** set to **Anyone**. Select **Save queues**.
2. Open **Retest** in the sidebar and select **Export a filtered report**. Open **Record decision** to confirm verification is unavailable, then cancel.
3. Select **Replace evidence** under **Next step**. Enter `Simulated retest. The first CSV row showed 2026-12-21T09:30:00Z in UTC.` Select **Save evidence**. Coverage returns to **2 of 2** and the trace reads **Ready for review**.
4. Record a new verification decision with a reason. To close the Jira issue, select **Move to Done in Jira**, choose the transition and select **Update status**. Reopen **Retest** to confirm the requirement has left the queue. Use **Customize queues** to edit, reorder or delete your test queue.

## Ask the Rovo agent and use the MCP tools

Rovo must be turned on for the site.

1. Open a requirement in NEXUS and select **Open in Rovo**. Rovo chat opens **NEXUS Release Reviewer** with a question about that requirement. You can also choose the agent in Rovo chat and ask “Which evidence do we need to check again?”
2. To use the tools in your own agent, open Rovo chat, create an agent, select **Add tools**, find NEXUS under **Connected apps** and add **List requirements** and **Check one requirement**. Ask your agent “What blocks the release?”
3. A site admin can also connect an MCP client. In Atlassian Administration open **Apps > Sites**, choose the site, open **Connected apps > NEXUS** and turn on the tools. The address is `https://mcp.atlassian.com/forge/45fc02eb-9f48-45e9-9847-2920dae717b1`.

The agent and the tools only read. They use the Jira permissions of the person who asks.

## See pull requests from Teamwork Graph

This needs a code tool connected to Jira, for example GitHub for Atlassian. Without one, NEXUS says that no pull requests were found.

1. In your repository, open a pull request whose branch name or title contains the key of the delivery task, for example `PAY-12 add export`.
2. Open the requirement in NEXUS. Under **Delivery work**, the task lists the pull request with its status.
3. Select the **Map** tab to see the path from the requirement through its criteria and tasks to the pull request. **Requirements > Map** shows it for the whole list.
4. Move the task to Done while the pull request is still open, then select **Review again**. The AI review asks you to check it.

## AI limits

NEXUS allows 60 AI requests per person per hour and 150 per site per day, to keep costs under control. Opening a requirement can use two. If a limit is reached, the message says when AI is back, and everything else keeps working.

## Speak instead of typing

Voice needs a browser with speech recognition, such as Chrome. Use Chrome for this part. Other browsers, including Brave, may not provide a speech service. Allow the microphone when the browser asks. NEXUS understands English, Mandarin, Spanish, French, Japanese and Indonesian. It starts with the language of your Jira profile when it is one of these. To use another one, select **Speak**, open **Voice settings** and choose it under **Spoken language**.

1. Select **Speak** and say “Open requirements”, then “Open” and an issue key, for example “Open PAY 104”. NEXUS waits about two seconds after you stop, so finish the sentence at your own pace. The panel stays open, so you can keep talking.
2. Say “Check the evidence”. NEXUS reads the result of the AI evidence check aloud.
3. Say “Numbers”. Every control gets a number. Say one to press it.
4. Say “New requirement”, then “Summary refunds arrive within one day” and “Acceptance criteria the refund is visible in the bank account”. If no project is chosen, say “Jira project” and its name.
5. Say “Save”. NEXUS lists what it will save and asks. Say “Yes” or “No”, or use the buttons.
6. Select **Speak > Write or paste notes**. Use the microphone or type “Customers want to download their invoices. One file per month, and only their own.” Select **Break it down**.
7. Check the draft requirement, criteria, tasks and open questions. Edit anything, then select **Create 1 requirement**. Nothing is in Jira before this step.
8. Select **Speak** again, open **Voice settings** and turn on **Open when I say “Hey NEXUS”** if you want hands-free use. It works while the tab is visible.

## Share a chat

1. Ask the assistant a question. The chat is marked **Only you**.
2. Select **Share**, then **Everyone** or **Only some roles**, and **Share chat**. Your private chat stays as it was.
3. A second user with access can open it under **Shared chats** and ask a question. Each message shows the name and time. Both can ask at the same moment.
4. Select **Access** to change who can open it. To delete the shared copy, select **Access > Stop sharing > Delete shared chat**.

## Existing issues

If your project requires custom fields, create the issues in Jira first. Select **Track issue** in the toolbar, enter the requirement key and select **Track issue**. NEXUS adds the `nexus-requirement` label. Select **Set criteria**, then **Link work > Link an existing Jira issue**.

## Reading the dashboard

**Needs attention** includes missing criteria, missing work, incomplete work, missing or outdated evidence and follow-up decisions. **Ready for review** means all work is Done and the evidence is current. **Verified** requires a saved verification decision against the current version. A recorded risk or a Jira status alone cannot verify a requirement.

Counts include up to 50 matching issues, most recently updated first. Use **Refresh from Jira** after changes made in Jira.
