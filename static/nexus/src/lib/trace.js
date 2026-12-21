export const TRACE_KEY = 'com.codegeist.nexus.trace';
export const LEGACY_KEY = 'com.codegeist.nexus.review-history';
export const LABEL = 'nexus-requirement';
export const MAX_CRITERIA = 10;
export const traceProperties = [TRACE_KEY, LEGACY_KEY];
export const issueFields = ['summary', 'status', 'updated', 'issuelinks', 'project', 'description', 'labels', 'assignee', 'priority'];
export const workFields = ['summary', 'status', 'updated', 'labels', 'creator', 'assignee'];
export const outcomes = {
  verified: 'Verified',
  'needs-follow-up': 'Needs follow-up',
  'accepted-risk': 'Accepted risk',
  'no-action': 'No action needed',
};

export const validKey = key => typeof key === 'string' && /^[A-Z][A-Z0-9_]*-\d+$/.test(key);
export const isDone = issue => issue.fields.status?.statusCategory?.key === 'done';
const validText = (value, max, min = 1) =>
  typeof value === 'string' && value.trim().length >= min && value.length <= max;
const validDate = value => validText(value, 40) && Number.isFinite(Date.parse(value));

export function validateUrl(value) {
  if (value === '') return true;
  return validText(value, 600) && /^https:\/\/[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+(?:[/?#][^\s\\<>"\u0000-\u001f]*)?$/i.test(value);
}

function canonical(value) {
  if (Array.isArray(value)) return value.map(canonical);
  if (!value || typeof value !== 'object') return value;
  return Object.fromEntries(Object.keys(value).sort().map(key => [key, canonical(value[key])]));
}

export function fingerprint(value) {
  const input = JSON.stringify(canonical(value));
  let left = 2166136261;
  let right = 5381;
  for (let i = 0; i < input.length; i += 1) {
    left = Math.imul(left ^ input.charCodeAt(i), 16777619);
    right = Math.imul(right, 33) ^ input.charCodeAt(i);
  }
  return (left >>> 0).toString(16).padStart(8, '0') + (right >>> 0).toString(16).padStart(8, '0');
}

export function linkedKeys(issue) {
  return [...new Set((issue.fields.issuelinks ?? []).flatMap(link =>
    [link.inwardIssue?.key, link.outwardIssue?.key].filter(validKey),
  ))].sort();
}

export function parseCriteria(input, current = []) {
  const lines = input.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
  if (!lines.length || lines.length > MAX_CRITERIA || lines.some(line => line.length > 240)) {
    throw new Error('Use 1 to 10 criteria, one per line, up to 240 characters each.');
  }
  if (new Set(lines).size !== lines.length) throw new Error('Each criterion must be unique.');
  return lines.map((text, index) => {
    const same = current.find(item => item.text === text);
    if (same) return same;
    const previous = current[index];
    const proof = previous && lines.length === current.length && !lines.includes(previous.text)
      ? previous.proof : null;
    return { text, proof: proof ? { ...proof, original: proof.original ?? previous.text } : null };
  });
}

const validProof = proof => proof === null || (
  validKey(proof?.work) && validText(proof.note, 400, 10) && validateUrl(proof.url) &&
  validDate(proof.at) && validText(proof.basis, 16, 16) &&
  (proof.original === undefined || validText(proof.original, 240))
);

const validReview = item => typeof item?.decision === 'string' && Object.hasOwn(outcomes, item.decision) &&
  validText(item.reason, 900, 10) && validDate(item.at) && validText(item.basis, 16, 16) &&
  validText(item.coverage, 24) && (item.actor === undefined || (
    validText(item.actor.accountId, 255) && validText(item.actor.displayName, 255)
  ));

function validTrace(value) {
  return value?.version === 1 && Array.isArray(value.criteria) &&
    value.criteria.length <= MAX_CRITERIA &&
    value.criteria.every(c => validText(c?.text, 240) && validProof(c.proof)) &&
    new Set(value.criteria.map(c => c.text)).size === value.criteria.length &&
    Array.isArray(value.reviews) && value.reviews.length <= 20 && value.reviews.every(validReview);
}

export function newTrace(criteria) {
  return { version: 1, criteria: parseCriteria(criteria), reviews: [] };
}

function proofBasis(issue, text, work) {
  return fingerprint([issue.fields.summary, issue.fields.description ?? null, text, work.id,
    work.fields.summary, work.fields.status?.id, work.fields.updated]);
}

export function attachProof(row, index, workKey, note, url) {
  const work = row.work.find(item => item.key === workKey);
  const criterion = row.trace.criteria[index];
  if (!criterion || !work) throw new Error('Select a linked issue you can open.');
  if (!validateUrl(url)) throw new Error('Use a public HTTPS address without credentials, or leave the link blank.');
  if (!validText(note, 400, 10)) throw new Error('Describe the observed result in 10 to 400 characters.');
  const proof = {
    work: work.key, note, url, at: new Date().toISOString(),
    basis: proofBasis(row.issue, criterion.text, work),
  };
  return { ...row.trace, criteria: row.trace.criteria.map((c, i) => i === index ? { ...c, proof } : c) };
}

function inspectCriterion(issue, work, { text, proof }) {
  if (!proof) return { text, status: 'Missing evidence' };
  const source = work.find(item => item.key === proof.work);
  const valid = source && proof.basis === proofBasis(issue, text, source);
  return { text, proof, status: valid ? 'Current' : 'Recheck' };
}

function stageFor(row) {
  if (row.invalid) return 'Check saved data';
  if (!row.criteria.length) return 'Set criteria';
  if (!row.keys.length) return 'Link work';
  if (row.keys.length !== row.work.length) return 'Check access';
  if (row.openWork.length) return 'Finish work';
  if (row.stale) return 'Recheck evidence';
  if (row.covered < row.criteria.length) return 'Add evidence';
  if (row.verified) return 'Verified';
  return row.latest?.decision === 'needs-follow-up' && row.current ? 'Needs follow-up' : 'Ready for review';
}

export function inspect(issue, issues) {
  const keys = linkedKeys(issue);
  const work = keys.map(key => issues.get(key)).filter(Boolean);
  const value = issue.properties?.[TRACE_KEY];
  const invalid = value !== undefined && !validTrace(value);
  const trace = !invalid && value ? value : { version: 1, criteria: [], reviews: [] };
  const criteria = trace.criteria.map(c => inspectCriterion(issue, work, c));
  const covered = criteria.filter(c => c.status === 'Current').length;
  const stale = criteria.filter(c => c.status === 'Recheck').length;
  const openWork = work.filter(item => !isDone(item));
  const complete = keys.length > 0 && keys.length === work.length && !openWork.length &&
    criteria.length > 0 && covered === criteria.length;
  const basis = fingerprint([issue.fields.summary, issue.fields.description ?? null, keys,
    work.map(w => [w.key, w.fields.updated, w.fields.status?.id]), trace.criteria]);
  const latest = trace.reviews.at(-1);
  const current = latest?.basis === basis;
  const verified = complete && current && latest?.decision === 'verified';
  const changed = work.length > 0 && !criteria.some(c => c.proof) &&
    Date.parse(issue.fields.updated) > Math.max(...work.map(w => Date.parse(w.fields.updated))) + 60000;
  const row = { issue, work, keys, invalid, trace, criteria, covered, stale, openWork, complete,
    basis, latest, current, verified, changed, revision: fingerprint([basis, value]) };
  return { ...row, stage: stageFor(row) };
}

export function decide(row, decision, reason, actor) {
  if (!Object.hasOwn(outcomes, decision) || !validText(reason, 400, 10)) {
    throw new Error('Select a decision and enter a reason of 10 to 400 characters.');
  }
  if (!validText(actor?.accountId, 255) || !validText(actor?.displayName, 255)) {
    throw new Error('Could not identify the signed-in Jira user. Refresh and try again.');
  }
  if (decision === 'verified' && !row.complete) {
    throw new Error('Finish all linked work and provide current evidence for every criterion.');
  }
  const record = {
    decision, reason, at: new Date().toISOString(), basis: row.basis,
    coverage: row.criteria.length ? [row.covered, row.criteria.length].join('/') + ' covered' : 'No criteria yet',
    actor: { accountId: actor.accountId, displayName: actor.displayName },
  };
  return { ...row.trace, reviews: [...row.trace.reviews, record].slice(-20) };
}

export function legacyReviews(issue) {
  const history = issue.properties?.[LEGACY_KEY]?.history;
  if (!Array.isArray(history)) return [];
  return history.filter(item => item && ['needs-follow-up', 'accepted-risk', 'no-action'].includes(item.decision)
    && validText(item.reason, 900) && validDate(item.recordedAt)).slice(-20).map(item => ({
    decision: item.decision, at: item.recordedAt, reason: item.reason, coverage: 'Earlier review',
  }));
}
