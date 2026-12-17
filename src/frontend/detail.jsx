import React from 'react';
import {
  Badge, Box, Button, Heading, Inline, Link, Lozenge, ProgressBar,
  SectionMessage, Stack, Text,
} from '@forge/react';
import { isDone, LABEL, legacyReviews, outcomes } from './trace';

export function Status({ row }) {
  const tone = row.verified ? 'success' : row.complete && row.stage === 'Ready for review' ? 'inprogress' : 'warning';
  return <Lozenge appearance={tone}>{row.stage}</Lozenge>;
}

function Work({ row, open, select }) {
  return (
    <Stack space="space.150">
      <Inline spread="space-between" alignBlock="center" shouldWrap>
        <Heading size="medium">1. Delivery work</Heading>
        <Button onClick={() => open({ kind: 'work' })}>Link work</Button>
      </Inline>
      {!row.keys.length && <Text>Create a delivery task or link an existing Jira issue to this requirement.</Text>}
      {row.keys.length !== row.work.length && (
        <Text>Some links could not be loaded. Check access in Jira and refresh before verification.</Text>
      )}
      {row.work.map(w => (
        <Box key={w.key} backgroundColor="color.background.neutral.subtle" padding="space.150">
          <Inline spread="space-between" alignBlock="center" shouldWrap>
            <Stack space="space.050">
              <Link href={'/browse/' + w.key} openNewTab>{w.key} · {w.fields.summary}</Link>
              <Inline><Lozenge appearance={isDone(w) ? 'success' : 'default'}>{w.fields.status.name}</Lozenge></Inline>
            </Stack>
            {w.fields.labels?.includes(LABEL)
              ? <Button onClick={() => select(w.key)}>Open requirement</Button>
              : <Button onClick={() => open({ kind: 'transition', issue: w })}>Change status</Button>}
          </Inline>
        </Box>
      ))}
    </Stack>
  );
}

function Evidence({ row, open }) {
  return (
    <Stack space="space.150">
      <Inline spread="space-between" alignBlock="center" shouldWrap>
        <Heading size="medium">2. Acceptance criteria</Heading>
        <Button onClick={() => open({ kind: 'criteria' })}>{row.criteria.length ? 'Edit criteria' : 'Set criteria'}</Button>
      </Inline>
      {!row.criteria.length && <Text>Describe what someone must be able to do before this requirement can pass.</Text>}
      {row.criteria.map(({ text, status, proof }, index) => (
        <Box key={index} padding="space.150" backgroundColor="color.background.neutral.subtle">
          <Stack space="space.100">
            <Inline alignBlock="center" space="space.100" shouldWrap>
              <Lozenge appearance={status === 'Current' ? 'success' : 'warning'}>{status}</Lozenge>
              <Text weight="bold">{text}</Text>
            </Inline>
            {proof && (
              <Stack space="space.050">
                {proof.original && proof.original !== text && <Text>Previous criterion · {proof.original}</Text>}
                <Text>{proof.note}</Text>
                <Inline space="space.150" alignBlock="center" shouldWrap>
                  <Link href={'/browse/' + proof.work} openNewTab>{proof.work}</Link>
                  {proof.url && <Link href={proof.url} openNewTab>{proof.url.split('/')[2]} · Open evidence</Link>}
                  <Text size="small">Recorded {new Date(proof.at).toLocaleString()}</Text>
                </Inline>
              </Stack>
            )}
            {status === 'Recheck' && (
              <Text>The requirement, criterion or linked work changed. Check the result again and replace the earlier evidence.</Text>
            )}
            <Inline>
              <Button isDisabled={!row.work.length} onClick={() => open({ kind: 'proof', index })}>
                {proof ? 'Replace evidence' : 'Add evidence'}
              </Button>
            </Inline>
          </Stack>
        </Box>
      ))}
    </Stack>
  );
}

