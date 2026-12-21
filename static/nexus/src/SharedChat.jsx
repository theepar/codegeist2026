import React from 'react';
import { AskAgent } from './AskAgent.jsx';
import { Answering, Composer, Message, OpeningChat, ThreadEnd } from './ChatParts.jsx';
import { Icon } from './ui.jsx';
import { audienceLabel } from './lib/sharedChats.js';

function Turn({ turn, accountId, actorName, names, links, run }) {
  const mine = turn.author === accountId;
  const author = mine ? actorName : names.get(turn.author) ?? 'A teammate';
  if (turn.hidden) {
    return <p className="chat-hidden">A question by {author} is hidden. It uses Jira issues you cannot open.</p>;
  }
  return (
    <>
      <Message message={{ role: 'user', text: turn.question, at: turn.askedAt }} author={author} peer={!mine} />
      <Message
        message={{ role: 'assistant', text: turn.reply, at: turn.answeredAt, flags: turn.flags, actions: turn.actions }}
        note={turn.copied ? 'copied from a private chat' : ''}
        links={links}
        run={run}
      />
    </>
  );
}

export function SharedChat({ shared, accountId, actorName, roles, project, links, run, menu, edit }) {
  const { chat, turns, names, asking, failure } = shared;
  const answering = asking?.id === chat.id;
  const pending = answering ? asking : failure;
  const audience = audienceLabel(chat.audience, roles);
  const lastQuestion = turns?.findLast(turn => !turn.hidden)?.question;
  return (
    <section className="card chat" aria-label="Shared conversation">
      <header className="chat-head">
        {menu}
        <h2 className="section-title">{chat.title}</h2>
        <span className="lozenge lozenge-info chat-audience" title={'Shared with: ' + audience}>
          <Icon name="users" size={14} />
          <span>{audience}</span>
        </span>
        {chat.mine && <button type="button" className="btn btn-sm" onClick={edit}>Access</button>}
        {lastQuestion && <AskAgent className="btn btn-sm" prompt={lastQuestion} />}
      </header>
      <div className="thread" role="log" aria-live="polite">
        {!turns && <OpeningChat />}
        {turns?.map(turn => (
          <Turn key={turn.id} turn={turn} accountId={accountId} actorName={actorName} names={names} links={links} run={run} />
        ))}
        {pending && <Message message={{ role: 'user', text: pending.question, at: pending.askedAt }} author={actorName} />}
        {answering && <Answering />}
        {failure && !answering && (
          <Message
            message={{ role: 'assistant', error: true, text: failure.text }}
            links={links}
            retry={() => shared.ask(failure.question, project)}
          />
        )}
        <ThreadEnd count={turns?.length} state={answering ? 'answering' : failure ? 'failed' : 'idle'} />
      </div>
      <p className="section-note chat-reach">
        {chat.mine ? 'You shared this chat.' : (names.get(chat.owner) ?? 'A teammate') + ' shared this chat.'}
        {' '}Everyone in it sees your questions, your name and the time.
      </p>
      <Composer
        key={chat.id}
        locked={Boolean(asking) || !turns}
        send={question => shared.ask(question, project)}
        placeholder="Ask in this shared chat"
      />
    </section>
  );
}
