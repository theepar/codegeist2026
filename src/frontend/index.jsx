import React, { useEffect, useState } from 'react';
import ForgeReconciler, {
  Badge,
  Box,
  Heading,
  Inline,
  SectionMessage,
  Stack,
  Text,
} from '@forge/react';
import { requestJira } from '@forge/bridge';

const sampleRequirements = [
  {
    key: 'NEXUS-12',
    title: 'Show requirement changes before release',
    status: 'Evidence gap',
    evidence: 'No linked pull request',
  },
  {
    key: 'NEXUS-18',
    title: 'Keep a traceable review decision',
    status: 'Evidence linked',
    evidence: 'Pull request evidence linked',
  },
  {
    key: 'NEXUS-24',
    title: 'Surface stale evidence after changes',
    status: 'Needs review',
    evidence: 'Requirement changed after last check',
  },
];

function RequirementRow({ requirement }) {
  return (
    <Box padding="space.150" backgroundColor="color.background.neutral.subtle">
      <Stack space="space.100">
        <Inline space="space.100" alignBlock="center">
          <Text weight="bold">{requirement.key}</Text>
          <Badge>{requirement.status}</Badge>
        </Inline>
        <Text>{requirement.title}</Text>
        <Text>{requirement.evidence}</Text>
      </Stack>
    </Box>
  );
}

function App() {
  const [projectCount, setProjectCount] = useState(null);
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    let active = true;

    async function loadProjects() {
      try {
        const response = await requestJira('/rest/api/3/project/search?maxResults=1');
        if (!response.ok) {
          throw new Error(`Jira returned ${response.status}`);
        }

        const result = await response.json();
        if (active) {
          setProjectCount(result.total ?? result.values?.length ?? 0);
        }
      } catch (error) {
        if (active) {
          setLoadError(error.message || 'Could not load Jira project context.');
        }
      }
    }

    loadProjects();
    return () => {
      active = false;
    };
  }, []);

  return (
    <Box padding="space.300">
      <Stack space="space.300">
        <Stack space="space.100">
          <Heading size="xlarge">NEXUS</Heading>
          <Text>Trace every requirement to evidence. Ship with confidence.</Text>
        </Stack>

        {loadError ? (
          <SectionMessage appearance="warning" title="Jira context unavailable">
            <Text>{loadError}</Text>
          </SectionMessage>
        ) : (
          <SectionMessage appearance="information" title="Connected to Jira">
            <Text>
              {projectCount === null
                ? 'Loading project context…'
                : `${projectCount} Jira projects are available to your account.`}
            </Text>
          </SectionMessage>
        )}

        <Stack space="space.100">
          <Heading size="large">Release readiness</Heading>
          <Inline space="space.200">
            <Text>1 evidence gap</Text>
            <Text>1 linked</Text>
            <Text>1 needs review</Text>
          </Inline>
        </Stack>

        <Stack space="space.150">
          <Heading size="medium">Sample traceability view</Heading>
          <SectionMessage appearance="warning" title="Illustrative sample data">
            <Text>These example requirements are not loaded from Jira.</Text>
          </SectionMessage>
          {sampleRequirements.map((requirement) => (
            <RequirementRow key={requirement.key} requirement={requirement} />
          ))}
        </Stack>

      </Stack>
    </Box>
  );
}

ForgeReconciler.render(<App />);