function History({ row, open }) {
  const history = [...legacyReviews(row.issue), ...row.trace.reviews].reverse().slice(0, 20);
  return (
    <Stack space="space.150">
      <Inline spread="space-between" alignBlock="center" shouldWrap>
        <Inline alignBlock="center" space="space.100">
          <Heading size="medium">3. Review history</Heading>
          <Badge>{history.length}</Badge>
        </Inline>
        <Button appearance={row.complete && !row.verified ? 'primary' : 'default'}
          onClick={() => open({ kind: 'review' })}>Record decision</Button>
      </Inline>
      {!history.length && <Text>Record follow-up, accept risk or explain why no action is needed. Only verification counts toward coverage.</Text>}
      {history.map((item, index) => (
        <Box key={index} padding="space.150" backgroundColor="color.background.neutral.subtle">
          <Stack space="space.050">
            <Inline space="space.150" alignBlock="center" shouldWrap>
              <Text weight="bold">{outcomes[item.decision]}</Text>
              <Text size="small">{item.coverage} · {new Date(item.at).toLocaleString()}</Text>
              {item.decision === 'verified' && !(index === 0 && row.verified) && <Lozenge>Previous version</Lozenge>}
            </Inline>
            <Text>{item.reason}</Text>
          </Stack>
        </Box>
      ))}
    </Stack>
  );
}

function nextStep(row) {
  if (!row.criteria.length) return 'Define the acceptance criteria to start tracking results.';
  if (!row.keys.length) return 'Link the Jira issue that delivers this requirement.';
  if (row.keys.length !== row.work.length) return 'Open Jira to check the missing work, then refresh.';
  if (row.openWork.length) return 'Finish the linked work and update its Jira status before recording final evidence.';
  if (row.stale) return 'Replace evidence affected by changes before verifying again.';
  if (!row.complete) return 'Record an observed result for each uncovered criterion.';
  if (!row.verified) return 'Check each source, then record your decision.';
  if (!isDone(row.issue)) return 'The review passed. You can now move the requirement to Done in Jira.';
  return 'Review complete. Changes to this requirement or its work may reopen the review.';
}

export function Detail({ row, open, back, refresh, select }) {
  const { issue, criteria, covered } = row;
  return (
    <Stack space="space.250">
      <Inline alignBlock="center" spread="space-between" shouldWrap>
        <Button appearance="subtle" onClick={back}>All requirements</Button>
        <Button onClick={refresh}>Refresh</Button>
      </Inline>
      <Stack space="space.100">
        <Inline space="space.100" alignBlock="center" shouldWrap>
          <Link href={'/browse/' + issue.key} openNewTab>{issue.key}</Link>
          <Lozenge>{issue.fields.status.name}</Lozenge>
          <Status row={row} />
        </Inline>
        <Heading size="large">{issue.fields.summary}</Heading>
        {criteria.length > 0 && (
          <Stack space="space.050">
            <Text>{covered} of {criteria.length} criteria with current evidence</Text>
            <ProgressBar value={covered / criteria.length} ariaLabel="Evidence coverage" />
          </Stack>
        )}
      </Stack>
      {row.invalid ? (
        <SectionMessage appearance="warning" title="Cannot read the saved criteria">
          <Text>The issue contains an unsupported record. Ask the project owner to check it before making changes.</Text>
        </SectionMessage>
      ) : (
        <Stack space="space.300">
          <SectionMessage appearance={row.verified ? 'success' : 'information'} title={row.verified ? 'Verified' : 'Next step'}>
            <Text>{nextStep(row)}</Text>
            {row.changed && <Text>This requirement was updated after the linked work. Compare the Jira issues before signing off.</Text>}
            {row.latest && !row.current && <Text>The last decision applies to an earlier version.</Text>}
          </SectionMessage>
          {row.verified && !isDone(issue) && (
            <Inline><Button appearance="primary" onClick={() => open({ kind: 'transition', issue })}>Update requirement status</Button></Inline>
          )}
          <Work row={row} open={open} select={select} />
          <Evidence row={row} open={open} />
          <History row={row} open={open} />
        </Stack>
      )}
    </Stack>
  );
}
