import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { reducedMotion } from './lib/motion.js';

const LEAVE_MS = 140;

export function Swap({ id, children, className = '', resize = true }) {
  const frame = useRef(null);
  const content = useRef(null);
  const last = useRef(children);
  const [shown, setShown] = useState(id);
  const leaving = shown !== id;

  useEffect(() => {
    if (!leaving) last.current = children;
  });

  useEffect(() => {
    if (!leaving) return undefined;
    const timer = setTimeout(() => setShown(id), reducedMotion() ? 0 : LEAVE_MS);
    return () => clearTimeout(timer);
  }, [id, leaving]);

  useLayoutEffect(() => {
    if (!resize) return undefined;
    const observer = new ResizeObserver(() => {
      frame.current.style.height = content.current.offsetHeight + 'px';
    });
    observer.observe(content.current);
    return () => observer.disconnect();
  }, [resize]);

  return (
    <div ref={frame} className={'swap' + (resize ? ' swap-resize' : '') + (className ? ' ' + className : '')}>
      <div ref={content} className="swap-content">
        <div key={shown} className={'swap-item' + (leaving ? ' swap-leaving' : '')}>{leaving ? last.current : children}</div>
      </div>
    </div>
  );
}
