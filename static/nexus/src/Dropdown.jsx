import React, { memo, useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';

const Option = memo(function Option({ option, id, index, active, selected, choose, hover }) {
  return (
    <button
      type="button"
      role="option"
      id={id + '-' + index}
      aria-selected={selected}
      disabled={option.disabled}
      tabIndex={-1}
      className={'dropdown-option' + (active ? ' dropdown-option-active' : '')}
      onMouseMove={() => hover(index, active)}
      onMouseDown={event => event.preventDefault()}
      onClick={() => choose(index)}
    >
      <span>{option.label}</span>
      {selected && <span className="dropdown-check" aria-hidden="true">✓</span>}
    </button>
  );
});

export function Dropdown({ value, options, onChange, placeholder = 'Select…', disabled = false, labelledBy, className = '' }) {
  const id = useId();
  const root = useRef(null);
  const [open, setOpen] = useState(false);
  const frame = useRef(null);
  const scroll = useRef(true);
  const match = useMemo(() => options.findIndex(option => option.value === value), [options, value]);
  const selectedIndex = Math.max(0, match);
  const [activeIndex, setActiveIndex] = useState(selectedIndex);
  const selected = options[match];
  const focusedIndex = options[activeIndex] ? activeIndex : selectedIndex;
  const activeId = open && options[focusedIndex] ? id + '-' + focusedIndex : undefined;

  useLayoutEffect(() => {
    if (activeId && scroll.current) document.getElementById(activeId)?.scrollIntoView({ block: 'nearest' });
  }, [activeId]);

  const hover = useCallback((index, active) => {
    cancelAnimationFrame(frame.current);
    if (active) return;
    frame.current = requestAnimationFrame(() => {
      scroll.current = false;
      setActiveIndex(index);
    });
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    const closeOutside = event => {
      if (!root.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener('pointerdown', closeOutside);
    return () => {
      document.removeEventListener('pointerdown', closeOutside);
      cancelAnimationFrame(frame.current);
    };
  }, [open]);

  const choose = useCallback(index => {
    const option = options[index];
    if (!option || option.disabled) return;
    onChange(option.value);
    setOpen(false);
  }, [options, onChange]);

  const handleKeyDown = event => {
    cancelAnimationFrame(frame.current);
    scroll.current = true;
    if (event.key === 'Tab') setOpen(false);
    if (!options.length) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!open) {
        setActiveIndex(selectedIndex);
        setOpen(true);
        return;
      }
      const direction = event.key === 'ArrowDown' ? 1 : -1;
      setActiveIndex((focusedIndex + direction + options.length) % options.length);
    } else if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault();
      setActiveIndex(event.key === 'Home' ? 0 : options.length - 1);
      setOpen(true);
    } else if ((event.key === 'Enter' || event.key === ' ') && open) {
      event.preventDefault();
      choose(focusedIndex);
    } else if (event.key === 'Escape' && open) {
      event.preventDefault();
      setOpen(false);
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      setActiveIndex(selectedIndex);
      setOpen(true);
    }
  };

  return (
    <div className={'dropdown' + (className ? ' ' + className : '')} ref={root}>
      <button
        type="button"
        className="dropdown-trigger"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={id}
        aria-activedescendant={activeId}
        aria-labelledby={labelledBy}
        disabled={disabled || !options.length}
        onClick={() => {
          scroll.current = true;
          setActiveIndex(selectedIndex);
          setOpen(current => !current);
        }}
        onKeyDown={handleKeyDown}
      >
        <span className="dropdown-label">{selected?.label ?? placeholder}</span>
        <span className="dropdown-chevron" aria-hidden="true" />
      </button>
      <div className="dropdown-menu" role="listbox" id={id} aria-labelledby={labelledBy} hidden={!open}>
        {open && options.map((option, index) => (
          <Option
            key={option.value}
            id={id}
            index={index}
            option={option}
            selected={index === match}
            active={index === focusedIndex}
            hover={hover}
            choose={choose}
          />
        ))}
      </div>
    </div>
  );
}
