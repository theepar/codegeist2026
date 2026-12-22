# NEXUS Privacy Notice

Last updated December 22, 2026

## Jira data

NEXUS reads project names, issue types, available transitions, issue keys, labels, summaries, descriptions, status, update times, links, the latest comments on requirements and linked delivery tasks and its own issue properties. It also reads the priority and assignee of issues, the creator of linked tasks, the account ID and display name of the signed-in user, and the display names of people who chose a role. The Forge bridge uses the signed-in user's Jira access.

A user can create issues, add a tracking label, link issues and choose Jira transitions. Jira records those changes according to the site's configuration.

## Review data

NEXUS writes the `com.codegeist.nexus.trace` property on the requirement. It contains acceptance criteria, observed results, optional HTTPS source links, referenced Jira keys, dates, change fingerprints and up to 20 recent review decisions with reasons and coverage counts. Editing criteria can retain prior wording alongside evidence that requires another check. Replacing evidence overwrites the earlier result. Removing a criterion removes its evidence from the active record.

Earlier versions used `com.codegeist.nexus.review-history`, which can contain reviewer account IDs. NEXUS reads those earlier decisions without displaying the IDs. It leaves the earlier property in place. New review records store the reviewer's Jira account ID and display name with the decision.

Anyone who can read the issue may be able to read its properties through Jira. Users with permission to edit the issue may change them. Do not include personal data, credentials, confidential test output or signed access links. The history is editable and is not an immutable audit log.

## AI features

NEXUS uses Forge LLMs, Atlassian's hosted AI service for Forge apps. AI results are advice. They never change a Jira issue or record a decision. Comments that are restricted to a role or group, and internal service desk comments, are never sent to the AI.

- **Delivery task review** runs automatically when a user opens a requirement with linked tasks. It sends the requirement's summary, description and acceptance criteria, and each task's summary, description, status and three latest comments. Comment authors are not sent as separate data, but names written inside the text are.
- **Evidence check** runs automatically when a user opens a requirement with recorded evidence, and again when that evidence, the criterion or the linked task changes. It sends the requirement's key and summary, each criterion and evidence note, the date, the host name of any evidence link, and the linked task's summary, description, status and three latest comments. When a user disagrees with a result, their comment is sent with the next check. The AI does not write evidence.
- **Assistant** runs when a user sends a question. NEXUS reads the tracked requirements from Jira as that user. It sends the question, up to six recent chat messages and a summary of up to 40 requirements. For up to five requirements that the question is about, it also sends the description, three latest comments, acceptance criteria, evidence notes, the latest decision with the reviewer's name and reason, and up to six linked tasks with their descriptions and three latest comments. A private chat also sends the asker's Jira display name and NEXUS role, the date, the selected project and the open issue key. Shared chats do not send these. Every question also sends progress totals and, for each tracked requirement, the assignee name, last update, evidence notes and latest decision. Private chats add the names and roles of up to 30 NEXUS users.
- **Voice commands** run when a user speaks and NEXUS cannot match the words to a visible control or an issue key by itself. It sends the words, and the names, nearby text and current values of up to 90 controls on the screen. This can include chat titles, names of teammates, evidence notes and text you typed but did not save. It also sends the keys, summaries and steps of up to 50 requirements with up to eight tasks each. When NEXUS detects text that looks like instructions to the AI, voice cannot type into fields or open filled-in forms.
- **Notes to requirements** runs when a user selects **Break it down**. It sends the notes and the keys and summaries of existing requirements in the chosen project. Nothing is created in Jira until the user confirms.

To limit cost, NEXUS counts AI requests. It stores the user's Jira account ID and the hour of each request in Forge storage for about two hours. It also counts the requests of the whole site for each day, without names, and keeps that count for about two days.

## Pull requests from Teamwork Graph

NEXUS reads the pull requests linked to delivery tasks through the Atlassian Teamwork Graph, with the permissions of the signed-in user. It reads the title, number, status, link and last update. They appear under **Delivery work**, and the AI task review, the assistant and the Rovo agent use them as facts. Shared chats do not include them. NEXUS does not store them. Pull requests appear only when the site connects a code tool such as GitHub, GitLab or Bitbucket to Jira.

## CSV export

The export is built in your browser from the requirements you can see. It contains summaries, criteria, evidence notes, links, decisions and reviewer names. NEXUS does not store it or send it anywhere. You decide where the file or copied text goes.

## Rovo agent and MCP tools

NEXUS adds a Rovo agent and two read-only tools. They read tracked requirements, evidence, tasks, comments and decisions with the Jira permissions of the person who asks, and return them to Atlassian Rovo. They cannot change anything. A site admin can choose to open the same tools to other AI clients through the Atlassian MCP server. That is off by default. What such a client does with the data depends on that client.

