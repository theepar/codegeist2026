# NEXUS Privacy Notice

Last updated: December 17, 2026

## Data NEXUS reads

NEXUS reads Jira project and issue data that the signed-in user is allowed to view. This includes issue keys, summaries, statuses, update timestamps, and issue links. NEXUS uses this data to display requirement traceability in Jira.

## Data NEXUS writes

When a reviewer saves a decision, NEXUS writes a Jira issue property on the selected requirement. The property contains the decision, the review reason entered by the user, the timestamp, the review signal, and the reviewer's Atlassian account ID. NEXUS retains the latest 20 decisions on each issue. Saving a new decision replaces older entries beyond that limit.

The property remains in the customer's Jira site if NEXUS is uninstalled. The site administrator controls access to the issue and its properties. To remove a property, an administrator can delete `com.codegeist.nexus.review-history` from the Jira issue using Jira's issue property REST API.

## Storage and sharing

NEXUS does not send Jira data to an external service or store it in a NEXUS-operated database. Jira data remains in the customer's Atlassian Cloud site. Atlassian processes data under its own privacy terms.

## Permissions

Jira permissions control which issue data a user can read. A reviewer needs Jira's Edit Issues permission on the requirement to save a decision. NEXUS does not use account IDs for authentication or authorization.

## Contact

For questions or support, open an issue in the [NEXUS GitHub repository](https://github.com/theepar/codegeist2026/issues).
