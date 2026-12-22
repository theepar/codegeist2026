import assert from 'node:assert/strict';
import { test } from 'node:test';
import { samples } from '../../scripts/sample-data.mjs';
import { csvCell, csvFileName, defaultSeparator, traceCsv } from '../../static/nexus/src/lib/csv.js';
import { buildIssues } from '../ui/sample-issues.js';

const rows = buildIssues(samples).rows;

test('formula-like cells are neutralised and special characters are quoted', () => {
  for (const value of ['=1+1', '+1', '-1', '@cmd', '  =1', '\tx']) {
    assert.ok(csvCell(value).startsWith("'"), JSON.stringify(value));
  }
  assert.equal(csvCell('=HYPERLINK("x")'), '"\'=HYPERLINK(""x"")"');
  assert.equal(csvCell('a,b'), '"a,b"');
  assert.equal(csvCell('Refunds;=1+1;x'), '"Refunds;\'=1+1;x"');
  assert.equal(csvCell('one\n@two'), '"one\n\'@two"');
  assert.equal(csvCell('line 1\nline 2'), '"line 1\nline 2"');
  assert.equal(csvCell(undefined), '');
  assert.equal(csvCell(0), '0');
});

test('every line has the header width and every criterion gets one line', () => {
  const parse = text => [...text.matchAll(/("(?:[^"]|"")*"|[^",\r\n]*)(,|\r\n|$)/g)];
  let width = 0;
  const lines = [[]];
  for (const [, cell, end] of parse(traceCsv(rows))) {
    lines.at(-1).push(cell);
    if (end !== ',') {
      width ||= lines.at(-1).length;
      if (!end) break;
      lines.push([]);
    }
  }
  assert.ok(lines.every(line => line.length === width));
  assert.equal(lines.length - 1, rows.reduce((total, row) => total + Math.max(1, row.criteria.length), 0));
});

test('the separator follows the locale and can be changed', () => {
  assert.equal(defaultSeparator('id-ID'), ';');
  assert.equal(defaultSeparator('en-US'), ',');
  assert.ok(traceCsv(rows, ';').startsWith('Requirement;Summary;'));
  assert.equal(csvCell('a;b'), '"a;b"');
});

test('the file name carries the date', () => {
  assert.equal(csvFileName(new Date('2026-12-22T05:00:00Z')), 'nexus-traceability-2026-12-22.csv');
});
