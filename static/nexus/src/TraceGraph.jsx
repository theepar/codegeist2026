import React, { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { router } from '@forge/bridge';
import { plural } from './lib/format.js';
import { columns, NODE_HEIGHT, pathThrough, sharedTasks, traceGraph } from './lib/traceGraph.js';

const MIN_COLUMN = 190;
const GUTTER = 0.3;
const HEAD = 32;
const PADDING = 4;

const kindName = { requirement: 'Requirement', criterion: 'Criterion', task: 'Task', hidden: 'Task', 'pull-request': 'Pull request' };

function useWidth() {
  const ref = useRef(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const measure = () => setWidth(ref.current.clientWidth - 2 * PADDING);
    const observer = new ResizeObserver(measure);
    observer.observe(ref.current);
    measure();
    return () => observer.disconnect();
  }, []);
  return [ref, width];
}

function columnsIn(width, count) {
  const size = Math.max(MIN_COLUMN, width / (count + GUTTER * (count - 1)));
  return { size, left: index => index * size * (1 + GUTTER), width: size * (count + GUTTER * (count - 1)) };
}

function Edge({ from, to, tone, state, place }) {
  const startX = place.left(from.column) + place.size;
  const endX = place.left(to.column);
  const startY = from.y + NODE_HEIGHT / 2;
  const endY = to.y + NODE_HEIGHT / 2;
  const bend = Math.min(80, (endX - startX) / 2);
  return (
    <path
      className={'graph-edge graph-' + tone + state}
      d={'M' + startX + ' ' + startY + ' C' + (startX + bend) + ' ' + startY + ' ' + (endX - bend) + ' ' + endY + ' ' + endX + ' ' + endY}
    />
  );
}

function Node({ node, state, style, point, activate }) {
  const content = (
    <>
      <span className={'graph-dot graph-dot-' + node.tone} aria-hidden="true" />
      <span className="graph-text">
        <strong>{[node.key && node.kind !== 'criterion' ? node.key : node.position, node.text].filter(Boolean).join(' ')}</strong>
        {node.note && <small>{node.note}</small>}
      </span>
    </>
  );
  const className = 'graph-node' + (node.missing ? ' graph-missing' : '') + state;
  const pointing = { onMouseEnter: () => point(node.id), onMouseLeave: () => point(null) };
  if (!activate) return <div className={className} style={style} title={node.text} {...pointing}>{content}</div>;
  return (
    <button
      type="button"
      className={className}
      style={style}
      title={node.text}
      aria-label={[kindName[node.kind], node.kind === 'criterion' ? node.position : node.key, node.text + ',', node.note].filter(Boolean).join(' ')}
      onClick={activate}
      {...pointing}
      onFocus={() => point(node.id)}
      onBlur={() => point(null)}
    >
      {content}
    </button>
  );
}

const openLink = url => { router.open(url).catch(error => console.warn('The link did not open.', error)); };

export function TraceGraph({ rows, code, select }) {
  const [ref, width] = useWidth();
  const [pointed, point] = useState(null);
  const graph = useMemo(() => traceGraph(rows, code?.tasks), [rows, code]);
  const path = pointed ? pathThrough(pointed, graph.edges) : null;
  const byId = new Map(graph.nodes.map(node => [node.id, node]));
  const used = columns.slice(0, 1 + Math.max(2, ...graph.nodes.map(node => node.column)));
  const place = columnsIn(width, used.length);
  const shared = sharedTasks(rows);
  const stateOf = on => (path ? (on ? ' graph-on' : ' graph-off') : '');

  const activations = {
    requirement: node => select && (() => select(node.key)),
    criterion: node => select && (() => select(node.key)),
    task: node => () => openLink('/browse/' + node.key),
    'pull-request': node => node.url && (() => openLink(node.url)),
  };

  return (
    <div className="graph">
      <div ref={ref} className="graph-scroll" tabIndex={-1}>
        {width > 0 && (
          <div className="graph-canvas" style={{ width: place.width, height: graph.height + HEAD }}>
            {used.map((name, index) => (
              <span key={name} className="graph-column" style={{ left: place.left(index), width: place.size }}>{name}</span>
            ))}
            <svg className="graph-lines" style={{ top: HEAD }} width={place.width} height={graph.height} aria-hidden="true">
              {graph.edges.map(edge => (
                <Edge
                  key={edge.from + edge.to}
                  from={byId.get(edge.from)}
                  to={byId.get(edge.to)}
                  tone={edge.tone}
                  place={place}
                  state={stateOf(path?.has(edge.from) && path.has(edge.to))}
                />
              ))}
            </svg>
            {graph.nodes.map(node => (
              <Node
                key={node.id}
                node={node}
                point={point}
                state={stateOf(path?.has(node.id))}
                style={{ left: place.left(node.column), top: node.y + HEAD, width: place.size, height: NODE_HEIGHT }}
                activate={activations[node.kind]?.(node)}
              />
            ))}
          </div>
        )}
      </div>
      <ul className="graph-legend" aria-label="Legend">
        <li><span className="graph-dot graph-dot-ok" />Current, done or merged</li>
        <li><span className="graph-dot graph-dot-info" />In progress or ready</li>
        <li><span className="graph-dot graph-dot-warn" />Needs a look</li>
        <li><span className="graph-dot graph-dot-none" />Nothing yet</li>
      </ul>
      {shared.length > 0 && (
        <p className="section-note">
          {plural(shared.length, 'task serves', 'tasks serve')} more than one requirement: {shared.map(item => item.key).join(', ')}. A change there can make evidence out of date in each of them.
        </p>
      )}
      <p className="section-note">
        {code?.available
          ? 'Pull requests come from the Atlassian Teamwork Graph, with your permissions.'
          : 'Pull requests appear here when Teamwork Graph is on and a code tool is connected to Jira.'}
      </p>
    </div>
  );
}
