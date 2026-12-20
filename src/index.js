// Counterparty Check: the Forge functions. Two Rovo actions (check_company, check_vendor_risk) that any agent can call as tools, and the
// resolver behind the Jira / JSM work item panel and the Confluence macro. The only outside address is foxapis.com (its free, no-key record
// searches). Nothing is written to Jira or Confluence: the app keeps the last check of a work item and a 12-hour cache in Forge storage.
import Resolver from '@forge/resolver';
import api, { fetch, route } from '@forge/api';
import { kvs } from '@forge/kvs';
import { ENDPOINT, ACTION_SOURCES, cleanName, toolCallBody, readReply, finding, buildCheck, actionAnswer, cacheKey, cacheFresh, issueKey, assembleCheck, workItemAnswer, friendlyError } from './lib';

/** One record search, answered from the 12-hour cache when it can be (that saves a free search). */
async function search(key, name) {
  const ck = cacheKey(key, name);
  const now = Date.now();
  try { const hit = await kvs.get(ck); if (cacheFresh(hit, now)) return hit.reply; } catch (e) { /* a cache miss is fine */ }
  let reply;
  try {
    const res = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json, text/event-stream', 'User-Agent': 'counterparty-check-forge/0.1' },
      body: JSON.stringify(toolCallBody(key, name)),
    });
    reply = res.ok ? readReply(await res.text()) : { state: 'error', message: 'The record search did not answer.' };
  } catch (e) {
    reply = { state: 'error', message: 'The record search could not be reached.' };
  }
  if (reply.state === 'ok') { try { await kvs.set(ck, { at: new Date(now).toISOString(), reply }); } catch (e) { /* not cached */ } }
  return reply;
}

async function runCheck(rawName, which) {
  const n = cleanName(rawName);
  if (!n.ok) return { ok: false, message: n.reason };
  const findings = [];
  for (const key of ACTION_SOURCES[which]) findings.push(finding(key, n.name, await search(key, n.name)));
  return { ok: true, check: buildCheck(n.name, findings, new Date().toISOString()) };
}

/** The work item the action was asked from, if any (Rovo passes it in the context). */
function workItemOf(payload, context) {
  const c = (payload && payload.context) || context || {};
  return (c.jira && c.jira.issueKey) || null;
}

const SOURCE_KEYS = ['identity', 'layoffs', 'raises'];

/** One storage key per source: Rovo may run check-company and check-vendor-risk at the same time. */
async function saveOnWorkItem(key, check) {
  const k = issueKey(key);
  if (!k) return;
  for (const f of check.findings) {
    try { await kvs.set(`${k}-${f.source}`, { asked: check.asked, checkedAt: check.checkedAt, finding: f }); }
    catch (e) { console.error(`counterparty-check save failed: ${String((e && e.name) || 'Error')}`); }
  }
}

async function lastCheck(key) {
  const k = issueKey(key);
  if (!k) return null;
  const entries = await Promise.all(SOURCE_KEYS.map((s) => kvs.get(`${k}-${s}`).catch(() => null)));
  return assembleCheck(entries);
}

function action(which) {
  return async (payload, context) => {
    try {
      const r = await runCheck(payload && payload.company, which);
      if (!r.ok) return { error: r.message };
      await saveOnWorkItem(workItemOf(payload, context), r.check);
      return actionAnswer(r.check);
    } catch (e) {
      console.error(`counterparty-check ${which} failed: ${String((e && e.name) || 'Error')}`);
      return { error: friendlyError() };
    }
  };
}

export const checkCompany = action('check_company');

/** read-work-item: the summary and description of the work item Rovo was opened on, read as the asking user (their own Jira permissions apply). */
export const readWorkItem = async (payload, context) => {
  const key = workItemOf(payload, context);
  if (!issueKey(key)) return { error: 'This chat is not opened on a work item. Ask the user for the business name.' };
  try {
    const res = await api.asUser().requestJira(route`/rest/api/3/issue/${key}?fields=summary,description`, { headers: { Accept: 'application/json' } });
    if (!res.ok) return { error: 'The work item could not be read with your access. Ask the user for the business name.' };
    return workItemAnswer(key, (await res.json()).fields);
  } catch (e) {
    console.error(`counterparty-check read-work-item failed: ${String((e && e.name) || 'Error')}`);
    return { error: 'The work item could not be read just now. Ask the user for the business name.' };
  }
};
export const checkVendorRisk = action('check_vendor_risk');

const resolver = new Resolver();
const safe = (fn) => async (req) => { try { return await fn(req); } catch (e) { console.error(`counterparty-check resolver failed: ${String((e && e.name) || 'Error')}`); return { ok: false, message: friendlyError() }; } };
const issueFrom = (req) => { const x = req && req.context && req.context.extension; return (x && x.issue && x.issue.key) || null; };

resolver.define('getLastCheck', safe(async (req) => {
  return { ok: true, check: await lastCheck(issueFrom(req)) };
}));

resolver.define('runCheck', safe(async (req) => {
  const r = await runCheck(req.payload && req.payload.company, 'full');
  if (!r.ok) return r;
  const key = issueFrom(req);
  if (key) await saveOnWorkItem(key, r.check);
  return { ok: true, check: r.check };
}));

export const handler = resolver.getDefinitions();
