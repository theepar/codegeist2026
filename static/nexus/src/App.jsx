import React, { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Overview } from './Overview.jsx';
import { Sidebar, views } from './Sidebar.jsx';
import { ProjectPicker, Topbar } from './Topbar.jsx';
import { Icon } from './ui.jsx';
import { smoothly } from './lib/motion.js';
import { plural } from './lib/format.js';
import { defaultQueues } from './lib/queues.js';
import { useChats } from './lib/useChats.js';
import { useRoles } from './lib/useRoles.js';
import { savedHandsFree, saveHandsFree } from './lib/speech.js';
import { useWakeWord } from './lib/useWakeWord.js';
import { setWindowTitle } from './lib/windowTitle.js';
import { currentUser, dashboard, detail, loadQueues, projects } from './lib/jira.js';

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
  if (result.data) return { ...result.data, choices: result.choices, project };
  if (!board) return board;
  return { ...board, rows: board.rows.map(row => (row.issue.key === result.row.issue.key ? result.row : row)) };
}

const Assistant = lazy(() => import('./Assistant.jsx').then(module => ({ default: module.Assistant })));
const Detail = lazy(() => import('./Detail.jsx').then(module => ({ default: module.Detail })));
const Dialog = lazy(() => import('./Dialog.jsx').then(module => ({ default: module.Dialog })));
const Requirements = lazy(() => import('./Requirements.jsx').then(module => ({ default: module.Requirements })));
const PlanDialog = lazy(() => import('./PlanDialog.jsx').then(module => ({ default: module.PlanDialog })));
const VoiceDialog = lazy(() => import('./VoiceDialog.jsx').then(module => ({ default: module.VoiceDialog })));
const RoleDialog = lazy(() => import('./RoleDialog.jsx').then(module => ({ default: module.RoleDialog })));
const QueueEditor = lazy(() => import('./QueueEditor.jsx').then(module => ({ default: module.QueueEditor })));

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
  const [roles, setRoles, retryRoles] = useRoles();
  const [choosingRole, setChoosingRole] = useState(false);
  const [handsFree, setHandsFree] = useState(savedHandsFree);
  const command = useRef(null);
  const [chatState, chatStore] = useChats(actor?.accountId, view === 'assistant' && !key, suggestion => command.current(suggestion));

  const rows = board?.rows ?? [];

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
    const known = key ? board?.rows.some(item => item.issue.key === key) : board?.project === project;
    const commit = known ? update => update() : update => smoothly('list', update);
    const load = key
      ? detail(key).then(row => ({ row }))
      : Promise.all([dashboard(project), projects()]).then(([data, choices]) => ({ data, choices }));
    load.then(result => {
      if (!active) return;
      commit(() => {
        setBoard(old => mergeBoard(old, result, project));
        setState(result);
      });
    }).catch(error => {
      if (active) setState({ error: error.message || 'Could not read Jira data.' });
    });
    return () => { active = false; };
  }, [project, key, tick]);

  useEffect(() => {
    if (pending && state.row?.issue.key === pending.key) {
      const { kind, index } = pending.action;
      if (kind !== 'proof' || state.row.criteria[index]) open(pending.action);
      setPending(null);
    }
  }, [pending, state.row]);

  const reload = (next, message = '') => {
    setNotice(message);
    setState({});
    setPending(current => (current?.key === next ? current : null));
    setKey(next);
    setTick(t => t + 1);
  };

  const showPage = update => smoothly('page', () => {
    update();
    window.scrollTo(0, 0);
  });

  const select = (next, message) => showPage(() => reload(next, message));

  const refresh = () => reload(key);

  const goto = (next, nextFilter) => showPage(() => {
    setView(next);
    if (nextFilter) setFilter(nextFilter);
    if (key) reload('');
  });

  const changeProject = next => {
    if (key) {
      showPage(() => {
        setProject(next);
        reload('');
      });
      return;
    }
    setState({});
    setProject(next);
  };

  const saved = (next, kind, targetProject) => {
    open(null);
    if (kind === 'new') setProject(targetProject);
    if (kind === 'track') setProject('');
    const show = next === key ? reload : select;
    show(next, next + ' · ' + notices[kind]);
  };

  const planned = (target, keys) => showPage(() => {
    open(null);
    setProject(target);
    setFilter('all');
    setView('requirements');
    reload('', plural(keys.length, 'requirement', 'requirements') + ' created from your notes: ' + keys.join(', ') + '.');
  });

  const send = (question, options) => {
    const begin = () => { chatStore.send(question, project, options); };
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

  const openFor = (target, nextAction) => {
    setPending({ key: target, action: nextAction });
    select(target);
  };

  const changeStatus = target => {
    const parent = rows.find(item => item.issue.key === target) ?? rows.find(item => item.work.some(work => work.key === target));
    if (!parent) return;
    openFor(parent.issue.key, { kind: 'transition', issue: parent.issue.key === target ? parent.issue : parent.work.find(work => work.key === target) });
  };

  const runners = {
    open: ({ key: target }) => select(target),
    go: ({ view: next }) => goto(next, next === 'requirements' ? 'all' : undefined),
    create_requirement: ({ summary, criteria }) => open({ kind: 'new', prefill: { summary, criteria } }),
    suggest_criteria: ({ key: target, criteria }) => openFor(target, { kind: 'criteria', prefill: { criteria } }),
    add_evidence: ({ key: target, criterion, note, task }) => openFor(target, { kind: 'proof', index: criterion - 1, prefill: { note, task } }),
    record_decision: ({ key: target, decision, reason }) => openFor(target, { kind: 'review', prefill: { decision, reason } }),
    change_status: ({ key: target }) => changeStatus(target),
    link_work: ({ key: target, work }) => openFor(target, { kind: 'work', prefill: { key: work } }),
    track_issue: ({ key: target }) => open({ kind: 'track', prefill: { key: target } }),
    choose_role: () => setChoosingRole(true),
  };
  const run = suggestion => runners[suggestion.type]?.(suggestion);
  command.current = suggestion => {
    if (view === 'assistant' && !key && !action) run(suggestion);
  };

  const row = key ? state.row ?? board?.rows.find(item => item.issue.key === key) : undefined;
  const data = key ? undefined : state.data ?? board;
  const choices = board?.choices ?? [];
  const scopeLabel = choices.find(choice => choice.value === project)?.label ?? 'All projects';
  const picker = id => <ProjectPicker id={id} project={project} choices={choices} change={changeProject} />;
  const stale = Boolean(data) && board?.project !== project;
  const loading = !state.row && !state.data && !state.error;
  const title = key ? 'Requirement detail' : views.find(item => item.id === view).label;
  const tabTitle = key ? [key, row?.issue.fields.summary].filter(Boolean).join(' ') : title;
  const openRoles = () => (roles?.error ? retryRoles() : setChoosingRole(true));
  const needsRole = Boolean(roles?.roles) && !roles.mine;
  const canListen = Boolean(board) && !action && !needsRole && !choosingRole && !editingQueues;
  const awake = useWakeWord(handsFree && canListen, spoken => open({ kind: 'voice', first: spoken }));
  const changeHandsFree = on => {
    saveHandsFree(on);
    setHandsFree(on);
  };

  useEffect(() => { setWindowTitle(tabTitle); }, [tabTitle]);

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
        roles={roles}
        openRoles={openRoles}
      />

      <div className="workspace">
        <Topbar
          title={title}
          roles={roles}
          openRoles={openRoles}
          scope={scopeLabel + ', ' + plural(rows.length, 'requirement', 'requirements')}
          issueKey={key}
          rows={rows}
          picker={picker('project-topbar')}
          loading={loading}
          query={query}
          setQuery={setQuery}
          search={() => goto('requirements', 'all')}
          select={select}
          leave={() => goto('requirements')}
          refresh={refresh}
          open={open}
          awake={awake}
        />

        <main className={'page' + (stale ? ' page-stale' : '')} aria-busy={loading}>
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
            <Assistant state={chatState} store={chatStore} rows={rows} project={project} send={send} run={run} select={select} actor={actor} roles={roles} />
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

      <Suspense fallback={null}>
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
      {roles?.roles && (choosingRole || needsRole) && (
        <RoleDialog
          state={roles}
          accountId={actor?.accountId}
          change={setRoles}
          close={() => setChoosingRole(false)}
        />
      )}
      {action?.kind === 'voice' && (
        <VoiceDialog
          first={action.first ?? ''}
          ask={spoken => {
            open(null);
            send(spoken);
          }}
          plan={notes => open({ kind: 'plan', notes })}
          close={() => open(null)}
          handsFree={handsFree}
          setHandsFree={changeHandsFree}
        />
      )}
      {action?.kind === 'plan' && (
        <PlanDialog first={action.notes ?? ''} project={project} projects={choices} close={() => open(null)} saved={planned} />
      )}
      {action && !['plan', 'voice'].includes(action.kind) && (
        <Dialog
          key={action.kind + (action.index ?? '') + (action.issue?.key ?? '') + (action.prefill ? 'p' : '')}
          action={action}
          row={row}
          project={project}
          projects={board?.choices ?? []}
          close={() => open(null)}
          saved={saved}
          actor={actor}
        />
      )}
      </Suspense>
    </div>
  );
}
