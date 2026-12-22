import React, { useEffect, useRef } from 'react';
import { reducedMotion } from './lib/motion.js';

const NODES = 9;
const WIDTH = 360;
const MIDDLE = 36;
const SPACE = WIDTH / (NODES + 1);
const REST = 3;
const REACH = 26;
const SMOOTHING = 0.14;
const IDLE_LEVEL = 0.12;

const xOf = index => SPACE * (index + 1);
const reach = index => Math.sin((Math.PI * (index + 1)) / (NODES + 1));

const ownLevel = {
  speaking: time => 0.45 + 0.3 * Math.sin(time / 190) * Math.sin(time / 70),
  working: time => 0.2 + 0.12 * Math.sin(time / 320),
};

function curve(points) {
  return points.slice(1).reduce((path, [x, y], index) => {
    const [fromX, fromY] = points[index];
    const half = (fromX + x) / 2;
    return path + ' C' + half + ' ' + fromY + ' ' + half + ' ' + y + ' ' + x + ' ' + y;
  }, 'M' + points[0].join(' '));
}

export function VoiceTrace({ phase, heard, level }) {
  const line = useRef(null);
  const nodes = useRef([]);
  const nudge = useRef(0);
  const current = useRef({});
  current.current = { phase, level };
  const on = phase !== 'off';

  useEffect(() => {
    if (heard) nudge.current = 0.7;
  }, [heard]);

  useEffect(() => {
    if (!on || reducedMotion()) return undefined;
    let shown = 0;
    let frame = 0;
    const draw = time => {
      nudge.current *= 0.94;
      const heardLevel = () => current.current.level() ?? nudge.current;
      const target = Math.max((ownLevel[current.current.phase] ?? heardLevel)(time), IDLE_LEVEL);
      shown += (target - shown) * SMOOTHING;
      const points = Array.from({ length: NODES }, (_, index) => [
        xOf(index),
        MIDDLE + Math.sin(time / 260 + index * 1.1) * (REST + shown * REACH) * reach(index),
      ]);
      line.current.setAttribute('d', curve([[0, MIDDLE], ...points, [WIDTH, MIDDLE]]));
      nodes.current.forEach((node, index) => {
        node.setAttribute('cy', points[index][1]);
        node.setAttribute('r', 5 + shown * 5 * reach(index));
      });
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [on]);

  return (
    <svg className={'voice-trace' + (on ? ' voice-trace-on voice-trace-' + phase : '')} viewBox={'0 0 ' + WIDTH + ' ' + MIDDLE * 2} aria-hidden="true">
      <path ref={line} d={'M0 ' + MIDDLE + ' H' + WIDTH} />
      {Array.from({ length: NODES }, (_, index) => (
        <circle
          key={index}
          ref={node => { nodes.current[index] = node; }}
          className={index === (NODES - 1) / 2 ? 'voice-node voice-node-main' : 'voice-node'}
          cx={xOf(index)}
          cy={MIDDLE}
          r={5}
        />
      ))}
    </svg>
  );
}

export function VoicePause({ pause, text }) {
  return (
    <p className={'voice-pause' + (pause ? ' voice-pause-on' : '')} aria-hidden="true">
      <span key={text + pause} style={{ animationDuration: pause + 'ms' }} />
    </p>
  );
}
