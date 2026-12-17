# Devpost Submission Draft

## Project Name

NEXUS

## Elevator Pitch

Trace every requirement to evidence. Ship with confidence.

## Category

Apps for Software Teams

## About the Project

```markdown
## Inspiration

Teams track requirements and delivery work in Jira, but it is easy for a requirement to have no linked implementation task. That gap is hard to spot when teams review work near a release.

## What NEXUS does

NEXUS is an Atlassian Forge app that brings requirement traceability and human review into Jira. It finds issues labeled `nexus-requirement`, shows linked delivery issues and statuses, counts missing work links, and flags requirements updated after their linked work. Reviewers can record a decision and reason on the requirement issue, then inspect the saved history.

The current app uses live Jira data visible to the signed-in user. The timestamp comparison is a review signal, not proof that code is stale. A Jira link does not prove code correctness. NEXUS does not yet inspect Bitbucket pull requests, manage releases, or connect incidents.

## How we built it

NEXUS runs on Atlassian Forge with Jira UI Kit. Its global page uses the Forge bridge to read Jira as the current user. Jira permissions control which issues appear and whether a reviewer can save a decision. The app stores review history in Jira issue properties and sends no project data to an external service.

## Challenges

The key design challenge is keeping traceability useful without overstating what a link or timestamp proves. NEXUS shows observable Jira relationships, links to their source issues, and keeps reviewer decisions inspectable.

## What's next

The next step is to connect Jira requirements to Bitbucket pull-request evidence and bring release and incident context into the same review trail.
```

## Built With

- Atlassian Forge
- Jira Cloud
- Forge UI Kit
- JavaScript
- React

## Try It Out Links

- Installation link: add the Forge-generated judge installation URL after sharing the app.
- Source code: add the public repository URL if the repository is made public.

## Project Media

- Thumbnail: `assets/devpost/nexus-logo-simple.png`
- Demo video: add the public YouTube URL after recording a video under five minutes.

## Bonus Prize

Do not select a bonus category until the submitted app includes and demonstrates the corresponding working module.
