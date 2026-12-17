import React, { useEffect, useState } from 'react';
import { Dashboard } from './Dashboard.jsx';
import { Detail } from './Detail.jsx';
import { Dialog } from './Dialog.jsx';
import { Logo } from './ui.jsx';
import { dashboard, detail, projects } from './lib/jira.js';

// Message shown after each successful action.
const notices = {
  new: 'Requirement created in Jira.',
  track: 'Issue tracked.',
  criteria: 'Acceptance criteria saved.',
  work: 'Jira work linked.',
  proof: 'Evidence saved.',
  review: 'Decision saved in the review history.',
  transition: 'Jira status updated.',
};

export function App() {
  const [project, setProject] = useState('');
  const [key, setKey] = useState('');
  const [tick, setTick] = useState(0);
  const [state, setState] = useState({});
  const [action, open] = useState(null);
  const [notice, setNotice] = useState('');

  // Reload from Jira whenever the project filter, selected issue or refresh counter changes.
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
    <div className="shell">
      <header className="topbar">
        <button type="button" className="brand" onClick={back} aria-label="NEXUS home">
          <Logo /><span className="brand-name">NEXUS</span>
          <span className="brand-tag">Requirement to evidence</span>
        </button>
      </header>
      <main className="page">
        {notice && (
          <div className="banner banner-ok" role="status">
            <span>{notice}</span>
            <button type="button" className="banner-close" onClick={() => setNotice('')} aria-label="Dismiss">×</button>
          </div>
        )}
        {state.error ? (
          <div className="banner banner-warn" role="alert">
            <div><strong>Could not refresh Jira.</strong> {state.error}</div>
            <div className="row">
              <button type="button" className="btn" onClick={refresh}>Try again</button>
              {key && <button type="button" className="btn btn-ghost" onClick={back}>All requirements</button>}
            </div>
          </div>
        ) : state.row ? (
          <Detail row={state.row} open={open} back={back} refresh={refresh} select={select} />
        ) : state.data ? (
          <Dashboard data={state.data} projects={state.choices} project={project}
            changeProject={setProject} open={open} select={select} refresh={refresh} />
        ) : (
          <div className="loading" role="status"><span className="spinner" aria-hidden="true" />Loading Jira issues…</div>
        )}
      </main>
      {action && (
        <Dialog key={action.kind + (action.index ?? '') + (action.issue?.key ?? '')} action={action}
          row={state.row} project={project} projects={state.choices ?? []}
          close={() => open(null)} saved={saved} />
      )}
    </div>
  );
}
