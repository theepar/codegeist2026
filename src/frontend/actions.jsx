import React, { useEffect, useState } from 'react';
import {
  Button, Label, Link, LoadingButton, Modal, ModalBody, ModalFooter, ModalTransition,
  RadioGroup, SectionMessage, Select, Stack, Text, TextArea, Textfield,
} from '@forge/react';
import * as jira from './jira';
import { attachProof, decide, outcomes, parseCriteria } from './trace';

const titles = {
  new: 'New requirement', track: 'Track a Jira issue', criteria: 'Acceptance criteria',
  work: 'Link delivery work', proof: 'Record evidence', review: 'Review requirement',
  transition: 'Change Jira status',
};

const buttons = {
  new: 'Create requirement', track: 'Track requirement', criteria: 'Save criteria',
  work: 'Link issue', proof: 'Save evidence', review: 'Save decision', transition: 'Change status',
};

function Choice({ name, label, value, options, change, disabled }) {
  return (
    <Stack space="space.050">
      <Label labelFor={name}>{label}</Label>
      <Select inputId={name} name={name} options={options} isDisabled={disabled}
        value={options.find(item => item.value === value) ?? null}
        onChange={option => change(option?.value ?? '')} />
    </Stack>
  );
}

function Field({ name, label, value, change, limit = 240, rows, hint, disabled }) {
  const props = {
    id: name, name, value, maxLength: limit, isDisabled: disabled,
    onChange: event => change(event.target.value),
  };
  return (
    <Stack space="space.050">
      <Label labelFor={name}>{label}</Label>
      {rows ? <TextArea {...props} minimumRows={rows} /> : <Textfield {...props} />}
      {hint && <Text size="small">{hint}</Text>}
    </Stack>
  );
}

function initialForm(action, row, project) {
  const item = row?.criteria[action.index];
  const chosen = row?.work.find(work => item?.proof?.work === work.key) ?? row?.work[0];
  return {
    project: row?.issue.fields.project.key ?? project, type: '', summary: '', key: '',
    criteria: row?.criteria.map(c => c.text).join('\n') ?? '',
    relation: '', mode: 'existing', transition: '', source: chosen?.key ?? '',
    note: item?.status === 'Current' ? item.proof.note : '', url: item?.proof?.url ?? '',
    reason: '', decision: '',
  };
}

function useChoices(kind, project, creating, issue, update) {
  const [types, setTypes] = useState([]);
  const [relations, setRelations] = useState([]);
  const [moves, setMoves] = useState([]);
  const [loadError, setLoadError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setLoadError('');
      try {
        if (kind === 'work') {
          const links = await jira.linkTypes();
          if (!active) return;
          setRelations(links);
          update(f => ({ ...f, relation: f.relation || links.find(l => l.value === 'Relates')?.value || '' }));
        }
        if (kind === 'transition') {
          const options = await jira.transitions(issue);
          if (active) setMoves(options);
        }
        if (creating && project) {
          const options = await jira.issueTypes(project);
          if (!active) return;
          setTypes(options);
          const preferred = kind === 'new' ? 'Story' : 'Task';
          const choice = options.find(t => t.label === preferred) ?? options.find(t => t.label === 'Task');
          update(f => ({ ...f, type: choice?.value ?? options[0].value }));
        }
      } catch (error) {
        if (active) setLoadError(error.message);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => { active = false; };
  }, [kind, project, creating, issue, update]);
  return { types, relations, moves, loading, loadError };
}

