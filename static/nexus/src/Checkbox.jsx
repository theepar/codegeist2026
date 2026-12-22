import React from 'react';
import { Icon } from './ui.jsx';

export function Checkbox({ checked, onChange, disabled = false, id }) {
  return (
    <span className="checkbox">
      <input
        id={id}
        type="checkbox"
        className="checkbox-input"
        checked={checked}
        disabled={disabled}
        onChange={event => onChange(event.target.checked)}
      />
      <span className="checkbox-box" aria-hidden="true">
        <Icon name="tick" size={13} weight="bold" />
      </span>
    </span>
  );
}
