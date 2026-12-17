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

const UPDATE_GRACE_PERIOD_MS = 60_000;

function getLinkedIssues(requirement) {
  return requirement.linkedIssues ?? [];
}

function getLinkedIssueKeys(requirement) {
  return (requirement.fields.issuelinks ?? []).flatMap((link) => [
    link.inwardIssue?.key,
    link.outwardIssue?.key,
  ]).filter(Boolean);
}

function isRequirementStale(requirement) {
  const linkedIssues = getLinkedIssues(requirement);
  if (!linkedIssues.length) return false;

  const latestLinkedUpdate = Math.max(
    ...linkedIssues.map((issue) => Date.parse(issue.fields.updated ?? '') || 0),
  );
  // A short grace period avoids flagging near-simultaneous Jira link updates as stale changes.
  return Date.parse(requirement.fields.updated ?? '') > latestLinkedUpdate + UPDATE_GRACE_PERIOD_MS;
}

function RequirementRow({ requirement }) {
  // Jira issue links show traceability, not proof that code satisfies a requirement.
  const linkedIssues = getLinkedIssues(requirement);
  const linkedIssueKeys = getLinkedIssueKeys(requirement);
  const stale = linkedIssues.length > 0 && isRequirementStale(requirement);
  const status = !linkedIssueKeys.length
    ? 'No work linked'
    : !linkedIssues.length
      ? 'Linked work not visible'
    : stale
      ? 'Review changed requirement'
      : 'Work linked';

  return (
    <Box padding="space.150" backgroundColor="color.background.neutral.subtle">
      <Stack space="space.100">
        <Inline space="space.100" alignBlock="center">
          <Link href={`/browse/${requirement.key}`}>{requirement.key}</Link>
          <Badge>{status}</Badge>
        </Inline>
        <Text>{requirement.fields.summary}</Text>
        {!linkedIssueKeys.length ? (
          <Text>Gap: link this requirement to its delivery issue in Jira.</Text>
        ) : !linkedIssues.length ? (
          <Text>Jira hides linked delivery issues from your current account permissions.</Text>
        ) : stale ? (
          <Text>Review: this requirement changed after its latest linked issue update.</Text>
        ) : (
          <Text>Linked work was updated after this requirement.</Text>
        )}
        {linkedIssues.map((issue) => (
          <Link key={issue.key} href={`/browse/${issue.key}`}>
            {issue.key}: {issue.fields.summary} ({issue.fields.status?.name ?? 'Unknown'})
          </Link>
        ))}
      </Stack>
    </Box>
  );
}

function MetricCard({ label, value, detail }) {
  return (
    <Box padding="space.200" backgroundColor="color.background.neutral.subtle">
      <Stack space="space.050">
        <Text weight="bold">{label}</Text>
        <Heading size="large">{value}</Heading>
        <Text>{detail}</Text>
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
  const [needsAttentionOnly, setNeedsAttentionOnly] = useState(false);

  useEffect(() => {
    // Ignore late responses after refresh or unmount so old requests cannot replace current data.
    let active = true;

    async function loadJiraData() {
      setLoading(true);
      setLoadError('');

      try {
        const [projectResponse, requirementResponse] = await Promise.all([
          requestJira('/rest/api/3/project/search?maxResults=1'),
          // Jira applies the signed-in user's browse permissions to this bounded label search.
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
        const rawRequirements = requirementResult.issues ?? [];
        const linkedIssueKeys = [...new Set(
          rawRequirements.flatMap((requirement) =>
            (requirement.fields.issuelinks ?? []).flatMap((link) => [
              link.inwardIssue?.key,
              link.outwardIssue?.key,
            ]).filter((key) => typeof key === 'string' && /^[A-Z][A-Z0-9]+-\d+$/.test(key)),
          ),
        )].slice(0, 100);

        let linkedIssues = [];
        if (linkedIssueKeys.length) {
          const linkedIssueJql = `key in (${linkedIssueKeys.map((key) => `"${key}"`).join(',')})`;
          const linkedIssueResponse = await requestJira(
            `/rest/api/3/search/jql?jql=${encodeURIComponent(linkedIssueJql)}&maxResults=100&fields=summary,status,updated`,
          );
          if (!linkedIssueResponse.ok) {
            throw new Error(`Jira returned ${linkedIssueResponse.status} for linked delivery issues.`);
          }
          linkedIssues = (await linkedIssueResponse.json()).issues ?? [];
        }

        const linkedIssueMap = new Map(linkedIssues.map((issue) => [issue.key, issue]));
        const enrichedRequirements = rawRequirements.map((requirement) => ({
          ...requirement,
          linkedIssues: (requirement.fields.issuelinks ?? []).flatMap((link) => [
            link.inwardIssue?.key,
            link.outwardIssue?.key,
          ]).map((key) => linkedIssueMap.get(key)).filter(Boolean),
        }));

        if (active) {
          setProjectCount(projectResult.total ?? projectResult.values?.length ?? 0);
          setRequirements(enrichedRequirements);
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

  // The app uses Jira issue state as an inspectable signal, never as a code-quality verdict.
  const linkedRequirementCount = requirements.filter(
    (requirement) => getLinkedIssueKeys(requirement).length > 0,
  ).length;
  const gapCount = requirements.length - linkedRequirementCount;
  const staleCount = requirements.filter(isRequirementStale).length;
  const inaccessibleCount = requirements.filter((requirement) =>
    getLinkedIssueKeys(requirement).length > 0 && getLinkedIssues(requirement).length === 0,
  ).length;
  const attentionCount = gapCount + staleCount + inaccessibleCount;
  const visibleRequirements = requirements.filter((requirement) =>
    needsAttentionOnly
      ? getLinkedIssueKeys(requirement).length === 0 ||
        getLinkedIssues(requirement).length < getLinkedIssueKeys(requirement).length ||
        isRequirementStale(requirement)
      : true,
  );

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
          <Inline space="space.150" shouldWrap>
            <MetricCard
              label="Requirements"
              value={loading ? '—' : requirements.length}
              detail="Latest 50 with the NEXUS label"
            />
            <MetricCard
              label="Linked work"
              value={loading ? '—' : linkedRequirementCount}
              detail="Requirement issues with Jira links"
            />
            <MetricCard
              label="Missing links"
              value={loading ? '—' : gapCount}
              detail="Requirements with no linked issue"
            />
            <MetricCard
              label="Needs review"
              value={loading ? '—' : staleCount + inaccessibleCount}
              detail="Changed requirement or hidden linked work"
            />
          </Inline>
        </Stack>

        <Stack space="space.150">
          <Heading size="medium">Requirement traceability</Heading>
          <Text>Track Jira issues with the nexus-requirement label. Latest 50 shown.</Text>
          <Inline space="space.100">
            <Button appearance={needsAttentionOnly ? 'subtle' : 'default'} onClick={() => setNeedsAttentionOnly(false)}>
              All ({requirements.length})
            </Button>
            <Button appearance={needsAttentionOnly ? 'default' : 'subtle'} onClick={() => setNeedsAttentionOnly(true)}>
              Needs attention ({attentionCount})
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
              <SectionMessage appearance="success" title="No requirements need attention">
                <Text>Every tracked requirement has linked work updated after the requirement.</Text>
              </SectionMessage>
            )
          ) : (
            <SectionMessage appearance="information" title="No tracked requirements yet">
              <Text>
                Add the nexus-requirement label to a Jira issue. Link it to delivery work to
                surface missing or stale relationships.
              </Text>
            </SectionMessage>
          )}
        </Stack>
      </Stack>
    </Box>
  );
}

ForgeReconciler.render(<App />);
