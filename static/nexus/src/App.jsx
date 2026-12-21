import React, { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { Overview } from './Overview.jsx';
import { Sidebar, views } from './Sidebar.jsx';
import { ProjectPicker, Topbar } from './Topbar.jsx';
import { Icon } from './ui.jsx';
import { smoothly } from './lib/motion.js';
import { plural } from './lib/format.js';
import { defaultQueues } from './lib/queues.js';
import { useChats } from './lib/useChats.js';
import { useModal } from './lib/useModal.js';
import { currentUser, dashboard, detail, loadQueues, projects } from './lib/jira.js';

const Assistant = lazy(() => import('./Assistant.jsx').then(module => ({ default: module.Assistant })));
const Detail = lazy(() => import('./Detail.jsx').then(module => ({ default: module.Detail })));
const Dialog = lazy(() => import('./Dialog.jsx').then(module => ({ default: module.Dialog })));
const Requirements = lazy(() => import('./Requirements.jsx').then(module => ({ default: module.Requirements })));
const QueueEditor = lazy(() => import('./QueueEditor.jsx').then(module => ({ default: module.QueueEditor })));
const emptyRows = [];
const boardLifetime = 30_000;

const notices = {
  new: 'Requirement created in Jira.',
  track: 'Issue is now tracked as a requirement.',
  criteria: 'Acceptance criteria saved.',
  work: 'Delivery work linked.',
  proof: 'Criterion evidence recorded.',
  review: 'Reviewer decision saved to Jira history.',
  transition: 'Jira status updated.',
};

function mergeBoard(board, result, project) {
  if (result.data) return { ...result.data, project };
  if (!board) return board;
  return { ...board, rows: board.rows.map(row => (row.issue.key === result.row.issue.key ? result.row : row)) };
}

function OpeningForm({ cancel }) {
  const { ref, className } = useModal();
  return (
    <dialog ref={ref} className={className} onCancel={cancel} aria-label="Opening form">
      <div className="modal-head" role="status">Opening form…</div>
    </dialog>
  );
}

function Loading() {
  return (
    <div className="skeleton" role="status">
      <span className="sr">Loading requirements from Jira</span>
      {[40, 64, 100, 100, 100, 100].map((width, index) => (
        <span key={index} className="skeleton-bar" style={{ width: width + '%' }} />
      ))}
    </div>
  );
}

export function App() {
  const [view, setView] = useState('overview');
  const [filter, setFilter] = useState('all');
  const [collapsed, setCollapsed] = useState(null);
  const [project, setProject] = useState('');
  const [key, setKey] = useState('');
  const [tick, setTick] = useState(0);
  const [state, setState] = useState({});
  const [board, setBoard] = useState(null);
  const [action, open] = useState(null);
  const [pending, setPending] = useState(null);
  const [notice, setNotice] = useState('');
  const [actor, setActor] = useState(null);
  const [queues, setQueues] = useState(defaultQueues);
  const [query, setQuery] = useState('');
  const [editingQueues, setEditingQueues] = useState(false);
  const [chatState, chatStore] = useChats(actor?.accountId, view === 'assistant' && !key);

  const [choices, setChoices] = useState([]);
  const [directory, setDirectory] = useState('loading');
  const [cooldown, setCooldown] = useState(false);
  const loadedAt = useRef(0);
  const switching = useRef(false);
  const rows = board?.project === project ? board.rows : emptyRows;

  useEffect(() => {
    if (!cooldown) return;
    const timer = setTimeout(() => setCooldown(false), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  useEffect(() => {
    if (directory !== 'loading') return;
    let active = true;
    projects().then(values => {
      if (!active) return;
      setChoices(values);
      setDirectory('ready');
    }).catch(() => {
      if (active) setDirectory('error');
    });
    return () => { active = false; };
  }, [directory]);

  useEffect(() => {
    let active = true;
    currentUser().then(user => {
      if (active) setActor(user);
    }).catch(() => {
      if (active) setActor({ error: 'Jira profile unavailable. Check app access and refresh.' });
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!actor?.accountId) return undefined;
    let active = true;
    loadQueues(actor.accountId).then(stored => {
      if (active && stored) setQueues(stored);
    }).catch(error => console.warn('Saved queues unavailable, showing the defaults.', error));
    return () => { active = false; };
  }, [actor?.accountId]);

  useEffect(() => {
    let active = true;
    if (!key && loadedAt.current && board?.project === project && Date.now() - loadedAt.current < boardLifetime) {
      setState({ data: board });
      return;
    }
    const load = async () => {
      try {
        const result = key ? { row: await detail(key) } : { data: await dashboard(project) };
        if (!active) return;
        if (result.data) loadedAt.current = Date.now();
        setBoard(old => mergeBoard(old, result, project));
        setState(result);
      } catch (error) {
        if (!active) return;
        loadedAt.current = 0;
        setCooldown(false);
        setState({ error: error.message || 'Could not read Jira data.' });
      }
    };
    const delayed = switching.current && !key;
    const timer = delayed ? setTimeout(() => {
      switching.current = false;
      load();
    }, 160) : null;
    if (!delayed) load();
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [project, key, tick]);

  useEffect(() => {
    if (pending && state.row?.issue.key === pending.key) {
      open(pending.action);
      setPending(null);
    }
  }, [pending, state.row]);

  const reload = useCallback((next, message = '') => {
    setNotice(message);
    setState({});
    setKey(next);
    setTick(t => t + 1);
  }, []);

  const showPage = useCallback(update => smoothly('page', () => {
    update();
    window.scrollTo(0, 0);
  }), []);

  const select = useCallback((next, message) => showPage(() => {
    setPending(null);
    reload(next, message);
  }), [showPage, reload]);

  const refresh = () => {
    if (cooldown || (!state.error && !state.row && !state.data)) return;
    setCooldown(true);
    loadedAt.current = 0;
    if (!key) setDirectory('loading');
    reload(key);
  };

  const goto = (next, nextFilter) => showPage(() => {
    setPending(null);
    setView(next);
    if (nextFilter) setFilter(nextFilter);
    if (key) reload('');
  });

  const changeProject = next => {
    if (next === project && !key) return;
    setPending(null);
    loadedAt.current = 0;
    switching.current = true;
    setProject(next);
    setBoard(null);
    reload('');
  };

  const saved = (next, kind, targetProject) => {
    loadedAt.current = 0;
    open(null);
    if (kind === 'new') setProject(targetProject);
    if (kind === 'track') setProject('');
    const show = next === key ? reload : select;
    show(next, next + ' · ' + notices[kind]);
  };

  const send = (question, options) => {
    const begin = () => { chatStore.send(question, rows, options); };
    if (view === 'assistant' && !key) {
      begin();
      return;
    }
    showPage(() => {
      setView('assistant');
      if (key) reload('');
      begin();
    });
  };
  const askInNewChat = question => send(question, { fresh: true });

  const openFor = useCallback((target, nextAction) => showPage(() => {
    setPending({ key: target, action: nextAction });
    reload(target);
  }), [showPage, reload]);

  const run = suggestion => {
    if (suggestion.type === 'open') select(suggestion.key);
    if (suggestion.type === 'create_requirement') {
      open({ kind: 'new', prefill: { summary: suggestion.summary, criteria: suggestion.criteria } });
    }
    if (suggestion.type === 'suggest_criteria') {
      openFor(suggestion.key, { kind: 'criteria', prefill: { criteria: suggestion.criteria } });
    }
  };

  const row = key ? state.row ?? rows.find(item => item.issue.key === key) : undefined;
  const data = !key && board?.project === project ? board : undefined;
  const scopeLabel = choices.find(choice => choice.value === project)?.label ?? 'All projects';
  const picker = id => <ProjectPicker id={id} project={project} choices={choices} change={changeProject} />;
  const loading = !state.row && !state.data && !state.error;

  return (
    <div className={'shell' + (collapsed ? ' shell-collapsed' : '') + (collapsed === null ? '' : ' shell-toggled')}>
      <Sidebar
        current={key ? '' : view}
        filter={filter}
        queues={queues}
        rows={rows}
        ready={Boolean(board)}
        actor={actor}
        collapsed={collapsed}
        toggle={() => setCollapsed(value => !value)}
        goto={goto}
        edit={() => setEditingQueues(true)}
        ask={askInNewChat}
        busy={chatState.busy.length > 0}
        picker={picker('project-sidebar')}
      />

      <div className="workspace">
        <Topbar
          title={key ? 'Requirement detail' : views.find(item => item.id === view).label}
          scope={scopeLabel + ', ' + plural(rows.length, 'requirement', 'requirements')}
          issueKey={key}
          rows={rows}
          picker={picker('project-topbar')}
          loading={loading}
          cooldown={cooldown}
          query={query}
          setQuery={setQuery}
          search={() => goto('requirements', 'all')}
          select={select}
          leave={() => goto('requirements')}
          refresh={refresh}
          open={open}
        />

        <main className="page" aria-busy={loading}>
          {directory === 'error' && (
            <div className="callout callout-warn" role="alert">
              Could not load Jira projects.
              <button type="button" className="btn" onClick={() => setDirectory('loading')}>Retry projects</button>
            </div>
          )}
          {notice && (
            <div className="callout callout-ok enter" role="status">
              <div className="callout-body">
                <Icon name="check" size={18} weight="bold" />
                <span>{notice}</span>
              </div>
              <button type="button" className="icon-btn" onClick={() => smoothly('list', () => setNotice(''))} aria-label="Dismiss notification">
                <Icon name="close" size={15} />
              </button>
            </div>
          )}

          <Suspense fallback={<Loading />}>
            {view === 'assistant' && !key ? (
              <Assistant state={chatState} store={chatStore} rows={rows} send={send} run={run} select={select} />
            ) : state.error ? (
              <div className="callout callout-warn" role="alert">
                <div className="callout-body">
                  <Icon name="warn" size={18} weight="bold" />
                  <div>
                    <strong>Could not load Jira data.</strong> {state.error}
                  </div>
                </div>
                <div className="row">
                  <button type="button" className="btn" onClick={refresh}>Retry</button>
                  {key && <button type="button" className="btn btn-subtle" onClick={() => goto(view)}>Back</button>}
                </div>
              </div>
            ) : row ? (
              <Detail
                key={key}
                row={row}
                fresh={Boolean(state.row)}
                accountId={actor?.accountId}
                open={open}
                select={select}
              />
            ) : data ? (
              view === 'overview' ? (
                <Overview
                  rows={data.rows}
                  queues={queues}
                  accountId={actor?.accountId}
                  select={select}
                  openFor={openFor}
                  goto={goto}
                  ask={askInNewChat}
                  open={open}
                  editQueues={() => setEditingQueues(true)}
                />
              ) : (
                <Requirements
                  rows={data.rows}
                  more={data.more}
                  select={select}
                  open={open}
                  openFor={openFor}
                  filter={filter}
                  queues={queues}
                  accountId={actor?.accountId}
                  query={query}
                  setQuery={setQuery}
                  editQueues={() => setEditingQueues(true)}
                  setFilter={next => smoothly('list', () => setFilter(next))}
                />
              )
            ) : (
              <Loading />
            )}
          </Suspense>
        </main>
      </div>

      <Suspense fallback={<OpeningForm cancel={() => { open(null); setEditingQueues(false); }} />}>
        {editingQueues && (
          <QueueEditor
            queues={queues}
            rows={rows}
            accountId={actor?.accountId}
            close={() => setEditingQueues(false)}
            saved={stored => {
              setQueues(stored);
              setEditingQueues(false);
              setNotice('Status queues saved.');
            }}
          />
        )}
        {action && (
          <Dialog
            key={action.kind + (action.index ?? '') + (action.issue?.key ?? '') + (action.prefill ? 'p' : '')}
            action={action}
            row={row}
            project={project}
            projects={choices}
            close={() => open(null)}
            saved={saved}
            actor={actor}
          />
        )}
      </Suspense>
    </div>
  );
}
