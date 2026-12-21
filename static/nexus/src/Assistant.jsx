import React, { useState } from 'react';
import { AskAgent } from './AskAgent.jsx';
import { ChatHistory } from './ChatHistory.jsx';
import { Answering, Composer, Message, OpeningChat, ThreadEnd } from './ChatParts.jsx';
import { ProgressBadge } from './ProgressRing.jsx';
import { ShareDialog } from './ShareDialog.jsx';
import { SharedChat } from './SharedChat.jsx';
import { Icon } from './ui.jsx';
import { plural } from './lib/format.js';
import { smoothly } from './lib/motion.js';
import { byUrgency, nextAction } from './lib/progress.js';
import { turnsFrom } from './lib/sharedChats.js';
import { useSharedChats } from './lib/useSharedChats.js';

const SUGGESTED_ROWS = 3;

const starters = [
  { tone: 'sky', icon: 'warn', title: 'Find blockers', text: 'What blocks release readiness right now?' },
  { tone: 'yellow', icon: 'clock', title: 'Rank the risks', text: 'Which requirements are most at risk?' },
  { tone: 'plain', icon: 'shield', title: 'Spot missing evidence', text: 'Which criteria still need evidence?' },
  { tone: 'navy', icon: 'list', title: 'Draft criteria', text: 'Draft acceptance criteria for a password reset flow' },
];

