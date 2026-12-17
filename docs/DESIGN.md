# NEXUS Product Design

## Product Promise

NEXUS shows which requirements a change affects, what implementation evidence supports each requirement, and which gaps still block a confident release.

**Elevator pitch:** Trace every requirement to evidence. Ship with confidence.

## Audience

Software teams that deliver against changing requirements across Atlassian and development tools. Jira users are the primary operators. Teammates who use non-Atlassian tools should still recognize familiar concepts and inspect shared evidence without learning Atlassian-specific jargon.

## Core User Journey

1. A team selects a Jira project and connects relevant requirement sources.
2. NEXUS builds a trace from requirements to Jira work, acceptance criteria, and implementation evidence.
3. A requirement changes; NEXUS marks linked work and evidence as potentially stale.
4. A developer links a Bitbucket pull request or commit as implementation evidence.
5. NEXUS checks whether each acceptance criterion has supporting evidence and shows the source beside every result.
6. A reviewer resolves, accepts, or dismisses each gap with a recorded reason.
7. A release view summarizes verified coverage, stale links, open gaps, and related incidents.

## Information Architecture

- **Project overview:** release readiness, coverage, stale evidence, open gaps, and recent decisions.
- **Requirements:** requirement list, source, acceptance criteria, linked work, evidence, and change history.
- **Evidence:** commits, pull requests, Jira work, and incident links grouped by requirement.
- **Gaps:** missing, stale, or unclear evidence with an owner and decision history.
- **Releases:** a point-in-time readiness summary with unresolved gaps and affected requirements.
- **Activity:** auditable changes, checks, overrides, and source links.

Keep navigation and state terminology consistent across Jira surfaces and any future non-Atlassian view. Always show where evidence came from and when it was last checked.

## Product Rules

- Jira is the Atlassian-first project home and the first integration to implement.
- Confluence supplies specifications when a team needs it; it is not required for a useful Jira-only demo.
- Bitbucket supplies code-change evidence. A linked pull request is evidence of a change, not proof that code is correct.
- JSM incidents close the feedback loop by linking production issues to affected requirements and releases.
- Rovo or MCP must use the same source-backed actions and audit trail as the UI.
- External tools are connectors into the same workflow, not a separate product identity, account system, or project store in the competition build.
- AI results remain suggestions until supported by inspectable evidence and human decisions.

## Competition Demo

Show one realistic change from beginning to end:

1. Change an acceptance criterion.
2. Show impacted Jira work and evidence marked stale.
3. Link a Bitbucket change and inspect its source.
4. Show one verified criterion and one concrete uncovered gap.
5. Record a reviewer decision and show the updated release-readiness summary and activity record.

The demo must use working app behavior and judge-accessible sample data. Avoid slides that imply unimplemented integrations are already available.

## Codegeist Submission

- Primary category: Apps for Software Teams.
- Required judge path: installation link plus concise instructions to test the complete workflow.
- Required video: public YouTube demo under five minutes.
- Bonus categories are targets only when the shipped app contains the relevant working Forge module: Rovo/Assignable Agents, Atlassian MCP, Teamwork Graph, or Marketplace publication.
- Optimize the submission across all five equally weighted criteria: technological implementation, design, potential impact, innovation/idea, and presentation.

## Acceptance Criteria

- A judge can install and open the Forge app in the documented environment.
- A user can inspect a sample requirement, linked Jira work, implementation evidence, and an unresolved gap.
- Changing requirement content visibly invalidates or marks prior evidence for review.
- Every verification result links to its source and shows when it was checked.
- A reviewer can record a decision, and the project overview reflects it.
- The English README and under-five-minute demo describe only behavior that works.

## Explicit Non-Goals For The First Submission

- Standalone non-Atlassian authentication or project hosting.
- Broad support for every Atlassian product before the core workflow works.
- Autonomous code changes, automatic gap dismissal, or claims that AI proves code correctness.
- Teamwork Graph integration unless a verified API capability materially improves the demo.

## Current Implementation State

The working Jira flow creates or tracks a requirement, links existing or new work, offers available Jira transitions and records an observed result per criterion. Each result has a linked Jira issue and an optional HTTPS reference. The dashboard reports coverage and human decisions for up to 50 matching requirements. The detail view displays up to 20 decisions including earlier reviews.

Verification requires current evidence for every criterion, visible linked work in the Done category and a matching reviewer decision. A fingerprint compares the requirement's summary and description, criterion wording and the referenced work's identity, status, summary and update timestamp. The reviewer must check changed results again. NEXUS does not enforce transitions made directly in Jira.

The broader journey above describes the product direction. Direct Bitbucket inspection, Confluence import, release records, JSM incidents and Rovo or MCP tools remain future work.