## Voice

Voice input is optional. The browser turns speech into text and may send the audio to its maker, for example Google for Chrome. When the browser has no speech service, NEXUS turns speech into text on the device with a model that ships with the app, and the audio stays on the device. NEXUS never receives, stores or sends audio. It only uses the text, which is treated like typed text. The browser removes echo and background noise before it recognizes speech. The movement in the voice panel uses the microphone volume inside the browser.

NEXUS can read replies aloud. Replies that contain Jira text are read only by a voice installed on the device. Fixed sentences such as “Save decision? Say yes or no.” may use a voice service of the browser. The browser stores your device voice choice for each language and one speaking style in local storage. Preview uses a fixed sample on the device and pauses recognition until playback ends. Turn off **Read replies aloud** to disable spoken replies.

Before voice saves a form, deletes something or posts to a shared chat, NEXUS shows a short summary and waits for a click or a spoken yes. A spoken question is sent to the assistant and saved in your private chats without this step. The voice panel stops listening after 30 seconds of silence, except while it waits for your yes or no. The microphone in the chat box and in the notes window listens until you stop it or leave.

“Hey NEXUS” is off until a user turns it on. While it is on and the NEXUS tab is visible, the browser listens all the time so that it can recognize the phrase. NEXUS discards anything else it hears. It stops when the tab is hidden, when it is turned off, and it never asks for the microphone by itself.

The latest delivery task review and evidence check, including a user's comment on a result, are kept in that user's browser storage, so they are not requested again until something changes. The browser also stores a random device ID, counts of blocked assistant questions, the choice between the Cards and List views, the spoken language, and whether “Hey NEXUS” and spoken replies are on. Clearing browser site data removes all of it.

## Personal settings and chats

NEXUS stores personal data on the signed-in user's own Jira account, as Jira user properties. The user can read their own properties. Jira administrators can read the properties of any user.

- **Status queues:** `com.codegeist.nexus.queues` contains the queue names, colors, order and filter choices.
- **Assistant chats:** `com.codegeist.nexus.chats` contains the list of chats with their titles and dates. Each chat has its own `com.codegeist.nexus.chat.<id>` property with its messages and suggested actions. A title is the start of the first question. NEXUS keeps the 100 most recent chats and drops the oldest messages of a very long chat.

Deleting a chat in the assistant deletes its messages and title. The chat list property keeps the ID and deletion date of up to 200 deleted chats, so that other devices remove them too. It also keeps counts of blocked questions for each browser, under that browser's random device ID. Failed answers are not saved.

## Shared chats

Assistant chats are private unless their owner shares one. Sharing makes a copy in Forge storage. It contains the title, the messages, the times, and the Jira account ID of the owner and of everyone who asks a question. People with access see those names.

The owner chooses **Everyone** who can open NEXUS on the site, or only some roles. For roles, NEXUS saves the account IDs of the people who have those roles at that moment. Someone who switches to a role later does not get access until the owner saves the access again. While the assistant answers, others in the chat see who is asking, but not the question. The server checks access on every request.

NEXUS hides an answer from a reader who cannot browse the Jira projects behind it, or cannot open an issue that the answer names. It cannot detect every case where a site restricts single issues with security levels. Do not share chats about such issues.

**Stop sharing** deletes the shared copy with all its messages. The owner's private chat stays. Only the owner can do this, and nobody can remove a single question. A shared chat has no end date and stays even if the owner deletes the private chat it came from. Everyone with access sees its title, which is the start of the first question.

## Roles

NEXUS keeps the list of roles, and the Jira account ID and chosen role of each user, in Forge storage hosted by Atlassian. It does not store names there. Anyone who can open NEXUS on the site can see who has which role. Choosing another role replaces the earlier choice. NEXUS checks the Jira admin permission before it adds or deletes a role.

## Storage and deletion

Apart from roles, shared chats, AI request counts and the browser storage described above, NEXUS keeps its data in Jira Cloud and has no separate project database. Apart from the AI features described above, it does not send issue contents to another service. An external evidence link opens its destination when a user follows it. NEXUS does not fetch or validate the target content.

Issue properties and your personal chats and queues remain in Jira after uninstallation. Delete your chats in the assistant first if you do not want to keep them. An authorized Jira user can remove the properties using the Jira issue property REST API. Removing them deletes the saved review data for that issue. Jira issues, labels, transitions and links are managed separately in Jira.

For support, open a [GitHub issue](https://github.com/theepar/codegeist2026/issues) without including private project data.