async function applyAction(action, row, form, rememberWork) {
  const { kind, issue, index } = action;
  if (kind === 'new') return jira.create(form);
  if (kind === 'track') return jira.track(form.key);
  if (kind === 'work') {
    const creating = form.mode === 'new';
    const key = creating ? await jira.create({ ...form, criteria: undefined }) : form.key;
    if (creating) rememberWork(key);
    await jira.linkWork(row, key, form.relation);
  }
  if (kind === 'criteria') {
    await jira.save(row, fresh => ({
      ...fresh.trace, criteria: parseCriteria(form.criteria, fresh.trace.criteria),
    }));
  }
  if (kind === 'proof') {
    await jira.save(row, fresh => attachProof(fresh, index, form.source, form.note.trim(), form.url.trim()));
  }
  if (kind === 'review') {
    await jira.save(row, fresh => decide(fresh, form.decision, form.reason.trim()));
  }
  if (kind === 'transition') {
    await jira.transition(row, issue, form.transition);
  }
  return row.issue.key;
}

function canSave(kind, f, creating) {
  if (creating && !(f.project && f.type && f.summary.trim())) return false;
  if (kind === 'track') return Boolean(f.key.trim());
  if (kind === 'work') return Boolean(f.relation && (creating || f.key.trim()));
  if (kind === 'proof') return Boolean(f.source && f.note.trim().length >= 10);
  if (kind === 'review') return Boolean(f.decision && f.reason.trim().length >= 10);
  if (kind === 'transition') return Boolean(f.transition);
  return Boolean(f.criteria.trim());
}

