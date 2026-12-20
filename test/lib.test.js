'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const lib = require('../src/lib');

const reply = (data) => JSON.stringify({ jsonrpc: '2.0', id: 1, result: { content: [{ type: 'text', text: 'x' }], structuredContent: data } });

test('a name is reduced for comparison; site codes and suffixes do not count', () => {
  assert.strictEqual(lib.normalName('Intel Corporation (SC-12)'), 'intel');
  assert.strictEqual(lib.normalName('Acme Supplies, L.L.C.'), lib.normalName('ACME SUPPLIES LLC'));
  assert.notStrictEqual(lib.normalName('Intellicheck Inc'), lib.normalName('Intel Corp'));
  assert.strictEqual(lib.normalName('Rivian Automotive, Inc. / DE'), 'rivian automotive');
  assert.strictEqual(lib.normalName('APPLE INC /CA/'), 'apple');
  assert.strictEqual(lib.normalName('AT&T INC.'), 'at and t');
});

test('cleanName refuses empty and one-letter names, trims and caps length', () => {
  assert.strictEqual(lib.cleanName('').ok, false);
  assert.strictEqual(lib.cleanName('A').ok, false);
  assert.strictEqual(lib.cleanName('  Rivian\nAutomotive  ').name, 'Rivian Automotive');
  assert.strictEqual(lib.cleanName('x'.repeat(500)).name.length, 120);
});

test('readReply: rows, limit, error, server-sent event framing', () => {
  assert.deepStrictEqual(lib.readReply(reply({ results: [{ name: 'A' }] })), { state: 'ok', rows: [{ name: 'A' }] });
  assert.strictEqual(lib.readReply('data: ' + reply({ results: [] })).state, 'ok');
  assert.strictEqual(lib.readReply(reply({ limit_reached: true })).state, 'limit');
  assert.strictEqual(lib.readReply('not json').state, 'error');
  assert.strictEqual(lib.readReply(JSON.stringify({ error: { message: 'x' } })).state, 'error');
  assert.strictEqual(lib.readReply(JSON.stringify({ result: { isError: true, content: [{ type: 'text', text: 'down' }] } })).state, 'error');
});

test('rows under another name are similar names and are never counted', () => {
  const f = lib.finding('identity', 'Intel Corp', { state: 'ok', rows: [
    { name: 'INTEL CORP', cik: '0000050863', link: 'https://www.sec.gov/cgi-bin/browse-edgar?CIK=50863' },
    { name: 'INTELLICHECK, INC.', cik: '1040896', link: 'https://www.sec.gov/x' },
    { name: 'No Link Corp', cik: '1' },
  ] });
  assert.strictEqual(f.status, 'found');
  assert.strictEqual(f.records.length, 1);
  assert.strictEqual(f.records[0].cik, '0000050863');
  assert.deepStrictEqual(f.similar.map((s) => s.name), ['INTELLICHECK, INC.']);
});

test('several filers under one name stay several, none is picked', () => {
  const f = lib.finding('identity', 'Acme', { state: 'ok', rows: [
    { name: 'ACME INC', cik: '1', link: 'https://www.sec.gov/a' }, { name: 'Acme Corp', cik: '2', link: 'https://www.sec.gov/b' }] });
  assert.strictEqual(f.records.length, 2);
  assert.match(f.summary, /none is picked/);
});

test('nothing under the name is not a warning sign; a search that did not run is not checked', () => {
  const none = lib.finding('layoffs', 'Tiny Bakery LLC', { state: 'ok', rows: [] });
  assert.strictEqual(none.status, 'none_under_name');
  assert.match(none.summary, /not a warning sign/);
  const limit = lib.finding('raises', 'X Co', { state: 'limit' });
  assert.strictEqual(limit.status, 'not_checked');
  assert.doesNotMatch(limit.summary, /nothing under/i);
  assert.strictEqual(lib.finding('raises', 'X Co', { state: 'error', message: 'Down.' }).status, 'not_checked');
});

test('links must be https; dates are ISO or nothing', () => {
  const { same } = lib.splitRows('Acme', [
    { name: 'Acme', link: 'javascript:alert(1)' }, { name: 'Acme', link: 'http://x' }, { name: 'Acme', link: 'https://ok.example/r', date: '2026-01-02T00:00:00Z' }, { name: 'Acme', link: 'https://ok.example/s', date: 'soon' }]);
  assert.deepStrictEqual(same.map((r) => [r.link, r.date]), [['https://ok.example/r', '2026-01-02'], ['https://ok.example/s', null]]);
});

test('the action answer has no verdict, cites every record and states coverage', () => {
  const f = lib.finding('layoffs', 'Acme', { state: 'ok', rows: [{ name: 'ACME', date: '2026-03-01', state: 'CA', link: 'https://edd.ca.gov/warn' }] });
  const a = lib.actionAnswer(lib.buildCheck('Acme', [f], '2026-12-20T05:00:00.000Z'));
  assert.strictEqual(a.verdict, null);
  assert.match(a.text, /https:\/\/edd\.ca\.gov\/warn/);
  assert.match(a.text, /not a verdict/);
  assert.match(a.text, /Not covered: sanctions/);
  assert.doesNotMatch(a.text, /\b(safe|risky|score)\b/i);
});

