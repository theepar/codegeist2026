import React, { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';

const GAP = 8;
const ROOM = 220;
const MIN_HEIGHT = 120;
const MAX_HEIGHT = 264;
const TYPING_MS = 700;
const CLIPPING = /(auto|scroll|hidden|clip)/;

function visibleBounds(element) {
  for (let node = element.parentElement; node; node = node.parentElement) {
    if (CLIPPING.test(getComputedStyle(node).overflowY)) {
      const box = node.getBoundingClientRect();
      return { top: Math.max(0, box.top), bottom: Math.min(window.innerHeight, box.bottom) };
    }
  }
  return { top: 0, bottom: window.innerHeight };
}

function placementFor(element) {
  const trigger = element.getBoundingClientRect();
  const bounds = visibleBounds(element);
  const below = bounds.bottom - trigger.bottom - GAP;
  const above = trigger.top - bounds.top - GAP;
  const up = below < ROOM && above > below;
  return { up, height: Math.max(MIN_HEIGHT, Math.min(MAX_HEIGHT, up ? above : below)) };
}

function matchFrom(options, start, text) {
  const skip = text.length === 1 ? 1 : 0;
  for (let offset = 0; offset < options.length; offset += 1) {
    const index = (start + skip + offset) % options.length;
    if (!options[index].disabled && options[index].label.toLowerCase().startsWith(text)) return index;
  }
  return -1;
}

export function Dropdown({ value, options, onChange, placeholder = 'Select…', disabled = false, labelledBy, label, id: triggerId, className = '' }) {
  const id = useId();
  const root = useRef(null);
  const menu = useRef(null);
  const typed = useRef({ text: '', at: 0 });
  const [open, setOpen] = useState(false);
  const [placement, setPlacement] = useState({ up: false, height: MAX_HEIGHT });
  const selectedIndex = Math.max(0, options.findIndex(option => option.value === value));
  const [activeIndex, setActiveIndex] = useState(selectedIndex);
  const selected = options.find(option => option.value === value);

  useEffect(() => {
    if (!open) return undefined;
    const closeOutside = event => {
      if (!root.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener('pointerdown', closeOutside);
    return () => document.removeEventListener('pointerdown', closeOutside);
  }, [open]);

  useLayoutEffect(() => {
    if (open) setPlacement(placementFor(root.current));
  }, [open]);

  useEffect(() => {
    if (open) menu.current?.children[activeIndex]?.scrollIntoView({ block: 'nearest' });
  }, [open, activeIndex, placement]);

  const choose = index => {
    const option = options[index];
    if (!option || option.disabled) return;
    onChange(option.value);
    setOpen(false);
  };

  const typeAhead = key => {
    const now = Date.now();
    const text = (now - typed.current.at < TYPING_MS ? typed.current.text : '') + key.toLowerCase();
    typed.current = { text, at: now };
    const match = matchFrom(options, open ? activeIndex : selectedIndex, text);
    if (match < 0) return;
    setActiveIndex(match);
    setOpen(true);
  };

  const handleKeyDown = event => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!open) {
        setActiveIndex(selectedIndex);
        setOpen(true);
        return;
      }
      const direction = event.key === 'ArrowDown' ? 1 : -1;
      setActiveIndex(index => (index + direction + options.length) % options.length);
    } else if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault();
      setActiveIndex(event.key === 'Home' ? 0 : options.length - 1);
      setOpen(true);
    } else if ((event.key === 'Enter' || event.key === ' ') && open) {
      event.preventDefault();
      choose(activeIndex);
    } else if (event.key === 'Escape' && open) {
      event.preventDefault();
      event.stopPropagation();
      setOpen(false);
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      setActiveIndex(selectedIndex);
      setOpen(true);
    } else if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
      event.preventDefault();
      typeAhead(event.key);
    }
  };

  return (
    <div className={'dropdown' + (placement.up ? ' dropdown-up' : '') + (className ? ' ' + className : '')} ref={root}>
      <button
        type="button"
        id={triggerId}
        className="dropdown-trigger"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={id}
        aria-activedescendant={open ? id + '-' + activeIndex : undefined}
        aria-labelledby={labelledBy}
        aria-label={labelledBy ? undefined : label}
        title={selected?.label}
        disabled={disabled}
        onClick={() => {
          setActiveIndex(selectedIndex);
          setOpen(current => !current);
        }}
        onKeyDown={handleKeyDown}
      >
        <span className="dropdown-label">{selected?.label ?? placeholder}</span>
        <span className="dropdown-chevron" aria-hidden="true" />
      </button>
      <div
        ref={menu}
        className="dropdown-menu"
        role="listbox"
        id={id}
        aria-labelledby={labelledBy}
        aria-label={labelledBy ? undefined : label}
        hidden={!open}
        style={{ maxHeight: placement.height }}
      >
        {options.map((option, index) => (
          <button
            key={option.value}
            type="button"
            role="option"
            id={id + '-' + index}
            aria-selected={option.value === value}
            disabled={option.disabled}
            tabIndex={-1}
            className={'dropdown-option' + (index === activeIndex ? ' dropdown-option-active' : '')}
            onMouseEnter={() => setActiveIndex(index)}
            onClick={() => choose(index)}
          >
            <span>{option.label}</span>
            {option.value === value && <span className="dropdown-check" aria-hidden="true">✓</span>}
          </button>
        ))}
      </div>
    </div>
  );
}
