import React, { useEffect, useState } from 'react';
import ForgeReconciler, {
  Badge,
  Box,
  Button,
  Heading,
  Inline,
  Link,
  SectionMessage,
  Stack,
  Text,
} from '@forge/react';
import { requestJira } from '@forge/bridge';

function RequirementRow({ requirement }) {
  // Jira issue links are the traceability relationship this first app slice can verify directly.
  const linkedIssues = (requirement.fields.issuelinks ?? []).flatMap((link) => [
    link.inwardIssue,
    link.outwardIssue,
  ]).filter(Boolean);

  return (
    <Box padding="space.150" backgroundColor="color.background.neutral.subtle">
      <Stack space="space.100">
        <Inline space="space.100" alignBlock="center">
          <Link href={`/browse/${requirement.key}`}>{requirement.key}</Link>
          <Badge>{linkedIssues.length ? 'Work linked' : 'No work linked'}</Badge>
        </Inline>
        <Text>{requirement.fields.summary}</Text>
        {linkedIssues.length ? (
          <Stack space="space.050">
            {linkedIssues.map((issue) => (
              <Link key={issue.key} href={`/browse/${issue.key}`}>
                {issue.key}: {issue.fields.summary} ({issue.fields.status?.name ?? 'Unknown'})
              </Link>
            ))}
          </Stack>
        ) : (
          <Text>Gap: link this requirement to its delivery issue in Jira.</Text>
        )}
      </Stack>
    </Box>
  );
}

function App() {
  const [projectCount, setProjectCount] = useState(null);
  const [requirements, setRequirements] = useState([]);
  const [loadError, setLoadError] = useState('');
  const [refreshCount, setRefreshCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [gapsOnly, setGapsOnly] = useState(false);

  useEffect(() => {
    // Ignore late responses after refresh or unmount so older requests cannot replace newer state.
    let active = true;

    async function loadJiraData() {
      setLoading(true);
      setLoadError('');

      try {
        const [projectResponse, requirementResponse] = await Promise.all([
          requestJira('/rest/api/3/project/search?maxResults=1'),
          // Keep the search bounded and let Jira enforce the current user's browse permissions.
          requestJira(
            `/rest/api/3/search/jql?jql=${encodeURIComponent('labels = "nexus-requirement" ORDER BY updated DESC')}&maxResults=50&fields=summary,status,updated,issuelinks`,
          ),
        ]);

        if (!projectResponse.ok || !requirementResponse.ok) {
          throw new Error(
            `Jira returned ${projectResponse.status} for projects and ${requirementResponse.status} for requirements.`,
          );
        }

        const [projectResult, requirementResult] = await Promise.all([
          projectResponse.json(),
          requirementResponse.json(),
        ]);

        if (active) {
          setProjectCount(projectResult.total ?? projectResult.values?.length ?? 0);
          setRequirements(requirementResult.issues ?? []);
        }
      } catch (error) {
        if (active) {
          setLoadError(error.message || 'Could not load Jira project data.');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadJiraData();
    return () => {
      active = false;
    };
  }, [refreshCount]);

  // Count only issue links; a Jira link is not proof that code satisfies its requirement.
  const linkedRequirementCount = requirements.filter((requirement) =>
    (requirement.fields.issuelinks ?? []).some((link) => link.inwardIssue || link.outwardIssue),
  ).length;
  const gapCount = requirements.length - linkedRequirementCount;
  const visibleRequirements = requirements.filter((requirement) => {
    const hasLinkedWork = (requirement.fields.issuelinks ?? []).some(
      (link) => link.inwardIssue || link.outwardIssue,
    );
    return gapsOnly ? !hasLinkedWork : true;
  });

  return (
    <Box padding="space.300">
      <Stack space="space.300">
        <Stack space="space.100">
          <Heading size="xlarge">NEXUS</Heading>
          <Text>Trace every requirement to evidence. Ship with confidence.</Text>
        </Stack>

        {loadError ? (
          <SectionMessage appearance="warning" title="Jira data unavailable">
            <Text>{loadError}</Text>
          </SectionMessage>
        ) : (
          <SectionMessage appearance="information" title="Connected to Jira">
            <Text>
              {projectCount === null
                ? 'Loading Jira project context…'
                : `${projectCount} Jira projects are available to your account.`}
            </Text>
          </SectionMessage>
        )}

        <Stack space="space.100">
          <Heading size="large">Release readiness</Heading>
          <Inline space="space.200">
            <Text>{requirements.length} tracked requirements</Text>
            <Text>{linkedRequirementCount} with linked work</Text>
            <Text>{gapCount} missing work links</Text>
          </Inline>
        </Stack>

        <Stack space="space.150">
          <Heading size="medium">Requirement traceability</Heading>
          <Text>Track Jira issues with the nexus-requirement label.</Text>
          <Inline space="space.100">
            <Button appearance={gapsOnly ? 'default' : 'subtle'} onClick={() => setGapsOnly(false)}>
              All ({requirements.length})
            </Button>
            <Button appearance={gapsOnly ? 'default' : 'subtle'} onClick={() => setGapsOnly(true)}>
              Missing links ({gapCount})
            </Button>
            <Button appearance="subtle" onClick={() => setRefreshCount((count) => count + 1)}>
              Refresh
            </Button>
          </Inline>
          {loading ? (
            <Text>Loading requirements from Jira…</Text>
          ) : loadError ? null : requirements.length ? (
            visibleRequirements.length ? visibleRequirements.map((requirement) => (
              <RequirementRow key={requirement.key} requirement={requirement} />
            )) : (
              <SectionMessage appearance="success" title="No missing work links">
                <Text>Every tracked requirement currently has at least one linked Jira issue.</Text>
              </SectionMessage>
            )
          ) : (
            <SectionMessage appearance="information" title="No tracked requirements yet">
              <Text>
                Add the nexus-requirement label to a Jira issue. Link it to delivery work to
                surface missing traceability.
              </Text>
            </SectionMessage>
          )}
        </Stack>

      </Stack>
    </Box>
  );
}

ForgeReconciler.render(<App />);
