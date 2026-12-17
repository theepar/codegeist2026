import React, { useEffect, useState } from 'react';
import ForgeReconciler, {
  Badge,
  Box,
  Button,
  Heading,
  Inline,
  Link,
  LoadingButton,
  Modal,
  ModalBody,
  ModalFooter,
  ModalTransition,
  RadioGroup,
  SectionMessage,
  Stack,
  Text,
  TextArea,
} from '@forge/react';
import { requestJira, view } from '@forge/bridge';

const UPDATE_GRACE_PERIOD_MS = 60_000;
const REVIEW_PROPERTY_KEY = 'com.codegeist.nexus.review-history';
const MAX_REVIEW_HISTORY = 20;
const MAX_REVIEW_REASON_LENGTH = 900;

function getLinkedIssues(requirement) {
  return requirement.linkedIssues ?? [];
}

function sanitizeReviewHistory(history) {
  if (!Array.isArray(history)) return [];
  return history.filter((entry) =>
    entry &&
    ['needs-follow-up', 'accepted-risk', 'no-action'].includes(entry.decision) &&
    typeof entry.reason === 'string' &&
    typeof entry.recordedAt === 'string' &&
    !Number.isNaN(Date.parse(entry.recordedAt)) &&
    ['missing-link', 'changed-after-linked-work', 'traceability-reviewed'].includes(entry.signal),
  ).slice(-MAX_REVIEW_HISTORY).map((entry) => ({
    decision: entry.decision,
    reason: entry.reason.slice(0, MAX_REVIEW_REASON_LENGTH),
    recordedAt: entry.recordedAt,
    reviewerAccountId: typeof entry.reviewerAccountId === 'string'
      ? entry.reviewerAccountId.slice(0, 255)
      : null,
    signal: entry.signal,
  }));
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
  return Date.parse(requirement.fields.updated ?? '') > latestLinkedUpdate + UPDATE_GRACE_PERIOD_MS;
}

