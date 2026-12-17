# Judge Test Guide

## Prerequisites

- An Atlassian Cloud site with Jira Software.
- Permission to browse the project and its issues.
- NEXUS installed on the site through the Forge installation link.

## Prepare Jira Data

1. Create or choose a Jira project.
2. Create one issue for a requirement and add the `nexus-requirement` label.
3. Create a delivery issue in the same project.
4. Link the delivery issue to the requirement using any Jira issue link type.
5. Optionally create another labeled requirement without a linked issue to see the traceability gap.

## Try NEXUS

1. Open Jira and select **Apps > NEXUS**.
2. Review the Jira project context and requirement counts.
3. Open a requirement from the list to inspect its source issue.
4. Follow linked delivery issues and compare their Jira status.
5. Select **Needs attention** to focus on missing links and requirements changed after linked work.
6. Add or remove an issue link in Jira, then select **Refresh**.
7. Confirm the linked-work and attention counts update.

## Current Scope

NEXUS currently reads Jira project and issue data as the signed-in user. It tracks the latest 50 requirement issues by label, reports missing Jira work links, and flags requirements updated more than one minute after linked work. The timestamp comparison is a review signal, not proof that implementation evidence is stale. Bitbucket pull-request verification, release records, and incident linking are planned and are not part of this build yet.
