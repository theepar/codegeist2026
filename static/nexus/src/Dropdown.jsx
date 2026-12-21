import React, { useEffect, useId, useRef, useState } from 'react';

export function Dropdown({ value, options, onChange, placeholder = 'Select…', disabled = false, labelledBy, className = '' }) {
  const id = useId();
  const root = useRef(null);
  const [open, setOpen] = useState(false);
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

  const choose = index => {
    const option = options[index];
    if (!option || option.disabled) return;
    onChange(option.value);
    setOpen(false);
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
        aria-activedescendant={open ? id + '-' + activeIndex : undefined}
        aria-labelledby={labelledBy}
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
      <div className="dropdown-menu" role="listbox" id={id} aria-labelledby={labelledBy} hidden={!open}>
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
