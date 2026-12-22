import React, { useEffect, useReducer, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Checkbox } from './Checkbox.jsx';
import { Dropdown } from './Dropdown.jsx';
import { LanguageSelect } from './MicButton.jsx';
import { Icon } from './ui.jsx';
import { VoiceConfirm } from './VoiceConfirm.jsx';
import { VoicePause, VoiceTrace } from './VoiceTrace.jsx';
import { afterExit } from './lib/motion.js';
import { languageName, savedReplies, saveReplies, savedStyle, saveStyle, savedVoice, saveVoice, speechUnavailableReason } from './lib/speech.js';
import { deviceVoices, pickVoice, voiceId } from './lib/voiceOut.js';
import { useVoiceControl } from './lib/useVoiceControl.js';
import { topDialog } from './lib/voiceControls.js';

const titles = { listening: 'Listening', working: 'Working on it', speaking: 'Speaking', confirming: 'Yes or no?' };

function useTopLayer() {
  const [layer, setLayer] = useState(() => topDialog() ?? document.body);
  useEffect(() => {
    const update = () => setLayer(topDialog() ?? document.body);
    const observer = new MutationObserver(update);
    observer.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['open'] });
    update();
    return () => observer.disconnect();
  }, []);
  return layer;
}

function Layer({ children }) {
  const ref = useRef(null);
  useEffect(() => {
    if (ref.current.isConnected) ref.current.showPopover?.();
  }, []);
  return <div ref={ref} popover="manual" className="voice-layer">{children}</div>;
}

function Numbers({ picks }) {
  const [, redraw] = useReducer(count => count + 1, 0);
  useEffect(() => {
    window.addEventListener('scroll', redraw, true);
    window.addEventListener('resize', redraw);
    return () => {
      window.removeEventListener('scroll', redraw, true);
      window.removeEventListener('resize', redraw);
    };
  }, []);
  return picks.map(({ element }, index) => {
    const { left, top } = element.getBoundingClientRect();
    return <span key={index} className="voice-number" aria-hidden="true" style={{ left: Math.max(2, left - 6), top: Math.max(2, top - 8) }}>{index + 1}</span>;
  });
}

function Setting({ checked, change, title, note }) {
  return (
    <label className="voice-switch">
      <Checkbox checked={checked} onChange={change} />
      <span>
        <strong>{title}</strong>
        <small>{note}</small>
      </span>
    </label>
  );
}

const styles = [
  { value: 'warm', label: 'Warm' },
  { value: 'bright', label: 'Bright' },
  { value: 'steady', label: 'Steady' },
];

function voiceName(voice) {
  const name = voice.name?.replace(/^(Microsoft .+?) - .+$/, '$1');
  return name ? name + ' (' + voice.lang + ')' : voice.lang;
}

function ReplyVoice({ lang, preview, busy }) {
  const synth = globalThis.speechSynthesis;
  const [voices, setVoices] = useState(() => synth?.getVoices() ?? []);
  const [selected, setSelected] = useState(() => savedVoice(lang));
  const [style, setStyle] = useState(savedStyle);
  useEffect(() => {
    const update = () => setVoices(synth.getVoices());
    synth?.addEventListener?.('voiceschanged', update);
    return () => synth?.removeEventListener?.('voiceschanged', update);
  }, [synth]);
  const local = deviceVoices(voices, lang);
  const automatic = pickVoice(local, lang);
  if (!automatic) return <p className="muted small" role="status">No device voice for this language. Jira replies will appear as text.</p>;
  const options = local.map(voice => ({ value: voiceId(voice), label: voiceName(voice) }));
  const choose = id => {
    saveVoice(lang, id);
    setSelected(id);
  };
  const changeStyle = value => {
    saveStyle(value);
    setStyle(value);
  };
  return (
    <>
      <div className="voice-language">
        <span id="voice-device-label">Device voice</span>
        <Dropdown className="lang-select" labelledBy="voice-device-label" disabled={busy}
          value={options.some(option => option.value === selected) ? selected : ''}
          options={[{ value: '', label: 'Auto · ' + voiceName(automatic) }, ...options]} onChange={choose} />
      </div>
      <div className="voice-language">
        <span id="voice-style-label">Speaking style</span>
        <Dropdown className="lang-select" labelledBy="voice-style-label" disabled={busy}
          value={styles.some(item => item.value === style) ? style : 'warm'} options={styles} onChange={changeStyle} />
      </div>
      <button type="button" className="btn btn-sm voice-preview" disabled={busy} onClick={preview}>Preview voice</button>
    </>
  );
}

function Settings({ control, handsFree, setHandsFree, replies, setReplies }) {
  const { dictation, phase, preview, heard } = control;
  return (
    <div className="voice-settings">
      <div className="voice-language">
        <span id="voice-language-label">Spoken language</span>
        <LanguageSelect dictation={dictation} labelledBy="voice-language-label" disabled={phase !== 'listening' || dictation.installing} />
      </div>
      <Setting
        checked={handsFree}
        change={setHandsFree}
        title="Open when I say “Hey NEXUS”"
        note="While this tab is open and visible, your browser keeps listening and may send audio to its maker, for example Google for Chrome."
      />
      <Setting
        checked={replies}
        change={setReplies}
        title="Read replies aloud"
        note="Answers with Jira text are only read by a voice installed on this device."
      />
      {replies && <ReplyVoice key={dictation.spoken} lang={dictation.spoken} preview={preview} busy={phase !== 'listening' || Boolean(heard)} />}
    </div>
  );
}

