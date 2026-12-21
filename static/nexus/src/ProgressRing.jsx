import React from 'react';
import { Icon } from './ui.jsx';
import { progress } from './lib/progress.js';

const ARC = 79;
const CIRCLE = 400;

function Ring({ shares }) {
  return (
    <svg className="ring-svg" viewBox="0 0 100 100" aria-hidden="true">
      {shares.map((share, index) => (
        <g key={index} transform={'rotate(' + (index * 90 - 80.5) + ' 50 50)'}>
          <circle className="ring-track" cx="50" cy="50" r="42" pathLength={CIRCLE} strokeDasharray={ARC + ' ' + CIRCLE} />
          {share > 0 && (
            <circle className="ring-fill" cx="50" cy="50" r="42" pathLength={CIRCLE} strokeDasharray={share * ARC + ' ' + CIRCLE} />
          )}
        </g>
      ))}
    </svg>
  );
}

export function ProgressPanel({ row }) {
  const { shares, percent, done } = progress(row);
  return (
    <div className="hero-progress">
      <div className="ring ring-large">
        <Ring shares={shares} />
        <strong>{percent}<small>%</small></strong>
      </div>
      <p><strong>{done} of 4</strong> steps done</p>
    </div>
  );
}

export function ReleaseRing({ done, total }) {
  const share = total ? done / total : 0;
  return (
    <div className="hero-progress">
      <div className="ring ring-large">
        <svg className="ring-svg" viewBox="0 0 100 100" aria-hidden="true">
          <g transform="rotate(-90 50 50)">
            <circle className="ring-track" cx="50" cy="50" r="42" />
            {share > 0 && (
              <circle className="ring-fill" cx="50" cy="50" r="42" pathLength={CIRCLE} strokeDasharray={share * CIRCLE + ' ' + CIRCLE} />
            )}
          </g>
        </svg>
        <strong>{Math.floor(share * 100)}<small>%</small></strong>
      </div>
      <p><strong>{done} of {total}</strong> done</p>
    </div>
  );
}

export function ProgressBadge({ row }) {
  const { shares, percent } = progress(row);
  return (
    <span className="ring ring-small" role="img" aria-label={percent + ' percent complete'}>
      <Ring shares={shares} />
      {percent === 100 ? <Icon name="tick" size={14} weight="bold" /> : <strong aria-hidden="true">{percent}%</strong>}
    </span>
  );
}