test('cache keys are stable per name, fresh only for 12 hours and only for answered searches', () => {
  assert.strictEqual(lib.cacheKey('identity', 'Acme, Inc.'), lib.cacheKey('identity', 'ACME INC'));
  const now = Date.parse('2026-12-20T12:00:00Z');
  assert.strictEqual(lib.cacheFresh({ at: '2026-12-20T01:00:00Z', reply: { state: 'ok', rows: [] } }, now), true);
  assert.strictEqual(lib.cacheFresh({ at: '2026-12-19T23:00:00Z', reply: { state: 'ok', rows: [] } }, now), false);
  assert.strictEqual(lib.cacheFresh({ at: '2026-12-20T11:00:00Z', reply: { state: 'limit' } }, now), false);
});

test('work item keys are checked before they are used as storage keys', () => {
  assert.strictEqual(lib.issueKey('VEN-12'), 'last-check-VEN-12');
  assert.strictEqual(lib.issueKey('../x'), null);
  assert.strictEqual(lib.issueKey(null), null);
});

test('the two actions split the three searches; the full check runs all three', () => {
  assert.deepStrictEqual(lib.ACTION_SOURCES.check_company, ['identity']);
  assert.deepStrictEqual([...lib.ACTION_SOURCES.check_vendor_risk].sort(), ['layoffs', 'raises']);
  assert.strictEqual(lib.ACTION_SOURCES.full.length, 3);
});

test('manifest: one outside address (foxapis.com), no Jira or Confluence write scope, agent wired to both actions', () => {
  const m = fs.readFileSync(path.join(__dirname, '..', 'manifest.yml'), 'utf8');
  assert.match(m, /address: foxapis\.com/);
  assert.strictEqual((m.match(/address:/g) || []).length, 1);
  assert.doesNotMatch(m, /write:/);
  assert.match(m, /actions:\n\s+- read-work-item\n\s+- check-company\n\s+- check-vendor-risk/);
  assert.deepStrictEqual(m.match(/^\s+- (read|write):[a-z-]+/gm).map((x) => x.trim()), ['- read:jira-work']);
});

test('the agent prompt forbids verdicts and facts without links', () => {
  const p = fs.readFileSync(path.join(__dirname, '..', 'prompts', 'agent.txt'), 'utf8');
  assert.match(p, /never give a verdict/);
  assert.match(p, /Never state a fact that is not in an action result with its link/);
});

test('work item text: description flattened, capped, summary kept', () => {
  const adf = { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Please onboard ' }, { type: 'text', text: 'Ironclad, Inc.' }] }, { type: 'paragraph', content: [{ type: 'text', text: 'x'.repeat(3000) }] }] };
  const a = lib.workItemAnswer('CLSD-4', { summary: 'contract question with ironclad', description: adf });
  assert.strictEqual(a.summary, 'contract question with ironclad');
  assert.match(a.description, /^Please onboard Ironclad, Inc\./);
  assert.ok(a.description.length <= 1500);
  assert.strictEqual(lib.workItemAnswer('X-1', {}).description, '');
});

test('last check on a work item: per-source entries for the newest name only, in a fixed order', () => {
  const f = (source) => lib.finding(source, 'Ironclad', { state: 'ok', rows: [] });
  const c = lib.assembleCheck([
    { asked: 'Ironclad', checkedAt: '2026-12-20T03:52:10Z', finding: f('raises') },
    { asked: 'Ironclad', checkedAt: '2026-12-20T03:52:08Z', finding: f('identity') },
    { asked: 'Rivian Automotive', checkedAt: '2026-12-20T03:48:00Z', finding: f('layoffs') },
    null,
  ]);
  assert.strictEqual(c.asked, 'Ironclad');
  assert.deepStrictEqual(c.findings.map((x) => x.source), ['identity', 'raises']);
  assert.strictEqual(lib.assembleCheck([null, null]), null);
});

test('every name index.js imports from ./lib is exported, and every lib function it calls is imported', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'src', 'index.js'), 'utf8');
  const imported = src.match(/import \{([^}]+)\} from '\.\/lib'/)[1].split(',').map((x) => x.trim()).filter(Boolean);
  for (const name of imported) assert.ok(name in lib, `${name} is not exported by lib.js`);
  for (const name of Object.keys(lib)) {
    if (typeof lib[name] !== 'function') continue;
    if (new RegExp(`\\b${name}\\(`).test(src)) assert.ok(imported.includes(name), `index.js calls ${name} without importing it`);
  }
});

test('a similar name is listed once even when it has several notices', () => {
  const row = { name: 'LA-0512 Fund I, a series of Ironclad-Financial-Investments, LP', link: 'https://www.sec.gov/x' };
  const f = lib.finding('raises', 'Ironclad', { state: 'ok', rows: [row, { ...row, link: 'https://www.sec.gov/y' }] });
  assert.strictEqual(f.similar.length, 1);
});
