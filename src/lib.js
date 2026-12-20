// Counterparty Check for Jira Service Management and Confluence: the record logic. Pure functions, no Forge imports, so every rule is unit-tested.
// Rules the code enforces (the agent only ever sees what these functions return):
//   - a name is not an identifier: a record counts for the company only when its filer or employer name matches the name asked for;
//     records under other names are listed apart as "similar names" and count for nothing
//   - "nothing under this name" is never a warning sign, and a search that did not run is "not checked", never "nothing found"
//   - every record carries the link to where it came from; there is no score and no verdict
'use strict';

const ENDPOINT = 'https://foxapis.com/mcp/data';
const CACHE_HOURS = 12;
const MAX_NAME = 120;

const SUFFIX = /\b(?:incorporated|inc|corporation|corp|company|co|llc|l l c|ltd|limited|lp|l p|llp|plc|pbc|holdings?)\b/g;

/** A name reduced for comparison. A trailing site code in brackets, as state notices write it ("Intel Corporation (SC-12)"), and the SEC's trailing
 *  state of incorporation ("Rivian Automotive, Inc. / DE", "APPLE INC /CA/") are not part of the name. */
function normalName(value) {
  return String(value || '').toLowerCase().replace(/\([^)]*\)\s*$/, ' ').replace(/\s*\/\s*[a-z]{2}\s*\/?\s*$/, ' ').replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, ' ')
    .replace(SUFFIX, ' ').replace(/\s+/g, ' ').trim();
}

const SOURCES = Object.freeze({
  identity: { tool: 'free_cik_lookup', label: 'SEC company ID (CIK)', what: 'companies that file with the US Securities and Exchange Commission' },
  raises: { tool: 'free_form_d_search', label: 'Private fundraising notices (SEC Form D)', what: 'Form D notices of a private sale of securities' },
  layoffs: { tool: 'free_warn_search', label: 'State layoff notices (WARN)', what: 'state WARN layoff notices' },
});

/** The two actions: which record searches each one runs. Each search uses one of the shared free searches. */
const ACTION_SOURCES = Object.freeze({
  check_company: ['identity'],
  check_vendor_risk: ['layoffs', 'raises'],
  full: ['identity', 'layoffs', 'raises'],
});

/** The company name an action or a form was given, or null with the reason. */
function cleanName(value) {
  const name = String(value == null ? '' : value).replace(/[\u0000-\u001f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, MAX_NAME);
  if (normalName(name).length < 2) return { ok: false, reason: 'Give the business name, at least two letters.' };
  return { ok: true, name };
}

function toolCallBody(key, name) {
  return { jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: SOURCES[key].tool, arguments: { company: name } } };
}

/** One tool reply (JSON or one server-sent event). Returns { state: 'ok', rows } | { state: 'limit' } | { state: 'error', message }. */
function readReply(text) {
  let body;
  try {
    const framed = String(text || '').match(/^data: (.*)$/m);
    body = JSON.parse(framed ? framed[1] : text);
  } catch (e) { return { state: 'error', message: 'The answer could not be read.' }; }
  if (!body || body.error) return { state: 'error', message: 'The record search did not answer.' };
  const result = body.result || {};
  let data = result.structuredContent;
  if (!data) {
    try { data = JSON.parse((result.content && result.content[0] && result.content[0].text) || ''); } catch (e) { data = null; }
  }
  if (data && data.limit_reached) return { state: 'limit' };
  if (result.isError || !data) return { state: 'error', message: 'The record search did not run just now.' };
  return { state: 'ok', rows: Array.isArray(data.results) ? data.results : [] };
}

