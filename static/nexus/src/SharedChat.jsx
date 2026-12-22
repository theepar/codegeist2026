import React from 'react';
import { AskAgent } from './AskAgent.jsx';
import { Answering, Composer, Message, OpeningChat, ThreadEnd } from './ChatParts.jsx';
import { Icon } from './ui.jsx';
import { audienceLabel } from './lib/sharedChats.js';

function Turn({ turn, accountId, actorName, names, links, run }) {
  const mine = turn.author === accountId;
  const author = mine ? actorName : names.get(turn.author) ?? 'A teammate';
  if (turn.pending) return <Answering text={mine ? 'Answering your question' : author + ' is asking the assistant'} />;
  if (turn.hidden) {
    return <p className="chat-hidden">A question by {author} is hidden. It uses Jira issues that you cannot open or that no longer exist.</p>;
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

function OwnQuestion({ item, actorName, links, retry }) {
  return (
    <>
      <Message message={{ role: 'user', text: item.question, at: item.askedAt }} author={actorName} />
      {item.error
        ? <Message message={{ role: 'assistant', error: true, text: item.error }} shared links={links} retry={retry} />
        : <Answering />}
    </>
  );
}

export function SharedChat({ shared, accountId, actorName, roles, project, links, run, menu, edit }) {
  const { chat, turns, names, questions } = shared;
  const waiting = questions.filter(item => !item.error).length;
  const shown = turns?.filter(turn => !(turn.pending && turn.author === accountId && waiting));
  const audience = audienceLabel(chat.audience, roles);
  const lastQuestion = turns?.findLast(turn => turn.question)?.question;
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
        {lastQuestion && <AskAgent className="btn btn-sm btn-subtle" prompt={lastQuestion} />}
      </header>
      <div className="thread" role="log" aria-live="polite">
        {!turns && <OpeningChat />}
        {shown?.map(turn => (
          <Turn key={turn.id} turn={turn} accountId={accountId} actorName={actorName} names={names} links={links} run={run} />
        ))}
        {questions.map(item => (
          <OwnQuestion key={item.key} item={item} actorName={actorName} links={links} retry={() => shared.ask(item.question, project)} />
        ))}
        <ThreadEnd count={turns?.filter(turn => !turn.pending).length} state={questions.length + ':' + waiting} />
      </div>
      <p className="section-note chat-reach">
        {chat.mine ? 'You shared this chat.' : (names.get(chat.owner) ?? 'A teammate') + ' shared this chat.'}
        {' '}Everyone in it sees your questions, your name and the time.
      </p>
      <Composer
        key={chat.id}
        shared
        locked={!turns}
        send={question => shared.ask(question, project)}
        placeholder="Ask in this shared chat"
      />
    </section>
  );
}
