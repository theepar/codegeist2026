import React, { useEffect, useRef } from 'react';

const WIDTH = 400;
const HEIGHT = 104;
const STRANDS = 18;

function paint(ctx, time, amplitude, working) {
  ctx.clearRect(0, 0, WIDTH, HEIGHT);
  const drift = time * (working ? 2.6 : 1);
  const crest = 0.5 + 0.19 * Math.sin(drift * 1.6);
  const waves = [];
  for (let x = 0; x <= WIDTH; x += 2) {
    const u = x / WIDTH;
    const focus = Math.exp(-35 * (u - crest) ** 2);
    const reach = Math.sin(Math.PI * u) ** 1.4;
    const size = reach * (working ? 6 + 23 * focus : 15 + 7 * focus + 25 * amplitude);
    const angle = u * 13 - drift * 1.7;
    const front = Math.sin(angle + 0.7 * Math.sin(drift + u * 6));
    const back = Math.cos(u * 16 + drift * 1.25);
    const middle = Math.sin(u * 10 + drift * 0.8) * 0.65;
    waves.push([size * front, size * middle, size * back]);
  }
  for (let band = 0; band < 2; band++) {
    for (let i = 0; i <= STRANDS; i++) {
      const part = i / STRANDS;
      const edge = i === 0 || i === STRANDS;
      ctx.globalAlpha = edge ? 0.92 : 0.14 + 0.24 * part;
      ctx.lineWidth = edge ? 1.6 : 0.8;
      ctx.beginPath();
      waves.forEach((wave, index) => {
        const y = wave[band] * (1 - part) + wave[band + 1] * part;
        ctx.lineTo(index * 2, HEIGHT / 2 + y);
      });
      ctx.stroke();
    }
  }
}

function colors(ctx, canvas) {
  const style = getComputedStyle(canvas);
  const gradient = ctx.createLinearGradient(0, 0, WIDTH, 0);
  ['--wave-left', '--wave-mid', '--wave-right'].forEach((token, index) => {
    gradient.addColorStop(index / 2, style.getPropertyValue(token).trim());
  });
  ctx.strokeStyle = gradient;
}

export function VoiceTrace({ phase, heard, level, listening = true, beat }) {
  const canvas = useRef(null);
  const meter = useRef(level);
  const impulse = useRef(0);
  const active = listening || phase === 'speaking' || phase === 'working' ? phase : 'off';
  useEffect(() => { meter.current = level; }, [level]);
  useEffect(() => {
    if (heard) impulse.current = performance.now();
  }, [heard]);

  useEffect(() => {
    if (!canvas.current.isConnected) return undefined;
    const ctx = canvas.current.getContext('2d');
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    ctx.setTransform(2, 0, 0, 2, 0, 0);
    colors(ctx, canvas.current);
    const start = performance.now();
    let frame;
    let previous = 0;
    let shown = 0;
    const draw = now => {
      const still = motion.matches || active === 'off';
      if (!still) frame = requestAnimationFrame(draw);
      if (!still && now - previous < 1000 / 45) return;
      const dt = Math.min(64, now - previous);
      previous = now;
      const speaking = active === 'speaking';
      const stamp = speaking ? beat?.current : impulse.current;
      const pulse = stamp ? Math.exp(-Math.max(0, now - stamp) / 230) : 0;
      const energy = speaking ? 0.32 + 0.16 * Math.sin(now / 85) + 0.5 * pulse : meter.current() ?? pulse;
      const target = Math.min(1, energy * 1.35);
      shown += (target - shown) * (1 - Math.exp(-dt / (target > shown ? 50 : 210)));
      const elapsed = now - start;
      const wake = active === 'listening' ? 0.72 * Math.exp(-elapsed / 410) : 0;
      paint(ctx, still ? 0 : now / 1000, still ? 0 : Math.max(wake, shown), active === 'working');
    };
    const restart = () => {
      cancelAnimationFrame(frame);
      draw(performance.now());
    };
    restart();
    motion.addEventListener('change', restart);
    return () => {
      cancelAnimationFrame(frame);
      motion.removeEventListener('change', restart);
    };
  }, [active, beat]);

  return (
    <div className={'voice-trace voice-trace-' + active + (active === 'off' ? '' : ' voice-trace-on')} aria-hidden="true">
      <canvas ref={canvas} width={WIDTH * 2} height={HEIGHT * 2} />
    </div>
  );
}

export function VoicePause({ pause, text }) {
  return (
    <p className={'voice-pause' + (pause ? ' voice-pause-on' : '')} aria-hidden="true">
      <span key={text + pause} style={{ animationDuration: pause + 'ms' }} />
    </p>
  );
}
