import React, { useEffect, useRef } from 'react';
import { reducedMotion } from './lib/motion.js';

const NODES = 9;
const WIDTH = 360;
const MIDDLE = 48;
const SPACE = WIDTH / (NODES + 1);
const REST = 3;
const REACH = 34;
const SMOOTHING = 0.14;
const IDLE_LEVEL = 0.12;

const xOf = index => SPACE * (index + 1);
const reach = index => Math.sin((Math.PI * (index + 1)) / (NODES + 1));

function curve(points) {
  return points.slice(1).reduce((path, [x, y], index) => {
    const [fromX, fromY] = points[index];
    const half = (fromX + x) / 2;
    return path + ' C' + half + ' ' + fromY + ' ' + half + ' ' + y + ' ' + x + ' ' + y;
  }, 'M' + points[0].join(' '));
}

async function openMeter() {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const context = new AudioContext();
  const analyser = Object.assign(context.createAnalyser(), { fftSize: 512 });
  context.createMediaStreamSource(stream).connect(analyser);
  const samples = new Float32Array(analyser.fftSize);
  return {
    read: () => {
      analyser.getFloatTimeDomainData(samples);
      return Math.min(1, Math.sqrt(samples.reduce((sum, value) => sum + value * value, 0) / samples.length) * 7);
    },
    close: () => {
      stream.getTracks().forEach(track => track.stop());
      context.close();
    },
  };
}

export function VoiceTrace({ listening, heard }) {
  const line = useRef(null);
  const nodes = useRef([]);
  const nudge = useRef(0);

  useEffect(() => {
    if (heard) nudge.current = 0.7;
  }, [heard]);

  useEffect(() => {
    if (!listening || reducedMotion()) return undefined;
    let meter = null;
    let closed = false;
    let level = 0;
    let frame = 0;
    openMeter().then(opened => {
      if (closed) opened.close();
      else meter = opened;
    }).catch(error => console.warn('The voice line follows the transcript instead of the volume.', error));

    const draw = time => {
      nudge.current *= 0.94;
      const target = Math.max(meter ? meter.read() : nudge.current, IDLE_LEVEL);
      level += (target - level) * SMOOTHING;
      const points = Array.from({ length: NODES }, (_, index) => [
        xOf(index),
        MIDDLE + Math.sin(time / 260 + index * 1.1) * (REST + level * REACH) * reach(index),
      ]);
      line.current.setAttribute('d', curve([[0, MIDDLE], ...points, [WIDTH, MIDDLE]]));
      nodes.current.forEach((node, index) => {
        node.setAttribute('cy', points[index][1]);
        node.setAttribute('r', 5 + level * 5 * reach(index));
      });
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => {
      closed = true;
      cancelAnimationFrame(frame);
      meter?.close();
    };
  }, [listening]);

  return (
    <svg className={'voice-trace' + (listening ? ' voice-trace-on' : '')} viewBox={'0 0 ' + WIDTH + ' ' + MIDDLE * 2} aria-hidden="true">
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