function RequirementRow({ requirement, onReview }) {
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
        <Button appearance="subtle" onClick={() => onReview(requirement)}>
          Review {requirement.key}
        </Button>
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
  const [selectedRequirement, setSelectedRequirement] = useState(null);
  const [reviewHistory, setReviewHistory] = useState([]);
  const [reviewDecision, setReviewDecision] = useState('needs-follow-up');
  const [reviewReason, setReviewReason] = useState('');
  const [reviewLoading, setReviewLoading] = useState(false);
  const [reviewSaving, setReviewSaving] = useState(false);
  const [reviewError, setReviewError] = useState('');

  useEffect(() => {
    let active = true;

    async function loadJiraData() {
      setLoading(true);
      setLoadError('');

      try {
        const [projectResponse, requirementResponse] = await Promise.all([
          requestJira('/rest/api/3/project/search?maxResults=1'),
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

  async function openReview(requirement) {
    setSelectedRequirement(requirement);
    setReviewHistory([]);
    setReviewDecision('needs-follow-up');
    setReviewReason('');
    setReviewError('');
    setReviewLoading(true);

    try {
      const response = await requestJira(
        `/rest/api/3/issue/${encodeURIComponent(requirement.key)}/properties/${encodeURIComponent(REVIEW_PROPERTY_KEY)}`,
      );
      if (response.ok) {
        const property = await response.json();
        setReviewHistory(sanitizeReviewHistory(property.value?.history));
      } else if (response.status !== 404) {
        throw new Error(`Jira returned ${response.status} while loading review history.`);
      }
    } catch (error) {
      setReviewError(error.message || 'Could not load this issue review history.');
    } finally {
      setReviewLoading(false);
    }
  }

  async function saveReview() {
    const reason = reviewReason.trim();
    if (!selectedRequirement || reason.length < 10) {
      setReviewError('Enter a review reason with at least 10 characters.');
      return;
    }

    setReviewSaving(true);
    setReviewError('');
    const context = await view.getContext().catch(() => ({}));
    const entry = {
      decision: reviewDecision,
      reason: reason.slice(0, MAX_REVIEW_REASON_LENGTH),
      recordedAt: new Date().toISOString(),
      reviewerAccountId: context.accountId ?? null,
      signal: getLinkedIssueKeys(selectedRequirement).length === 0
        ? 'missing-link'
        : isRequirementStale(selectedRequirement)
          ? 'changed-after-linked-work'
          : 'traceability-reviewed',
    };
    const history = [...reviewHistory, entry].slice(-MAX_REVIEW_HISTORY);

    try {
      const response = await requestJira(
        `/rest/api/3/issue/${encodeURIComponent(selectedRequirement.key)}/properties/${encodeURIComponent(REVIEW_PROPERTY_KEY)}`,
        {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ schemaVersion: 1, history }),
        },
      );
      if (!response.ok) {
        throw new Error(`Jira returned ${response.status} while saving this review decision.`);
      }
      setReviewHistory(history);
      setReviewReason('');
    } catch (error) {
      setReviewError(error.message || 'Could not save this review decision.');
    } finally {
      setReviewSaving(false);
    }
  }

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
          <Heading size="large">Delivery traceability</Heading>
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
              <RequirementRow key={requirement.key} requirement={requirement} onReview={openReview} />
            )) : (
              <SectionMessage appearance="success" title="No requirements need attention">
                <Text>No missing-link or timestamp-based review signals found.</Text>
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
      <ModalTransition>
        {selectedRequirement ? (
        <Modal
          title={`Review ${selectedRequirement.key}`}
          width="medium"
          onClose={() => setSelectedRequirement(null)}
        >
          <ModalBody>
            <Stack space="space.200">
              <Text>{selectedRequirement.fields.summary}</Text>
              <Text>
                Record a human decision for this traceability signal. The signal stays visible
                until the Jira source data changes.
              </Text>
              {reviewError ? (
                <SectionMessage appearance="warning" title="Review action failed">
                  <Text>{reviewError}</Text>
                </SectionMessage>
              ) : null}
              {reviewLoading ? <Text>Loading review history…</Text> : null}
              <Text weight="bold">Decision</Text>
              <RadioGroup
                name="nexus-review-decision"
                value={reviewDecision}
                isDisabled={reviewLoading || reviewSaving}
                onChange={(event) => setReviewDecision(event.target.value)}
                options={[
                  { name: 'nexus-follow-up', value: 'needs-follow-up', label: 'Needs follow-up' },
                  { name: 'nexus-accepted-risk', value: 'accepted-risk', label: 'Accepted risk' },
                  { name: 'nexus-no-action', value: 'no-action', label: 'No action needed' },
                ]}
              />
              <Text weight="bold">Reason</Text>
              <TextArea
                value={reviewReason}
                maxLength={MAX_REVIEW_REASON_LENGTH}
                minimumRows={3}
                placeholder="Explain why this decision was made."
                isDisabled={reviewLoading || reviewSaving}
                onChange={(event) => setReviewReason(event.target.value)}
              />
              <Text>Review history ({reviewHistory.length}, latest {MAX_REVIEW_HISTORY} kept)</Text>
              {reviewHistory.slice().reverse().slice(0, 5).map((entry, index) => (
                <Box key={`${entry.recordedAt}-${index}`} padding="space.100" backgroundColor="color.background.neutral.subtle">
                  <Stack space="space.050">
                    <Text weight="bold">{entry.decision.replaceAll('-', ' ')}</Text>
                    <Text>{entry.reason}</Text>
                    {entry.reviewerAccountId ? (
                      <Text>Reviewer account: {entry.reviewerAccountId}</Text>
                    ) : null}
                    <Text>{new Date(entry.recordedAt).toLocaleString()}</Text>
                  </Stack>
                </Box>
              ))}
            </Stack>
          </ModalBody>
          <ModalFooter>
            <Inline space="space.100" alignBlock="center">
              <Button appearance="subtle" onClick={() => setSelectedRequirement(null)}>
                Close
              </Button>
              <LoadingButton
                appearance="primary"
                isLoading={reviewSaving}
                isDisabled={reviewLoading || reviewReason.trim().length < 10}
                onClick={saveReview}
              >
                Save decision
              </LoadingButton>
            </Inline>
          </ModalFooter>
        </Modal>
        ) : null}
      </ModalTransition>
    </Box>
  );
}

ForgeReconciler.render(<App />);
