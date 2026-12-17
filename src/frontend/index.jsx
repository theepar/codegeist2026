import React, { useEffect, useState } from 'react';
import ForgeReconciler, { Box, Button, Inline, SectionMessage, Spinner, Stack, Text } from '@forge/react';
import { Actions } from './actions';
import { Dashboard } from './dashboard';
import { Detail } from './detail';
import { dashboard, detail, projects } from './jira';

const notices = {
  new: 'Requirement created in Jira.',
  track: 'Issue tracked.',
  criteria: 'Acceptance criteria saved.',
  work: 'Jira work linked.',
  proof: 'Evidence saved.',
  review: 'Decision saved in the review history.',
  transition: 'Jira status updated.',
};

function App() {
  const [project, setProject] = useState('');
  const [key, setKey] = useState('');
  const [tick, setTick] = useState(0);
  const [state, setState] = useState({});
  const [action, open] = useState(null);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    let active = true;
    setState({});
    const load = key ? detail(key).then(row => ({ row })) :
      Promise.all([dashboard(project), projects()]).then(([data, choices]) => ({ data, choices }));
    load.then(result => {
      if (active) setState(result);
    }).catch(error => {
      if (active) setState({ error: error.message || 'Could not read Jira data.' });
    });
    return () => { active = false; };
  }, [project, key, tick]);

  const select = (next, message = '') => {
    setNotice(message);
    setState({});
    setKey(next);
    setTick(t => t + 1);
  };
  const refresh = () => select(key);
  const back = () => select('');
  const saved = (next, kind, targetProject) => {
    open(null);
    if (kind === 'new') setProject(targetProject);
    if (kind === 'track') setProject('');
    select(next, next + ' · ' + notices[kind]);
  };
  return (
    <Box padding="space.250">
      <Stack space="space.200">
        {notice && <SectionMessage appearance="success"><Text>{notice}</Text></SectionMessage>}
        {state.error ? (
          <Stack space="space.150">
            <SectionMessage appearance="warning" title="Could not refresh Jira">
              <Text>{state.error}</Text>
            </SectionMessage>
            <Inline space="space.100">
              <Button onClick={refresh}>Try again</Button>
              {key && <Button onClick={back}>All requirements</Button>}
            </Inline>
          </Stack>
        ) : state.row ? (
          <Detail row={state.row} open={open} back={back} refresh={refresh} select={select} />
        ) : state.data ? (
          <Dashboard data={state.data} projects={state.choices} project={project}
            changeProject={setProject} open={open} select={select} refresh={refresh} />
        ) : (
          <Inline alignBlock="center" space="space.100">
            <Spinner size="small" label="Loading Jira" />
            <Text>Loading Jira issues…</Text>
          </Inline>
        )}
      </Stack>
      <Actions action={action} row={state.row} project={project} projects={state.choices}
        close={() => open(null)} saved={saved} />
    </Box>
  );
}

ForgeReconciler.render(<App />);