function Transcript({ text, interim, message, hint }) {
  const box = useRef(null);
  useEffect(() => { box.current?.scrollTo({ top: text || interim ? box.current.scrollHeight : 0 }); }, [text, interim, message]);
  return (
    <div ref={box} className="voice-transcript" aria-label="Transcript" aria-live="polite">
      {text || interim
        ? <p>{text} <span className="voice-interim">{interim}</span></p>
        : <p className={message ? '' : 'muted'}>{message || hint}</p>}
    </div>
  );
}

function Unavailable({ reason, plan, close }) {
  return (
    <section className="voice-panel" aria-label="Voice control">
      <header className="voice-head">
        <h2>Voice is not available here</h2>
        <button type="button" className="icon-btn" onClick={close} aria-label="Close voice"><Icon name="close" size={16} /></button>
      </header>
      <p className="muted">{reason}</p>
      <div className="voice-actions">
        <button type="button" className="btn btn-primary" onClick={() => plan('')}>Write or paste notes</button>
      </div>
    </section>
  );
}

function Panel({ control, leaving, finish, plan, hint, ...settings }) {
  const [settingsShown, setSettingsShown] = useState(false);
  const { dictation, text, phase, message, pause, submit } = control;
  const { interim, listening, error, notice, download, installing } = dictation;
  const heard = (text + ' ' + interim).trim();
  const status = phase === 'listening' && !listening ? 'Not listening' : pause ? 'Go on, or pause to finish' : titles[phase];
  return (
    <section className={'voice-panel' + (leaving ? ' voice-panel-leaving' : '')} aria-label="Voice control">
      <header className="voice-head">
        <h2 role="status">{status}</h2>
        <button type="button" className={'icon-btn' + (settingsShown ? ' voice-settings-on' : '')} aria-expanded={settingsShown} aria-label="Voice settings" onClick={() => setSettingsShown(shown => !shown)}>
          <Icon name="sliders" size={16} />
        </button>
        <button type="button" className="icon-btn" disabled={phase !== 'listening' || installing} aria-label={listening ? 'Pause listening' : 'Listen again'} onClick={dictation.toggle}>
          <Icon name={listening ? 'stop' : 'mic'} size={16} />
        </button>
        <button type="button" className="icon-btn" onClick={finish} aria-label="Close voice"><Icon name="close" size={16} /></button>
      </header>
      <VoiceTrace phase={phase} listening={listening} heard={heard} level={dictation.level} beat={control.beat} />
      <Transcript text={text} interim={interim} message={message} hint={hint} />
      <VoicePause pause={pause} text={heard} />
      {notice && <p className="muted small" role="status">{notice}</p>}
      {error && <p className="text-warn" role="alert">{error}</p>}
      <div className="voice-actions">
        {download && (error || settingsShown) && !installing && (
          <button type="button" className="btn btn-sm" onClick={download}>Install {languageName(dictation.spoken)} speech pack</button>
        )}
        <button type="button" className="btn btn-sm" onClick={() => plan(heard)}>{heard ? 'Turn into requirements' : 'Write or paste notes'}</button>
        {heard && <button type="button" className="btn btn-sm btn-primary" onClick={() => submit(heard)}>Do it now</button>}
      </div>
      {settingsShown && <Settings control={control} {...settings} />}
    </section>
  );
}

function Session({ first, close, plan, handsFree, setHandsFree, ...rest }) {
  const [leaving, setLeaving] = useState(false);
  const [replies, setReplies] = useState(savedReplies);
  const layer = useTopLayer();
  const finish = () => {
    setLeaving(true);
    afterExit(close);
  };
  const startPlan = notes => {
    close();
    plan(notes);
  };
  const control = useVoiceControl({ first, finish, replies, plan: startPlan, ...rest });
  const { asked, picks, clearPicks } = control;
  const example = rest.requirements[0]?.key;

  useEffect(() => {
    const leaveOnEscape = event => {
      if (event.key !== 'Escape' || asked) return;
      event.preventDefault();
      event.stopPropagation();
      if (picks.length) clearPicks();
      else finish();
    };
    document.addEventListener('keydown', leaveOnEscape, true);
    return () => document.removeEventListener('keydown', leaveOnEscape, true);
  }, [asked, picks]);

  return (
    <>
      {!asked && createPortal(
        <Layer>
          <Numbers picks={picks} />
          <Panel
            control={control}
            leaving={leaving}
            finish={finish}
            plan={startPlan}
            hint={(example ? 'Try “check the evidence of ' + example + '”, or s' : 'S') + 'ay “numbers” to see every button.'}
            handsFree={handsFree}
            setHandsFree={setHandsFree}
            replies={replies}
            setReplies={on => {
              saveReplies(on);
              setReplies(on);
            }}
          />
        </Layer>,
        layer,
      )}
      {asked && <VoiceConfirm key={asked.name} asked={asked} phase={control.phase} message={control.message} text={control.text} pause={control.pause} dictation={control.dictation} beat={control.beat} />}
    </>
  );
}

export function VoicePanel(props) {
  const reason = speechUnavailableReason();
  if (!reason) return <Session {...props} />;
  const startPlan = notes => {
    props.close();
    props.plan(notes);
  };
  return createPortal(<Layer><Unavailable reason={reason} plan={startPlan} close={props.close} /></Layer>, document.body);
}