function Welcome({ rows, send }) {
  return (
    <div className="welcome">
      <h2>{rows.length ? 'What do you want to know about this release?' : 'Describe a feature to get a draft requirement'}</h2>
      <p className="lede">
        {rows.length
          ? 'I read ' + plural(Math.min(rows.length, 40), 'tracked requirement', 'tracked requirements') + ' from Jira. Nothing changes until you confirm.'
          : 'I will suggest acceptance criteria. Nothing changes in Jira until you confirm.'}
      </p>
      <div className="starters">
        {starters.map(starter => (
          <button key={starter.title} type="button" className={'starter stat-' + starter.tone} onClick={() => send(starter.text)}>
            <span className="stat-icon"><Icon name={starter.icon} size={16} /></span>
            <strong>{starter.title}</strong>
            <span>{starter.text}</span>
          </button>
        ))}
      </div>
      {rows.length > 0 && (
        <>
          <h3>Or ask about one requirement</h3>
          <ul className="ask-rows">
            {byUrgency(rows).slice(0, SUGGESTED_ROWS).map(row => (
              <li key={row.issue.key}>
                <button
                  type="button"
                  className="ask-row"
                  onClick={() => send('What does ' + row.issue.key + ' need before it can be signed off?')}
                >
                  <ProgressBadge row={row} />
                  <span>
                    <strong>{row.issue.fields.summary}</strong>
                    <small>{row.issue.key}, {nextAction(row).text}</small>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

function WaitNotice({ answering, cancel }) {
  return (
    <div className="msg-busy msg-wait enter">
      <Icon name="clock" size={16} />
      <span role="status">Waiting for a free slot. {plural(answering, 'chat is answering', 'chats are answering')}.</span>
      <button type="button" className="btn btn-sm" onClick={cancel}>Cancel</button>
    </div>
  );
}

function Thread({ messages, author, links, run, retry, answering, queued }) {
  return (
    <>
      {messages.map((message, index) => (
        <Message
          key={index}
          message={message}
          author={author}
          links={links}
          run={run}
          retry={message.error && !answering && !queued && index === messages.length - 1 ? () => retry(message.question) : undefined}
        />
      ))}
      {answering && <Answering />}
      {queued && <WaitNotice {...queued} />}
      <ThreadEnd count={messages.length} state={answering ? 'answering' : queued ? 'queued' : 'idle'} />
    </>
  );
}

function PrivateChat({ chat, messages, activeId, author, rows, links, answering, queued, notice, menu, share, send, run }) {
  const shareable = !answering && !queued && turnsFrom(messages ?? []).length > 0;
  const lastQuestion = messages?.findLast(message => message.role === 'user')?.text;
  return (
    <section className="card chat" aria-label="Conversation">
      <header className="chat-head">
        {menu}
        <h2 className="section-title">{chat?.title ?? 'New chat'}</h2>
        <span className="lozenge" title="Only you can see this chat">Only you</span>
        {share && shareable && <button type="button" className="btn btn-sm" onClick={share}>Share</button>}
        <AskAgent className="btn btn-sm" prompt={lastQuestion ?? 'What blocks the release right now?'} />
      </header>
      {notice && <p className="callout callout-warn" role="status">{notice}</p>}
      <div className="thread" role="log" aria-live="polite">
        {!activeId && <Welcome rows={rows} send={send} />}
        {activeId && !messages && <OpeningChat />}
        {activeId && messages && (
          <Thread
            key={activeId}
            messages={messages}
            author={author}
            links={links}
            run={run}
            retry={send}
            answering={answering}
            queued={queued}
          />
        )}
      </div>
      <Composer key={activeId ?? 'new'} locked={answering || Boolean(queued) || Boolean(activeId && !messages)} send={send} />
    </section>
  );
}

export function Assistant({ state, store, rows, project, send, run, select, actor, roles }) {
  const [historyShown, setHistoryShown] = useState(false);
  const [sharing, setSharing] = useState(false);
  const shared = useSharedChats(actor?.accountId, roles?.mine);
  const roleList = roles?.roles ?? [];
  const author = actor?.displayName ?? 'You';
  const { chats, threads, activeId, busy, waiting, message } = state;
  const active = chats.find(chat => chat.id === activeId);
  const messages = threads[activeId];
  const answering = busy.includes(activeId);
  const queued = waiting.includes(activeId) ? { answering: busy.length, cancel: () => store.cancel(activeId) } : null;
  const links = {
    tracked: new Set(rows.map(row => row.issue.key)),
    issues: new Set(rows.flatMap(row => row.keys)),
    select,
  };

  const show = change => {
    setHistoryShown(false);
    smoothly('list', change);
  };

  const showPrivate = change => show(() => {
    shared.close();
    change();
  });

  const menu = (
    <button type="button" className="btn btn-sm chat-menu" aria-expanded={historyShown} onClick={() => setHistoryShown(shown => !shown)}>
      <Icon name="sidebar" size={14} />
      Chats ({chats.length + shared.chats.length})
    </button>
  );

  return (
    <div className="assistant">
      <ChatHistory
        {...state}
        activeId={shared.chat ? null : activeId}
        shown={historyShown}
        shared={shared}
        roles={roleList}
        openShared={id => show(() => shared.open(id))}
        start={() => showPrivate(store.start)}
        open={id => showPrivate(() => { store.open(id); })}
        remove={id => { store.remove(id); }}
        saveAll={store.saveAll}
      />
      {shared.chat ? (
        <SharedChat
          shared={shared}
          accountId={actor.accountId}
          actorName={author}
          roles={roleList}
          project={project}
          links={links}
          run={run}
          menu={menu}
          edit={() => setSharing(true)}
        />
      ) : (
        <PrivateChat
          chat={active}
          messages={messages}
          activeId={activeId}
          author={author}
          rows={rows}
          links={links}
          answering={answering}
          queued={queued}
          notice={message || shared.notice}
          menu={menu}
          share={actor?.accountId ? () => setSharing(true) : undefined}
          send={send}
          run={run}
        />
      )}
      {sharing && (
        <ShareDialog
          audience={shared.chat?.audience}
          people={shared.chat?.people}
          roles={roleList}
          save={shared.chat ? shared.changeAudience : audience => shared.share(active.title, messages, audience)}
          stop={shared.chat?.mine ? shared.stop : undefined}
          close={() => setSharing(false)}
        />
      )}
    </div>
  );
}
