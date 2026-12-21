# NEXUS Privacy Notice

Last updated December 22, 2026

## Jira data

NEXUS reads project names, issue types, available transitions, issue keys, labels, summaries, descriptions, status, update times, links, the latest comments on linked delivery tasks and its own issue properties. It also reads the priority and assignee of issues, the creator of linked tasks, the account ID and display name of the signed-in user, and the display names of people who chose a role. The Forge bridge uses the signed-in user's Jira access.

A user can create issues, add a tracking label, link issues and choose Jira transitions. Jira records those changes according to the site's configuration.

## Review data

NEXUS writes the `com.codegeist.nexus.trace` property on the requirement. It contains acceptance criteria, observed results, optional HTTPS source links, referenced Jira keys, dates, change fingerprints and up to 20 recent review decisions with reasons and coverage counts. Editing criteria can retain prior wording alongside evidence that requires another check. Replacing evidence overwrites the earlier result. Removing a criterion removes its evidence from the active record.

Earlier versions used `com.codegeist.nexus.review-history`, which can contain reviewer account IDs. NEXUS reads those earlier decisions without displaying the IDs. It leaves the earlier property in place. New review records store the reviewer's Jira account ID and display name with the decision.

Anyone who can read the issue may be able to read its properties through Jira. Users with permission to edit the issue may change them. Do not include personal data, credentials, confidential test output or signed access links. The history is editable and is not an immutable audit log.

## AI features

NEXUS uses Forge LLMs, Atlassian's hosted AI service for Forge apps. AI results are advice. They never change a Jira issue or record a decision.

- **Delivery task review** runs automatically when a user opens a requirement with linked tasks. It sends the requirement's summary, description and acceptance criteria, and each task's summary, description, status and three latest comments. Comment authors are not sent as separate data, but names written inside the text are.
- **Evidence check** runs automatically when a user opens a requirement with recorded evidence, and again when that evidence, the criterion or the linked task changes. It sends the requirement's key and summary, each criterion and evidence note, the date, the host name of any evidence link, and the linked task's summary, description, status and three latest comments. When a user disagrees with a result, their comment is sent with the next check. The AI does not write evidence.
- **Assistant** runs when a user sends a question. It sends the question, recent chat messages and a summary of tracked requirements.

The latest delivery task review and evidence check, including a user's comment on a result, are kept in that user's browser storage, so they are not requested again until something changes. The browser also stores a random device ID, counts of blocked or delayed assistant questions, and the choice between the Cards and List views. Clearing browser site data removes all of it.

## Personal settings and chats

NEXUS stores personal data on the signed-in user's own Jira account, as Jira user properties. The user can read their own properties. Jira administrators can read the properties of any user.

- **Status queues:** `com.codegeist.nexus.queues` contains the queue names, colors, order and filter choices.
- **Assistant chats:** `com.codegeist.nexus.chats` contains the list of chats with their titles and dates. Each chat has its own `com.codegeist.nexus.chat.<id>` property with its messages and suggested actions. A title is the start of the first question. NEXUS keeps the 100 most recent chats and drops the oldest messages of a very long chat.

Deleting a chat in the assistant deletes its messages and title. The chat list property keeps the ID and deletion date of up to 200 deleted chats, so that other devices remove them too. It also keeps counts of blocked or delayed questions for each browser, under that browser's random device ID. Failed answers are not saved.

## Roles

NEXUS keeps the list of roles, and the Jira account ID and chosen role of each user, in Forge storage hosted by Atlassian. It does not store names there. Anyone who can open NEXUS on the site can see who has which role. Choosing another role replaces the earlier choice. NEXUS checks the Jira admin permission before it adds or deletes a role.

## Storage and deletion

Apart from roles and the browser storage described above, NEXUS keeps its data in Jira Cloud and has no separate project database. Apart from the AI features described above, it does not send issue contents to another service. An external evidence link opens its destination when a user follows it. NEXUS does not fetch or validate the target content.

Issue properties remain in Jira after uninstallation. An authorized Jira user can remove the properties using the Jira issue property REST API. Removing them deletes the saved review data for that issue. Jira issues, labels, transitions and links are managed separately in Jira.

For support, open a [GitHub issue](https://github.com/theepar/codegeist2026/issues) without including private project data.
