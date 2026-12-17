import React, { useState } from 'react';
import {
  Badge, Box, Button, Heading, Inline, Label, Link, ProgressBar, SectionMessage, Select, Stack, Text,
} from '@forge/react';
import { Status } from './detail';
import { outcomes } from './trace';

function countLabel(count, singular, plural) {
  return count + ' ' + (count === 1 ? singular : plural);
}

function Summary({ rows }) {
  const verified = rows.filter(row => row.verified).length;
  const current = rows.reduce((count, row) => count + row.covered, 0);
  const total = rows.reduce((count, row) => count + row.criteria.length, 0);
  const stale = rows.reduce((count, row) => count + row.stale, 0);
  return (
    <Box padding="space.200" backgroundColor="color.background.neutral.subtle">
      <Stack space="space.150">
        <Inline alignBlock="center" spread="space-between" shouldWrap>
          <Heading size="medium">Review progress</Heading>
          <Text weight="bold">{verified} of {rows.length} verified</Text>
        </Inline>
        <ProgressBar value={verified / rows.length} ariaLabel="Verified requirements" />
        <Inline space="space.300" alignBlock="center" shouldWrap>
          <Text>{countLabel(rows.filter(row => !row.keys.length).length, 'missing work link', 'missing work links')}</Text>
          <Text>{total ? current + ' of ' + total + ' criteria covered' : 'No criteria defined yet'}</Text>
          <Text>{countLabel(stale, 'result to recheck', 'results to recheck')}</Text>
        </Inline>
      </Stack>
    </Box>
  );
}

function Requirement({ row, select }) {
  const progress = row.criteria.length ? row.covered + '/' + row.criteria.length + ' covered' : 'Criteria needed';
  return (
    <Box padding="space.150" backgroundColor="color.background.neutral.subtle">
      <Stack space="space.100">
        <Inline spread="space-between" alignBlock="center" shouldWrap>
          <Inline space="space.100" alignBlock="center" shouldWrap>
            <Link href={'/browse/' + row.issue.key} openNewTab>{row.issue.key}</Link>
            <Status row={row} />
            {!row.keys.length && <Badge appearance="warning">No work linked</Badge>}
            {row.changed && <Badge appearance="warning">Updated after work</Badge>}
          </Inline>
          <Button onClick={() => select(row.issue.key)}>Open {row.issue.key}</Button>
        </Inline>
        <Text weight="bold">{row.issue.fields.summary}</Text>
        <Inline space="space.200" alignBlock="center" shouldWrap>
          <Text>{countLabel(row.work.length, 'linked issue', 'linked issues')} · {progress}</Text>
          {row.latest && <Text>{row.current ? 'Latest' : 'Earlier'} decision · {outcomes[row.latest.decision]}</Text>}
        </Inline>
        {row.work.slice(0, 2).map(w => (
          <Link key={w.key} href={'/browse/' + w.key} openNewTab>{w.key} · {w.fields.summary} ({w.fields.status.name})</Link>
        ))}
      </Stack>
    </Box>
  );
}

export function Dashboard({ data, projects, project, changeProject, open, select, refresh }) {
  const [filter, setFilter] = useState('All');
  const { rows, more } = data;
  const [guide, setGuide] = useState(() => rows.every(row => !row.criteria.length));
  const groups = {
    All: rows,
    'Needs attention': rows.filter(row => !row.verified && row.stage !== 'Ready for review'),
    'Ready for review': rows.filter(row => row.stage === 'Ready for review'),
    Verified: rows.filter(row => row.verified),
  };
  const choices = [{ label: 'All projects', value: '' }, ...projects];
  return (
    <Stack space="space.250">
      <Inline alignBlock="center" spread="space-between" shouldWrap>
        <Heading size="large">Requirements</Heading>
        <Inline space="space.100" shouldWrap>
          <Button appearance="subtle" onClick={() => setGuide(!guide)}>{guide ? 'Hide guide' : 'How it works'}</Button>
          <Button onClick={() => open({ kind: 'track' })}>Track existing issue</Button>
          <Button appearance="primary" onClick={() => open({ kind: 'new' })}>New requirement</Button>
        </Inline>
      </Inline>
      {guide && (
        <SectionMessage appearance="information" title="From requirement to review">
          <Text>1. Create a requirement or track an existing Jira issue. Add one acceptance criterion per line.</Text>
          <Text>2. Link a delivery task. Complete the work and move the task to Done.</Text>
          <Text>3. Record the result for each criterion, then review the evidence and verify the requirement.</Text>
          <Text>4. Return here after changes. Refresh to find results that need a new check.</Text>
        </SectionMessage>
      )}
      <Stack space="space.050">
        <Label labelFor="filter-project">Jira project</Label>
        <Select inputId="filter-project" options={choices} value={choices.find(c => c.value === project)}
          onChange={entry => changeProject(entry?.value ?? '')} />
      </Stack>
      {rows.length > 0 && <Summary rows={rows} />}
      <Inline space="space.100" alignBlock="center" shouldWrap>
        {Object.entries(groups).map(([key, values]) => (
          <Button key={key} isSelected={key === filter} onClick={() => setFilter(key)}>
            {key} ({values.length})
          </Button>
        ))}
        <Button appearance="subtle" onClick={refresh}>Refresh</Button>
      </Inline>
      <Text size="small">{more ? 'Showing only the latest 50 matches. Select a project to narrow the list.' :
        'Showing up to 50 recent Jira issues with the nexus-requirement label.'}</Text>
      {!rows.length ? <Text>No tracked requirements here yet. Create one or track an existing issue.</Text>
        : groups[filter].length ? groups[filter].map(row => (
          <Requirement key={row.issue.key} row={row} select={select} />
        )) : <Text>No requirements match this filter.</Text>}
    </Stack>
  );
}
