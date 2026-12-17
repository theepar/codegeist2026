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

NEXUS is an Atlassian Forge app that brings requirement traceability into Jira. It finds Jira issues labeled `nexus-requirement`, shows their linked delivery issues and statuses, and counts requirements with missing work links. Every row links back to its Jira source.

The current app uses live Jira data visible to the signed-in user. It does not claim that a Jira issue link proves code correctness. Bitbucket pull-request evidence, stale-change detection, release records, and incident feedback are planned extensions, not current features.

## How we built it

NEXUS runs on Atlassian Forge with Jira UI Kit. Its global page uses the Forge bridge to query Jira as the current user, so Jira permissions still control which projects and issues appear. The app requests the Jira work-read scope and does not send project data to an external service.

## Challenges

The key design challenge is keeping traceability useful without overstating what a link proves. NEXUS reports observable Jira relationships and points reviewers back to the source issues.

## What's next

The next step is to connect Jira requirements to Bitbucket pull-request evidence and show reviewers which links need another check after a requirement changes.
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
