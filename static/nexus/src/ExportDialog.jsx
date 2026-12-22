import React, { useMemo, useRef, useState } from 'react';
import { csvFileName, defaultSeparator, traceCsv } from './lib/csv.js';
import { plural } from './lib/format.js';
import { useModal } from './lib/useModal.js';
import { Icon } from './ui.jsx';

const separators = [{ value: ',', label: 'Comma' }, { value: ';', label: 'Semicolon' }];

export function ExportDialog({ rows, more, close }) {
  const { ref, leave, className } = useModal();
  const [status, setStatus] = useState('');
  const output = useRef(null);
  const [separator, setSeparator] = useState(() => defaultSeparator());
  const csv = useMemo(() => traceCsv(rows, separator), [rows, separator]);

  const download = () => {
    const url = URL.createObjectURL(new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = csvFileName();
    ref.current.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setStatus('Download requested. If no file appears, use Copy CSV.');
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(csv);
      setStatus('CSV copied.');
    } catch (error) {
      console.warn('Clipboard unavailable.', error);
      output.current.select();
      setStatus('Press Ctrl+C or Cmd+C to copy the selected text.');
    }
  };

  return (
    <dialog
      ref={ref}
      className={className + ' modal-wide'}
      aria-labelledby="export-title"
      onCancel={event => {
        event.preventDefault();
        leave(close);
      }}
    >
      <div className="modal-head">
        <h2 id="export-title">Export traceability matrix</h2>
        <button type="button" className="icon-btn" onClick={() => leave(close)} aria-label="Close">
          <Icon name="close" size={15} />
        </button>
      </div>
      <div className="modal-body">
        <p className="section-note">
          {plural(rows.length, 'requirement', 'requirements')} from the current list, one line per criterion.
          {more && ' Only the 50 most recently updated requirements are loaded.'}
        </p>
        <div className="field">
          <span className="field-label">Column separator</span>
          <div className="view-switch" role="group" aria-label="Column separator">
            {separators.map(item => (
              <button
                key={item.value}
                type="button"
                className={'btn btn-sm' + (item.value === separator ? ' view-on' : ' btn-subtle')}
                aria-pressed={item.value === separator}
                onClick={() => {
                  setSeparator(item.value);
                  setStatus('');
                }}
              >
                {item.label}
              </button>
            ))}
          </div>
          <span className="hint">If Excel puts everything in one column, choose the other separator and download again.</span>
        </div>
        <label className="field" htmlFor="export-csv">
          <span className="field-label">CSV preview</span>
          <textarea id="export-csv" ref={output} rows={8} value={csv} readOnly wrap="off" />
        </label>
        <p className="hint" role="status">{status}</p>
      </div>
      <div className="modal-foot">
        <button type="button" className="btn" onClick={copy}>Copy CSV</button>
        <button type="button" className="btn btn-primary" onClick={download}>Download file</button>
      </div>
    </dialog>
  );
}
