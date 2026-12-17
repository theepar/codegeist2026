import React, { useEffect, useState } from 'react';
import { Copilot } from './Copilot.jsx';
import { Detail } from './Detail.jsx';
import { Dialog } from './Dialog.jsx';
import { Overview } from './Overview.jsx';
import { Requirements } from './Requirements.jsx';
import { Icon, Logo } from './ui.jsx';
import { askCopilot } from './lib/ai.js';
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

const views = [
  { id: 'overview', label: 'Overview', icon: 'grid' },
  { id: 'requirements', label: 'Requirements', icon: 'list' },
  { id: 'copilot', label: 'Copilot', icon: 'spark' },
];

export function App() {
  const [view, setView] = useState('overview');
  const [project, setProject] = useState('');
  const [key, setKey] = useState('');
  const [tick, setTick] = useState(0);
  const [state, setState] = useState({});
  const [board, setBoard] = useState(null);
  const [action, open] = useState(null);
  const [pending, setPending] = useState(null);
  const [notice, setNotice] = useState('');
  const [chat, setChat] = useState([]);
  const [busy, setBusy] = useState(false);

  // Reload from Jira whenever the project filter, selected issue or refresh counter changes.
  useEffect(() => {
    let active = true;
    setState({});
    const load = key ? detail(key).then(row => ({ row })) :
      Promise.all([dashboard(project), projects()]).then(([data, choices]) => ({ data, choices }));
    load.then(result => {
      if (!active) return;
      if (result.data) setBoard({ ...result.data, choices: result.choices });
      setState(result);
    }).catch(error => {
      if (active) setState({ error: error.message || 'Could not read Jira data.' });
    });
    return () => { active = false; };
  }, [project, key, tick]);

  // A Copilot suggestion may need a requirement open first. Once it loads, show the pre-filled form.
  useEffect(() => {
    if (pending && state.row?.issue.key === pending.key) {
      open(pending.action);
      setPending(null);
    }
  }, [pending, state.row]);

  const select = (next, message = '') => {
    setNotice(message);
    setState({});
    setKey(next);
    setTick(t => t + 1);
  };
  const refresh = () => select(key);
  const goto = next => {
    setView(next);
    if (key) select('');
  };
  const saved = (next, kind, targetProject) => {
    open(null);
    if (kind === 'new') setProject(targetProject);
    if (kind === 'track') setProject('');
    select(next, next + ' · ' + notices[kind]);
  };

  // Sends a question to the Forge resolver. Previous turns give the AI conversation context.
  const send = async question => {
    const history = chat.filter(m => !m.error).map(m => ({ role: m.role, text: m.text }));
    setView('copilot');
    if (key) select('');
    setChat(old => [...old, { role: 'user', text: question }]);
    setBusy(true);
    try {
      const rows = board?.rows ?? [];
      const answer = await askCopilot(question, history, rows);
      setChat(old => [...old, { role: 'assistant', text: answer.reply, actions: answer.actions }]);
    } catch (error) {
      setChat(old => [...old, { role: 'assistant', error: true, text: error.message || 'Copilot is unavailable. Try again.' }]);
    } finally {
      setBusy(false);
    }
  };

  // Turns a clicked suggestion into the normal, pre-filled NEXUS form. The user still confirms.
  const run = suggestion => {
    if (suggestion.type === 'open') select(suggestion.key);
    if (suggestion.type === 'create_requirement') {
      open({ kind: 'new', prefill: { summary: suggestion.summary, criteria: suggestion.criteria } });
    }
    if (suggestion.type === 'suggest_criteria') {
      setPending({ key: suggestion.key, action: { kind: 'criteria', prefill: { criteria: suggestion.criteria } } });
      select(suggestion.key);
    }
  };

  const data = state.data;
  const loading = !state.row && !state.data && !state.error;
  return (
    <div className="shell">
      <nav className="rail" aria-label="NEXUS sections">
        <span className="rail-logo"><Logo /></span>
        {views.map(item => (
          <button key={item.id} type="button" title={item.label} aria-label={item.label}
            className={'rail-btn' + (view === item.id && !key ? ' rail-on' : '')} onClick={() => goto(item.id)}>
            <Icon name={item.icon} /><span className="rail-label">{item.label}</span>
          </button>
        ))}
        <button type="button" className={'rail-btn rail-bottom' + (loading ? ' is-loading' : '')} title="Refresh from Jira"
          aria-label="Refresh from Jira" onClick={refresh}>
          <Icon name="refresh" /><span className="rail-label">Refresh</span>
        </button>
      </nav>

      <div className="main">
        <header className="topbar">
          <div className="pilltabs" role="tablist">
            {views.map(item => (
              <button key={item.id} type="button" role="tab" aria-selected={view === item.id && !key}
                className={'pilltab' + (view === item.id && !key ? ' pilltab-on' : '')} onClick={() => goto(item.id)}>
                {item.label}
              </button>
            ))}
          </div>
          <div className="row">
            <label className="select-wrap">
              <span className="sr">Jira project</span>
              <select value={project} onChange={event => { setProject(event.target.value); if (key) select(''); }}>
                <option value="">All projects</option>
                {(board?.choices ?? []).map(p => <option key={p.value} value={p.value}>{p.label}</option>)}
              </select>
            </label>
            <button type="button" className="btn btn-blue" onClick={() => open({ kind: 'new' })}>
              <Icon name="plus" size={16} /> New requirement
            </button>
          </div>
        </header>

        <main className="page">
          {notice && (
            <div className="banner banner-ok" role="status">
              <span>{notice}</span>
              <button type="button" className="banner-close" onClick={() => setNotice('')} aria-label="Dismiss">×</button>
            </div>
          )}
          {view === 'copilot' && !key ? (
            <Copilot chat={chat} busy={busy} send={send} run={run} hasData={Boolean(board?.rows.length)} />
          ) : state.error ? (
            <div className="banner banner-warn" role="alert">
              <div><strong>Could not refresh Jira.</strong> {state.error}</div>
              <div className="row">
                <button type="button" className="btn" onClick={refresh}>Try again</button>
                {key && <button type="button" className="btn btn-ghost" onClick={() => goto(view)}>Back</button>}
              </div>
            </div>
          ) : state.row ? (
            <Detail row={state.row} open={open} back={() => goto(view)} refresh={refresh} select={select} />
          ) : data ? (
            view === 'overview'
              ? <Overview rows={data.rows} more={data.more} select={select} goto={goto} ask={send} />
              : <Requirements rows={data.rows} more={data.more} select={select} open={open} />
          ) : (
            <div className="loading" role="status"><span className="spinner" aria-hidden="true" />Loading Jira issues…</div>
          )}
        </main>
      </div>

      {action && (
        <Dialog key={action.kind + (action.index ?? '') + (action.issue?.key ?? '') + (action.prefill ? 'p' : '')}
          action={action} row={state.row} project={project} projects={board?.choices ?? []}
          close={() => open(null)} saved={saved} />
      )}
    </div>
  );
}
