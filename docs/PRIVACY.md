# NEXUS Privacy Notice

Last updated December 18, 2026

## Jira data

NEXUS reads project names, issue types, available transitions, issue keys, labels, summaries, descriptions, status, update times, links and its own issue properties. The Forge bridge uses the signed-in user's Jira access.

A user can create issues, add a tracking label, link issues and choose Jira transitions. Jira records those changes according to the site's configuration.

## Review data

NEXUS writes the `com.codegeist.nexus.trace` property on the requirement. It contains acceptance criteria, observed results, optional HTTPS source links, referenced Jira keys, dates, change fingerprints and up to 20 recent review decisions with reasons and coverage counts. Editing criteria can retain prior wording alongside evidence that requires another check. Replacing evidence overwrites the earlier result. Removing a criterion removes its evidence from the active record.

Earlier versions used `com.codegeist.nexus.review-history`, which can contain reviewer account IDs. NEXUS reads those earlier decisions without displaying the IDs. It leaves the earlier property in place. New review records do not store reviewer account IDs.

Anyone who can read the issue may be able to read its properties through Jira. Users with permission to edit the issue may change them. Do not include personal data, credentials, confidential test output or signed access links. The history is editable and is not an immutable audit log.

## Storage and deletion

NEXUS uses Jira Cloud and has no separate project database. It does not send the issue contents to another service. An external evidence link opens its destination when a user follows it. NEXUS does not fetch or validate the target content.

Issue properties remain in Jira after uninstallation. An authorized Jira user can remove the properties using the Jira issue property REST API. Removing them deletes the saved review data for that issue. Jira issues, labels, transitions and links are managed separately in Jira.

For support, open a [GitHub issue](https://github.com/theepar/codegeist2026/issues) without including private project data.