const safeLink = (value) => (/^https:\/\/[^\s"'<>]+$/.test(String(value || '')) ? String(value) : null);
const isoDate = (value) => (/^\d{4}-\d{2}-\d{2}/.test(String(value || '')) ? String(value).slice(0, 10) : null);

/** Rows split into those under the same name and those under similar names. A row without a record link is dropped. */
function splitRows(name, rows) {
  const want = normalName(name);
  const same = [], similar = [];
  for (const row of rows || []) {
    const item = { name: String((row && row.name) || '').slice(0, 160), date: isoDate(row && row.date), state: (row && row.state) ? String(row.state).slice(0, 20) : null, link: safeLink(row && row.link) };
    if (row && row.cik != null) item.cik = String(row.cik).replace(/\D/g, '').slice(0, 10) || null;
    if (!item.name || !item.link) continue;
    (want && normalName(item.name) === want ? same : similar).push(item);
  }
  return { same, similar };
}

/** The finding for one source, in plain words with no judgement. */
function finding(key, name, reply) {
  const source = SOURCES[key];
  const base = { source: key, label: source.label, records: [], similar: [] };
  if (reply.state === 'limit') return { ...base, status: 'not_checked', summary: 'Not checked: the free record searches for today are used up. Nothing can be said about this source until tomorrow.' };
  if (reply.state !== 'ok') return { ...base, status: 'not_checked', summary: `Not checked: ${reply.message} Nothing can be said about this source.` };
  const split = splitRows(name, reply.rows);
  const same = split.same;
  const seen = new Set();
  const similar = split.similar.filter((r) => { const k = r.name.toLowerCase(); if (seen.has(k)) return false; seen.add(k); return true; });
  if (!same.length) {
    return { ...base, status: 'none_under_name', similar: similar.slice(0, 5),
      summary: `Nothing under this exact name in ${source.what} that we hold. That is not a warning sign: many sound businesses have no such record.` + (similar.length ? ' Records under similar names are listed apart and are not counted.' : '') };
  }
  const cikNote = key === 'identity' && same.length > 1 ? ' Several filers share this name: they may be different companies, so none is picked.' : '';
  return { ...base, status: 'found', records: same.slice(0, 10), similar: similar.slice(0, 5),
    summary: `${same.length === 1 ? '1 record' : `${same.length} records`} under this exact name. A matching name does not prove it is the same business: open the record to check.${cikNote}` };
}

const NOTE = 'Public records filed under the name asked for, each with its link. This is not a verdict on whether to deal with the business, and a missing record proves nothing.';
const COVERAGE = 'Covered: SEC company IDs, SEC Form D private fundraising notices, and the state WARN layoff notices we hold (some US states only). Not covered: sanctions lists, courts, credit, licences, reviews, people, bank details, businesses outside the US.';

/** The whole answer for one action. findings come from finding(). */
function buildCheck(name, findings, checkedAt) {
  return { asked: name, checkedAt, verdict: null, findings, note: NOTE, coverage: COVERAGE };
}

/** The answer an action returns to Rovo: the structured check plus one plain text block the agent can quote with its links. */
function actionAnswer(check) {
  const lines = [`Records under "${check.asked}", checked ${check.checkedAt.slice(0, 16).replace('T', ' ')} UTC.`];
  for (const f of check.findings) {
    lines.push('', `${f.label}: ${f.summary}`);
    for (const r of f.records) lines.push(`- ${r.name}${r.cik ? ` (CIK ${r.cik})` : ''}${r.date ? `, ${r.date}` : ''}${r.state ? `, ${r.state}` : ''}: ${r.link}`);
    if (f.similar.length) lines.push(`  Similar names, not counted: ${f.similar.map((s) => s.name).join('; ')}`);
  }
  lines.push('', check.note, check.coverage);
  return { ...check, text: lines.join('\n') };
}

/** Cache key for one source and one name: the same search within CACHE_HOURS is answered from storage and uses no free search. */
function cacheKey(key, name) {
  const n = normalName(name).replace(/[^a-z0-9]+/g, '-').slice(0, 80);
  return `rec-${key}-${n}`;
}
function cacheFresh(entry, now) {
  return !!(entry && entry.at && entry.reply && entry.reply.state === 'ok' && now - Date.parse(entry.at) < CACHE_HOURS * 3600 * 1000);
}

/** Key for the last check saved on a Jira work item. */
function issueKey(key) {
  return /^[A-Z][A-Z0-9_]{0,19}-\d{1,9}$/.test(String(key || '')) ? `last-check-${key}` : null;
}

/** The last check on a work item, put together from its per-source entries (one storage key per source, so actions that Rovo
 *  runs at the same time cannot overwrite each other). Only entries for the most recent name, made within an hour of it, are used. */
function assembleCheck(entries) {
  const list = (entries || []).filter((e) => e && e.asked && e.checkedAt && e.finding);
  if (!list.length) return null;
  list.sort((a, b) => Date.parse(b.checkedAt) - Date.parse(a.checkedAt));
  const top = list[0];
  const same = list.filter((e) => e.asked.toLowerCase() === top.asked.toLowerCase() && Date.parse(top.checkedAt) - Date.parse(e.checkedAt) < 3600 * 1000);
  const order = ['identity', 'layoffs', 'raises'];
  const findings = same.map((e) => e.finding).sort((a, b) => order.indexOf(a.source) - order.indexOf(b.source));
  return buildCheck(top.asked, findings, top.checkedAt);
}

/** Counts shown on a panel or macro header, e.g. "2 sources with records, 1 with nothing under this name". */
function tally(check) {
  const c = { found: 0, none_under_name: 0, not_checked: 0 };
  for (const f of (check && check.findings) || []) c[f.status] = (c[f.status] || 0) + 1;
  const parts = [];
  if (c.found) parts.push(`${c.found} with records`);
  if (c.none_under_name) parts.push(`${c.none_under_name} with nothing under this name`);
  if (c.not_checked) parts.push(`${c.not_checked} not checked`);
  return parts.join(', ');
}

/** Plain text of an Atlassian document (a work item description), capped. */
function adfText(node, cap = 1500) {
  const out = [];
  const walk = (n) => {
    if (!n || out.join('').length > cap) return;
    if (typeof n === 'string') { out.push(n); return; }
    if (n.type === 'text' && n.text) out.push(n.text);
    if (Array.isArray(n.content)) { n.content.forEach(walk); if (/paragraph|heading|listItem/.test(n.type || '')) out.push('\n'); }
  };
  walk(node);
  return out.join('').replace(/\n{3,}/g, '\n\n').trim().slice(0, cap);
}

/** What the read-work-item action returns: the text a person filed, nothing else. */
function workItemAnswer(key, fields) {
  const f = fields || {};
  return { workItem: key, summary: String(f.summary || '').slice(0, 300), description: adfText(f.description),
    note: 'Text of the work item as filed. Find the business name in it and check that exact name; if no business is named, ask the user.' };
}

function friendlyError() {
  return 'The check could not run just now. Nothing was saved. Try again in a minute.';
}

module.exports = {
  ENDPOINT, CACHE_HOURS, SOURCES, ACTION_SOURCES, NOTE, COVERAGE,
  normalName, cleanName, toolCallBody, readReply, splitRows, finding, buildCheck, actionAnswer, cacheKey, cacheFresh, issueKey, assembleCheck, tally, adfText, workItemAnswer, friendlyError,
};
