# NEXUS design system

**Requirement Trace · Jira Cloud · Forge Custom UI**

Use this guide to rebuild the Release overview, Requirements, Requirement detail and Assistant. NEXUS helps a reviewer decide whether the evidence for a Jira requirement still holds. Every percentage should lead to the work, observation or human decision behind it.

[Palette](#color-palette) · [Layout](#layout) · [Components](#components) · [Screens](#screens) · [Review rules](#review-rules) · [Performance](#performance) · [Build from zero](#build-from-zero) · [Acceptance checks](#acceptance-checks)

![Release overview in Jira dark mode with the verification ring, status cards, release journey and requirement list](design-system/release-overview.png)

The reference is the dark Release overview shown in Jira. These images come from the matching Custom UI source rendered in Brave with the [test bridge](../tests/ui/bridge.js) and sample records. Jira owns the outer search bar and browser chrome. The app starts at the NEXUS sidebar. Counts, names, projects and timestamps in the illustrations are sample data.

## Identity

- Use **NEXUS** as the wordmark and **Requirement Trace** beneath it. Use **Assistant** in navigation. Write interface text in English sentence case.
- Reuse [Logo and Icon](../static/nexus/src/ui.jsx). The 28 px logo uses a 100-unit viewBox with 12-unit outer corner radii, `#4598b6` vertical stems, `#0c4e5e` fold shadows and an `#8eceea` diagonal ribbon; matching vector masters and multi-resolution exports live in [assets/brand](../assets/brand).
- Use Phosphor regular icons at 16 px by default. Use bold for emphasized controls such as Add. Keep visible text for primary actions. Give every icon-only button an accessible name.
- Give the release summary the most space. Use sky for the main panel, ink for its inset, gold for the completion arc and the next review, and navy for attention. Reserve orange for follow-up and stale results.
- Use flat surfaces and whitespace to group related facts. Use shadows on overlays. Keep one visible route from each status to the next useful action.

## Color palette

[The token file](../static/nexus/src/styles/tokens.css) defines both themes. Use `var(--brand)` and the other semantic names in components. Jira can supply `--ds-*` values for neutral surfaces, typography, text, borders and danger states. The table gives CSS fallback values. Eight-digit hex includes alpha and needs the specified parent surface.

| Role | CSS token | Dark | Light |
| --- | --- | --- | --- |
| Workspace and page | `--bg-canvas`, `--bg-sunken` | `#1f1f21` | `#ffffff` |
| Sidebar and cards | `--bg-raised` | `#292b2f` | `#f2f6f9` |
| Rows inside cards | `--inset` | `#1f1f21` | `#ffffff` |
| Dialog, menu | `--bg-overlay` | `#282e33` | `#ffffff` |
| Input | `--bg-input` | `#22272b` | `#ffffff` |
| Quiet action, skeleton, subtle hover | `--bg-neutral`, `--bg-skeleton`, `--bg-subtle-hover` | `#a1bdd914` | `#0515240f` |
| Hover and divider | `--bg-neutral-hover`, `--border` | `#a6c5e229` | `#0b120e24` |
| Disabled control | `--bg-disabled` | `#bcd6f00a` | `#17171708` |
| Selection and verified surface | `--bg-selected`, `--ok-bg` | `#1f4354` | `#d6e8f1` |
| Main text | `--text` | `#b6c2cf` | `#292a2e` |
| Secondary text | `--text-subtle` | `#9fadbc` | `#505258` |
| Captions | `--text-subtlest` | `#8c9bab` | `#6b6e76` |
| Disabled text | `--text-disabled` | `#bfdbf847` | `#080f214a` |
| Inverse text | `--text-inverse` | `#1d2125` | `#ffffff` |
| Selected and verified text | `--text-selected`, `--ok-text` | `#a9d5e8` | `#174b63` |
| Primary action | `--brand` | `#7db6cf` | `#173046` |
| Primary hover | `--brand-hover` | `#97c8dd` | `#24486a` |
| Primary press | `--brand-press` | `#b4d9e9` | `#0e2030` |
| Link | `--brand-link` | `#8cc4dc` | `#1b607f` |
| Focus | `--border-focus` | `#8cc4dc` | `#2f7d9c` |
| Strong border | `--border-strong` | `#738496` | `#7d818a` |
| Field border | `--border-input` | `#738496` | `#8c8f97` |
| Hero surface | `--sky` | `#7db6cf` | `#a1c9e3` |
| Attention card | `--navy` | `#1b3a54` | `#173046` |
| Hero inset and text on sky or gold | `--ink`, `--warn-on-bold` | `#12273a` | `#12273a` |
| Verified marks and active trace | `--blue`, `--ok-bold`, `--border-selected` | `#5c9cb8` | `#5c9cb8` |
| Review and release arc | `--yellow`, `--info-bold` | `#edb943` | `#edb943` |
| Review chip | `--info-bg` / `--info-text` | `#453a1b` / `#f5d37c` | `#fbecc4` / `#624600` |
| Follow-up mark | `--warn-bold` | `#e48c35` | `#e48c35` |
| Warning chip | `--warn-bg` / `--warn-text` | `#4d3019` / `#f8bd8a` | `#fbe0c8` / `#7f3f06` |
| Failure | `--err-bg` / `--err-text` | `#42221f` / `#fd9891` | `#ffeceb` / `#ae2e24` |
| Dialog backdrop | `--blanket` | `#10121499` | `#050c1f75` |

Call `view.theme.enable()` in [main.jsx](../static/nexus/src/main.jsx). Follow Jira's `data-color-mode`, with the system scheme as fallback. Keep the UI responsive while theme information arrives. Suppress transition effects during theme changes. Use white for the large ring value and `#cfe2ee` for supporting copy on navy.

## Layout

### Type and spacing

Bundle **Hanken Grotesk Variable** locally. Fall back to the Jira body font and then the system sans-serif stack. Use `--mono` for compact issue keys and code. Give long summaries and evidence room to wrap.

| Element | Size / line height | Weight |
| --- | --- | --- |
| Large percentage | 44 / 48 px, percent symbol 20 px | 700 / 600 |
| Hero heading | 32 / 38 px, max 24ch | 700 |
| Stat number | 32 / 36 px, denominator 18 px | 700 / 600 |
| Page heading | 24 / 32 px | 700 |
| Dialog title | 22 / 28 px | 700 |
| Section heading | 18 / 24 px | 700 |
| Requirement card title | 17 / 24 px | 700 |
| Body, labels, controls | 14 / 20 px | 400 body, 600 buttons |
| Scope and notes | 13 / 20 px | 400 |
| Compact text and keys | 12 / 16 px | 400 to 600 |
| Brand subtitle and small ring | 11 px | 400 / 700 |

Use 4 px between an icon and label, 8 px between controls, 12 px for compact groups and 16 px between panels. Use 20 px inside the hero and statistics, 24 px inside standard desktop cards. Radii are 8 px for small elements, 12 px for medium elements, 20 px for cards and 999 px for pills. The progress inset uses 14 px, requirement rows 16 px and dialogs 24 px.

### Frame and breakpoints

Measure the available app frame. The [shell](../static/nexus/src/styles/shell.css) fills its width. Use `minmax(0, 1fr)` for flexible grid tracks. The [view styles](../static/nexus/src/styles/views.css) combine viewport and container queries.

| Condition | Behavior |
| --- | --- |
| Desktop | Sticky 236 px sidebar, 60 px collapsed. Top bar padding 20 / 24 / 16 px. Page gutters 24 px and bottom padding 32 px |
| 1760 px and wider | Detail uses a 368 px profile rail. Put the ledger and work side by side |
| 1181 to 1800 px | Reduce the release ring to 136 px and its number to 36 px |
| Up to 1560 px | Place each progress bar below its label and count |
| Up to 1360 px | Move decisions and the question panel below the requirements list |
| Up to 1180 px | Stack hero above four statistics in one row |
| Up to 1040 px | Collapse detail and chat to one column. Expose chat history through a menu |
| Up to 960 px | Use two columns for statistics and the guide |
| Up to 768 px | Bottom navigation with safe-area padding and 68 px workspace clearance. Move project picker above search. Use 12 px gutters, 16 px card padding, 88 px ring and bottom sheets |
| Up to 480 px | Shorten toolbar labels to Track and New |

At a **container** width of 1080 px or less, hide minor journey stops. At 920 px, hide the Next column. At 640 px, stack ledger content and remove the list header and owner column. At 560 px, center the four main markers and wrap their captions.

## Components

| Component | Construction and behavior |
| --- | --- |
| [Sidebar](../static/nexus/src/Sidebar.jsx) | Brand, collapse toggle, project picker, Workspace destinations, Status queue counts, contextual Assistant prompt and the signed-in user with their role. Keep all destinations keyboard accessible when collapsed |
| [Role dialog](../static/nexus/src/RoleDialog.jsx) | Welcome screen with the logo until a role is chosen: no close button, Escape has no effect. Later it opens from the sidebar name or the phone role button, lists the people in each role and gives Jira admins Add role and an inline delete confirmation |
| [Swap](../static/nexus/src/Swap.jsx) | Changes AI results in place. The old content fades out in 140 ms, the new one fades in, and the height follows in 360 ms. Use it wherever a panel changes between waiting, result and form |
| [Voice panel](../static/nexus/src/VoicePanel.jsx) | Floats above the page and above open dialogs, so the user sees what a command does. An animated ribbon expands when the panel opens. It follows microphone volume or transcript changes while listening, sweeps violet during processing and pulses gold on speech events during playback. The status label remains visible when motion is reduced. A bar below the transcript shows when speech will be submitted. Gold numbers mark controls on request. Always show when NEXUS is listening. Keep “Hey NEXUS” off by default. Fixed questions and the words for yes, no, save, close, back, stop and numbers exist for English, Mandarin, Spanish, French, Japanese and Indonesian in [voicePhrases.js](../static/nexus/src/lib/voicePhrases.js) and [voiceWords.js](../static/nexus/src/lib/voiceWords.js) |
| [Voice confirmation](../static/nexus/src/VoiceConfirm.jsx) | Opens before voice presses a submit button in a dialog, a `.btn-danger` button or a control with `data-voice="confirm"`. Lists what will be saved, reads the question aloud and accepts a click or a spoken yes or no. Use `data-voice="direct"` only for a submit button that saves nothing |
| [Trace graph](../static/nexus/src/TraceGraph.jsx) | Requirement, criteria, tasks and pull requests from left to right, one band for each requirement. A solid line is current, a dashed orange line needs a recheck, a dotted line has nothing yet. Dashed boxes show gaps. Dim everything outside the path of the box in focus. Scroll sideways on phones |
| [Checkbox](../static/nexus/src/Checkbox.jsx) and [Dropdown](../static/nexus/src/Dropdown.jsx) | Use these instead of browser controls, so that forms follow the theme |
| [Plan dialog](../static/nexus/src/PlanDialog.jsx) | Notes from voice or text become editable drafts. Likely duplicates start unselected. Create in Jira only after confirmation and continue safely after an error |
| [Shared chat](../static/nexus/src/SharedChat.jsx) | Own questions right, others left, each with name and time. Gold chip for the audience. Private chats show **Only you** |
| [Topbar](../static/nexus/src/Topbar.jsx) | Title and scope left. Search up to 320 px, Refresh, Track issue and New requirement right. Detail swaps scope for breadcrumb and previous/next controls |
| [Buttons and fields](../static/nexus/src/styles/controls.css) | Pill buttons with 8 × 16 px padding, 36 px minimum height and 40 px toolbar height. Use primary for creation, ink on sky, subtle for secondary actions. Preserve visible labels and disabled states |
| [Dropdown](../static/nexus/src/Dropdown.jsx) | A combobox controls a listbox. Show selection, keyboard highlight and a check. Support arrows, Home, End, Enter, Space, Escape and outside click. Keep the active option visible |
| [ProgressRing](../static/nexus/src/ProgressRing.jsx) | SVG with 100-unit viewBox, radius 42, stroke 10 and round caps. One gold arc for a release. Four arcs for a requirement, blue in lists and gold in the detail profile. Use text alongside color |
| [Requirement row](../static/nexus/src/RequirementList.jsx) | Requirement, Owner, Trace, Next and Step. Minimum 72 px tall. Use a 48 px ring, issue key, relative time and text badge. Keep separate actions independently focusable |
| [Dialogs](../static/nexus/src/Dialog.jsx) | Native modal with title, labeled fields, inline errors and explicit submit. Width up to 560 px. Keep drafts on recoverable failures. Block duplicate submission. Confirm removal of saved evidence |
| Feedback | Use a skeleton for first load, a busy refresh icon for an existing view, status announcements for saves and an alert with recovery for errors. Keep an inaccessible issue distinct from an empty scope |

## Screens

### Release overview

The desktop top grid has two equal halves. On the left, place a sky panel at least 280 px tall. Its ink inset holds a 176 px circular ring. On the right, place a two-by-two grid of Next up, Open delivery tasks, Ready for review and Needs attention. Keep the first two neutral, the third gold and the last navy.

1. Count verified requirements as done. Use `Math.floor(done / total * 100)` for the large ring. In the supplied Jira example, 4 of 17 produces **23%**. Show 13 remaining. The screenshot above has a different sample history.
2. Count distinct linked task keys for Delivery tasks. Count only current results for Criteria proven. Keep these totals separate from verified requirements.
3. **Show what is left** opens the Not done queue. When all are verified, offer **Show requirements**. For zero rows, offer create, track and draft actions instead of a percentage.
4. Prioritize a ready reviewer decision in Next up. Follow with stale results, changes, unreadable traces or follow-up, then other unfinished work. Show verified rows last.
5. Put **Release journey** across the entire width. For each stop, count requirements that passed that stop and every earlier one. Label the first incomplete major stop. The count can only stay level or decrease across the journey.
6. Below the journey, use a flexible requirements list and a side column at least 320 px wide or 26%. Page seven requirements and three recent decisions at a time. Keep **Ask about this release** below decisions.

| Journey stop | Completion rule |
| --- | --- |
| **Criteria written** | Valid saved trace and one or more criteria |
| Work linked | At least one Jira link |
| Work started | All linked tasks are in progress or Done |
| **Work done** | All linked issues are readable and Done |
| Evidence recorded | Every criterion has a recorded observation |
| **Evidence current** | All recorded observations still match the requirement and work |
| **Signed off** | Latest applicable decision verifies the current evidence |

The four bold stops form the compact trace. The [progress rules](../static/nexus/src/lib/progress.js) give each a quarter of a requirement ring. Add 1 for written criteria, the fraction of linked tasks done, the fraction of criteria with current evidence and 1 for verification. Multiply by 25 and round to the nearest integer. Empty denominators contribute zero. A fully evidenced requirement awaiting review shows **75%**.

### Requirements

![Requirements on a 390 px mobile viewport](design-system/requirements-mobile.png)

[Requirements](../static/nexus/src/Requirements.jsx) defaults to Cards. Persist Cards or List in `nexus.requirements-view`. Use a responsive grid of cards with a minimum preferred width of 320 px, a 60 px ring, stage, next action, owner and four trace points. Preserve the selected queue while switching modes.

Search the active set by key, summary, stage, assignee or linked key. The latest 50 matching Jira requirements define the available scope. Indicate when more exist. A search with zero matches should offer a reset. An empty project should explain how to begin tracking.

Default queues are **Needs attention**, **Ready for review** and **Verified**. Not done combines the first two. In [Customize queues](../static/nexus/src/QueueEditor.jsx), allow a name up to 40 characters, a color, stages, Jira statuses and owner. Apply filters together. A custom queue may overlap another. Calculate overview totals independently of personal filters.

### Requirement detail

![Requirement detail with a sky profile, progress trace, criteria and delivery work](design-system/requirement-detail.png)

[Detail](../static/nexus/src/Detail.jsx) uses a 336 px profile rail on desktop. Put the next useful action below the sky profile. The main area holds the trace, **Criteria and evidence**, **Sign-off history** and **Delivery work**. Keep the Jira workflow status visible alongside the review stage. Previous and next controls follow the loaded board order.

Each criterion needs its wording, observation, source task, timestamp and current state. Keep a link to the original issue. Show unavailable work explicitly. Use **AI is wrong** to let the reviewer add context and request a recheck. An AI assessment remains advisory. It never verifies a requirement or transitions an issue.

### Assistant

![Assistant with conversation history and suggested questions](design-system/assistant.png)

![Map from requirements through criteria and tasks to pull requests, with one path lit up](design-system/map.png)

![Voice confirmation that lists a decision before it is saved](design-system/voice-confirmation.png)

[Assistant](../static/nexus/src/Assistant.jsx) uses a 300 px history column and flexible conversation. Keep the composer reachable, retain the reader's position in older messages and scroll within the thread. Preserve unsent text while an answer is pending. Every chat answers independently, and people in a shared chat can ask at the same time. Offer retry for a failed response and confirmation for deletion. Show a save failure even when the answer itself succeeded.

Use the current requirement digest to answer questions. Suggested actions can open a known issue, propose criteria or prefill a new requirement. The user reviews the form and explicitly saves. Preserve the question and human decision as separate interactions.

## Review rules

Follow [trace.js](../static/nexus/src/lib/trace.js) and [jira.js](../static/nexus/src/lib/jira.js). Use the signed-in reviewer's Jira access for reads, writes and transitions.

1. **Define.** Create a Jira issue with a summary up to 240 characters, or track an existing key while retaining its labels. Add `nexus-requirement`. Accept 1 to 10 unique criteria, one per line, up to 240 characters each.
2. **Deliver.** Link existing or newly created work. Reject self-links and duplicates. Jira's Done status category determines completion. A missing task blocks sign-off. If creation succeeds but linking fails, keep the new key for retry.
3. **Prove.** Choose a visible task. Record 10 to 400 characters describing the observed result. An optional public HTTPS reference can contain up to 600 characters. Reviewers open the reference themselves. Never send credentials in a URL or store secrets in an observation.
4. **Decide.** Require a signed-in actor and 10 to 400 characters of reasoning. Support Verified, Needs follow-up, Accepted risk and No action needed. Verification requires visible linked work, all work Done and current evidence for every criterion. Only a matching verified decision counts as done.
5. **Recheck.** Preserve evidence for unchanged criteria. Changes to requirement summary or description affect every result. Changes to task identity, summary, status or update time affect evidence tied to that work. Changing the link set invalidates the decision. Keep earlier reviews visible. A separate Jira transition moves a verified issue through its workflow.

### Data boundaries

| Data | Location and limits |
| --- | --- |
| Requirement | Jira issue property `com.codegeist.nexus.trace`, version 1. Criteria, current proof and last 20 decisions. Guard serialized writes at 32,000 bytes. Read legacy `com.codegeist.nexus.review-history` for display |
| Personal queues | Jira user property `com.codegeist.nexus.queues`. Validate names, stages, statuses, colors and ownership before use |
| Chat | User property `com.codegeist.nexus.chats` stores index and counters. `com.codegeist.nexus.chat.<id>` stores each thread. Keep at most 100 chats and trim messages to the storage budget |
| AI checks | Local evidence and task review caches use account and issue identifiers. Validate signatures and verdicts before reuse. Keep caches separate from Jira decisions |
| Runtime | Forge bridge for Jira, [resolvers](../src/index.js) for `assistant`, `voiceCommand`, `checkEvidence`, `reviewTasks`, `codeActivity`, `breakDown`, roles and shared chats. Keep shared data in Forge storage and check access on the server for every request. Use the configured Forge model. Keep model credentials out of the browser |

Treat issue text, comments, saved properties and model output as untrusted data. Render text through React. Validate suggested keys and actions. A stale revision requires a refresh before saving. Preserve unreadable data and show a recovery message. Concurrent Jira property writes are not atomic.

## Performance

| Interaction | Rule |
| --- | --- |
| Startup | Render the shell while Jira applies its theme. Load the profile and roles separately from projects and the dashboard, which arrive together. Load the other pages and windows in the background once the board is ready, so that a click never waits for the network |
| Project changes | Discard late responses. Never combine writes |
| Refresh | Fetch again on Refresh, on return from detail and after a save. Keep the previous board visible while it loads. Allow immediate retry after failure |
| Detail | Show the board preview while fetching fresh issue data. Merge the result by key. Always re-read the revision for guarded changes |
| Search and lists | Update input and filter on every change. Submit and clear immediately. |
| Jira reads | Share identical requests in flight. Search linked keys in batches of 50, up to three batches at once per load. Limit task context reads to six concurrently |
| AI | Reuse matching checks. Review up to 12 tasks in groups of four, with up to three recent comments per task. The Assistant uses up to 50 requirements and six prior messages. Answer every chat at once. Forge allows 100 AI requests per minute for each site, and NEXUS allows 60 per person per hour and 150 per site per day. Voice commands that match a visible control or an issue key need no AI |
| Chat sync | Connect history once the profile loads. Poll every 20 seconds only while visible in Assistant. Refresh on focus and when the page becomes visible. Use account-specific cross-tab notifications. Shared chats: poll the list every 60 seconds and the open chat every 10, or every 4 while someone is asking |
| Motion | Use `--ease` at `cubic-bezier(0.22, 1, 0.36, 1)`. Skip superseded view transitions. Honor reduced motion. Never depend on animation for correctness |

## Build from zero

### Architecture and order

1. Use Node.js 26, npm and a Forge CLI set up for your development account. For a clean implementation with a distinct identity, start in an empty parent directory with `forge create -t jira-global-page-ui-kit nexus-rebuild`. Confirm the directory is unused first. Keep the new app ID. Follow the NEXUS Custom UI configuration below for the page.
2. Use [manifest.yml](../manifest.yml) as the structural reference. Declare `jira:globalPage` with key `nexus-home`, layout `blank`, resource `main` at `static/nexus/build` and resolver `index.handler`. Use `nodejs26.x`, ARM64 and 256 MB. The current scopes are `read:jira-work`, `read:jira-user`, `write:jira-work`, `storage:app`, `read:graph:issue:jira` and `read:graph:pull-request:external`. Keep deployment identities separate.
3. Follow [root dependencies](../package.json) for Forge resolver and LLM packages. Follow the [UI package](../static/nexus/package.json) for React 18, React DOM, Forge bridge, Vite 8, Phosphor and Hanken Grotesk. Bundle with [relative asset paths](../static/nexus/vite.config.js). Preserve both lockfiles.
4. Start with [main.jsx](../static/nexus/src/main.jsx), the error boundary and theme. Load tokens first, then controls, shell, views, dialog, pager, safety and motion. Build the sidebar and top bar before the page content.
5. Implement trace validation and progress calculation first. Then add [the workspace](../static/nexus/src/App.jsx), scope selection, the release board, queues, requirement detail and write dialogs. Verify the full review cycle without AI.
6. Add the advisory checks, Assistant and per-user storage. Use [the test bridge](../tests/ui/bridge.js) for sample data. Production uses the Forge bridge in Jira. Do not ship the sample adapter in the production bundle.

### Reproduce this repository

Run from the app root. UI tests require Python, Playwright and Google Chrome. The [test configuration](../tests/ui/vite.config.mjs) supplies the test bridge and Jira themes.

```sh
npm ci
npm --prefix static/nexus ci
npm test
npm run build
npm run test:ui
```

For an authorized development site, authenticate locally, lint, deploy, then install. Substitute the site name and keep credentials outside the repository. Use `--upgrade` for an existing installation when its permissions change.

```sh
forge login
forge lint
forge deploy --non-interactive -e development
forge install --non-interactive --site <site>.atlassian.net --product jira --environment development
```

## Acceptance checks

- [ ] Check dark and light themes, a live theme switch and a failed theme lookup. Verify text contrast, visible focus, control names and reduced motion.
- [ ] Inspect the shell at 320, 390, 600, 768, 1024, 1200, 1366, 1440, 1920, 2163 and 2560 px. Check long keys, names, evidence, menus and bottom navigation.
- [ ] For 4 of 17 verified, expect 23% and 13 remaining. For 2 ready and 11 needing attention, the default queue counts should sum to 17 including the verified group.
- [ ] Change project rapidly, search by key, clear, switch views, open detail and return. Check lazy requests, stale responses, refresh bursts and empty results.
- [ ] Create or track an issue, link work, record observations and sign off. Change one criterion. Only affected results need fresh evidence. Preserve the earlier decision.
- [ ] Exercise denied access, unknown property format, missing links, changed revisions, AI quota failures and chat sync failures. A failed read must never imply verification.
- [ ] Verify the build in an installed development site before release. Compare the app viewport to the references and confirm that Jira supplies the outer chrome.
