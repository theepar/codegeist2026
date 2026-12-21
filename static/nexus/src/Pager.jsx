import React, { useState } from 'react';
import { Icon } from './ui.jsx';
import { smoothly } from './lib/motion.js';

export function usePaging(items, size) {
  const [page, setPage] = useState(0);
  const last = Math.max(0, Math.ceil(items.length / size) - 1);
  const current = Math.min(page, last);
  return {
    page: current,
    size,
    total: items.length,
    shown: items.slice(current * size, (current + 1) * size),
    turn: next => smoothly('list', () => setPage(next)),
    reset: () => setPage(0),
  };
}

function PageButton({ label, disabled, go, back = false }) {
  return (
    <button
      type="button"
      className={'paging-btn' + (back ? ' paging-back' : '')}
      aria-label={label}
      title={label}
      aria-disabled={disabled}
      onClick={disabled ? undefined : go}
    >
      <Icon name="caret" size={16} weight="bold" />
    </button>
  );
}

export function Pager({ label, paging }) {
  const { page, size, total, turn } = paging;
  if (total <= size) return null;
  const start = page * size;
  const end = Math.min(total, start + size);
  return (
    <nav className="paging" aria-label={'Pages of ' + label}>
      <p className="paging-count" aria-live="polite">{start + 1 + '–' + end + ' of ' + total}</p>
      <div className="paging-buttons">
        <PageButton label={'Previous page of ' + label} disabled={page === 0} go={() => turn(page - 1)} back />
        <PageButton label={'Next page of ' + label} disabled={end >= total} go={() => turn(page + 1)} />
      </div>
    </nav>
  );
}