function Dialog({ action, row, projects, project, close, saved }) {
  const { kind, issue, index } = action;
  const [form, update] = useState(() => initialForm(action, row, project));
  const [saving, setSaving] = useState(false);
  const [created, setCreated] = useState('');
  const [pendingRemoval, setPendingRemoval] = useState(null);
  const [error, setError] = useState('');
  const creating = kind === 'new' || (kind === 'work' && form.mode === 'new');
  const { types, relations, moves, loading, loadError } = useChoices(kind, form.project, creating, issue, update);
  const field = name => ({
    name, value: form[name], disabled: saving,
    change: value => update(old => ({ ...old, [name]: value, ...(name === 'project' && { type: '' }) })),
  });
  const rememberWork = key => {
    setCreated(key);
    update(old => ({ ...old, key, mode: 'existing' }));
  };
  const submit = async () => {
    if (saving) return;
    setSaving(true);
    setError('');
    try {
      if (kind === 'criteria' && pendingRemoval !== form.criteria) {
        const next = parseCriteria(form.criteria, row.trace.criteria);
        const lost = row.trace.criteria.filter(c => c.proof).length - next.filter(c => c.proof).length;
        if (lost > 0) {
          setPendingRemoval(form.criteria);
          setSaving(false);
          return;
        }
      }
      const key = await applyAction(action, row, form, rememberWork);
      saved(key, kind, form.project);
    } catch (err) {
      setError(err.message || 'Unable to save. Refresh and try again.');
      setSaving(false);
    }
  };
  const disabled = loading || saving || Boolean(loadError) || !canSave(kind, form, creating);
  const removing = kind === 'criteria' && pendingRemoval === form.criteria;
  const label = removing ? 'Remove evidence and save' : kind === 'work' && creating ? 'Create and link' : buttons[kind];

  return (
    <Modal title={titles[kind]} width="medium" onClose={() => { if (!saving) close(); }}>
      <ModalBody>
        <Stack space="space.200">
          {row && issue?.key !== row.issue.key && <Text weight="bold">{row.issue.key} · {row.issue.fields.summary}</Text>}
          {kind === 'new' && (
            <Choice {...field('project')} options={projects} label="Jira project" />
          )}
          {kind === 'track' && (
            <Text>Enter an existing issue key. NEXUS adds the nexus-requirement label and keeps its other labels.</Text>
          )}
          {kind === 'work' && (
            <Stack space="space.150">
              <RadioGroup name="mode" value={form.mode} isDisabled={saving}
                onChange={event => field('mode').change(event.target.value)}
                options={[{ label: 'Link an existing issue', value: 'existing' }, { label: 'Create a new issue', value: 'new' }]} />
              <Choice {...field('relation')} options={relations} label="Jira link type" />
              {created && <Text>Created {created}. Retry the link with this key if needed.</Text>}
            </Stack>
          )}
          {(kind === 'track' || (kind === 'work' && !creating)) && (
            <Field {...field('key')} label="Jira issue key" limit={64} hint="For example, APP-42" />
          )}
          {creating && (
            <Stack space="space.150">
              {kind === 'work' && <Text>New work will be created in {form.project}.</Text>}
              <Choice {...field('type')} options={types} label="Issue type" />
              <Field {...field('summary')} label="Summary" />
              <Text size="small">If the project requires other fields, create the issue in Jira and use its key here.</Text>
            </Stack>
          )}
          {(kind === 'new' || kind === 'criteria') && (
            <Field {...field('criteria')} label="Acceptance criteria" rows={4} limit={2410}
              hint="Enter one result per line, up to 10. Edited criteria need fresh evidence. Removing a line removes its evidence." />
          )}

          {removing && (
            <SectionMessage appearance="warning" title="This edit removes saved evidence">
              <Text>Some results no longer match a line. To keep the earlier evidence, edit wording first and add or remove lines in a separate save.</Text>
            </SectionMessage>
          )}
          {kind === 'proof' && (
            <Stack space="space.150">
              <Text>{row.criteria[index].text}</Text>
              <Choice {...field('source')} label="Linked Jira issue"
                options={row.work.map(w => ({ label: w.key + ' · ' + w.fields.summary, value: w.key }))} />
              <Field {...field('note')} label="Observed result" rows={3} limit={400}
                hint="Describe what you checked in at least 10 characters. Keep personal data and secrets out." />
              <Field {...field('url')} label="Pull request or test report URL (optional)" limit={600}
                hint="Use HTTPS. Reviewers open this link themselves. NEXUS does not fetch its contents." />
            </Stack>
          )}
          {kind === 'review' && (
            <Stack space="space.150">
              {row.criteria.length > 0 && <Text>{row.covered} of {row.criteria.length} criteria have current evidence.</Text>}
              {!row.complete && <Text>Verification unlocks after all linked work is Done and each criterion has current evidence.</Text>}
              <RadioGroup name="decision" value={form.decision} isDisabled={saving}
                onChange={event => field('decision').change(event.target.value)}
                options={Object.entries(outcomes).filter(([key]) => key !== 'verified' || row.complete)
                  .map(([value, text]) => ({ label: value === 'verified' ? 'Verify requirement' : text, value }))} />
              <Field {...field('reason')} label="Reason" rows={3} limit={400}
                hint="Enter at least 10 characters. This decision and its reason are visible to people who can see the issue." />
            </Stack>
          )}
          {kind === 'transition' && (
            <Stack space="space.150">
              <Link href={'/browse/' + issue.key} openNewTab>{issue.key} · {issue.fields.summary}</Link>
              <Text>Current status is {issue.fields.status.name}. This action changes the issue in Jira.</Text>
              {moves.length > 0 && <Choice {...field('transition')} options={moves} label="Available transition" />}
              {!loading && <Text size="small">For other transitions or required fields, open the issue in Jira.</Text>}
            </Stack>
          )}
          {loading && <Text>Checking Jira options…</Text>}
          {(error || loadError) && (
            <SectionMessage appearance="warning" title="Action incomplete"><Text>{error || loadError}</Text></SectionMessage>
          )}
        </Stack>
      </ModalBody>
      <ModalFooter>
        <Button appearance="subtle" onClick={close} isDisabled={saving}>Cancel</Button>
        <LoadingButton appearance="primary" isLoading={saving} isDisabled={disabled} onClick={submit}>{label}</LoadingButton>
      </ModalFooter>
    </Modal>
  );
}

export function Actions(props) {
  return (
    <ModalTransition>
      {props.action && <Dialog {...props} />}
    </ModalTransition>
  );
}
