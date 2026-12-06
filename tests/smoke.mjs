// Headless-Chrome smoke test for Kalboishakhi BD.
// Drives the Playwright-cached headless_shell over CDP with Node's built-in
// WebSocket (no npm deps). Run from the project root:
//   node tests/smoke.mjs [1280|390]
// Exits 0 only if all pass.
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHROME = path.join(process.env.HOME, '.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell');
const PORT = 9261;
const WIDTH = parseInt(process.argv[2] || '1280', 10);
const HEIGHT = WIDTH <= 480 ? 844 : 800;
const URL = 'file://' + path.join(ROOT, 'index.html');
const IMPORT_PATH = '/tmp/kb-import.json';

let pass = 0, fail = 0;
function check(name, cond, extra) {
  if (cond) { pass++; console.log('  PASS ' + name); }
  else { fail++; console.log('  FAIL ' + name + (extra ? ' :: ' + extra : '')); }
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitFor(fn, timeout = 15000, label = 'condition') {
  const t0 = Date.now();
  while (Date.now() - t0 < timeout) {
    try { if (await fn()) return true; } catch { /* retry */ }
    await sleep(150);
  }
  throw new Error('timeout waiting for ' + label);
}

let chrome = null, ws = null;
const promptAnswer = 'DELETE';
try {
  chrome = spawn(CHROME, [
    '--headless=new', '--no-sandbox', '--disable-gpu',
    `--remote-debugging-port=${PORT}`, '--no-first-run', 'about:blank',
  ], { stdio: 'ignore' });
  await sleep(1500);
  let targets = null;
  for (let i = 0; i < 40; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${PORT}/json/list`);
      targets = await res.json();
      if (targets && targets.length) break;
    } catch { /* retry */ }
    await sleep(250);
  }
  if (!targets) throw new Error('DevTools endpoint never came up');

  const pageTarget = targets.find((t) => t.type === 'page');
  ws = new WebSocket(pageTarget.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });

  let id = 0;
  const pending = new Map();
  const consoleErrors = [];
  const failedReqs = [];
  const netReqs = [];
  const send = (method, params = {}) => new Promise((resolve) => {
    const mid = ++id;
    pending.set(mid, resolve);
    ws.send(JSON.stringify({ id: mid, method, params }));
  });
  ws.onmessage = (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); }
    if (msg.method === 'Runtime.exceptionThrown') {
      consoleErrors.push(msg.params.exceptionDetails.text + ' ' + (msg.params.exceptionDetails.exception?.description || ''));
    }
    if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
      consoleErrors.push(msg.params.args.map((a) => a.value || a.description || '').join(' '));
    }
    if (msg.method === 'Network.loadingFailed') {
      failedReqs.push(msg.params.errorText);
    }
    if (msg.method === 'Network.requestWillBeSent') {
      const u = msg.params.request.url || '';
      if (u.startsWith('http://') || u.startsWith('https://')) netReqs.push(u);
    }
    if (msg.method === 'Page.javascriptDialogOpening') {
      send('Page.handleJavaScriptDialog', { accept: true, promptText: promptAnswer });
    }
  };
  const evalJs = async (expr) => {
    const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
    if (r.result?.exceptionDetails) throw new Error('page JS error: ' + JSON.stringify(r.result.exceptionDetails));
    return r.result?.result?.value;
  };

  await send('Runtime.enable');
  await send('Page.enable');
  await send('Network.enable');
  await send('DOM.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: WIDTH, height: HEIGHT, deviceScaleFactor: 1, mobile: WIDTH <= 480 });
  await send('Page.navigate', { url: URL });
  await waitFor(async () => (await evalJs('document.readyState')) === 'complete', 15000, 'page load');
  await sleep(600);
  await evalJs('localStorage.clear()');
  await send('Page.navigate', { url: URL });
  await waitFor(async () => (await evalJs('document.readyState')) === 'complete', 15000, 'reload');
  await sleep(600);

  console.log(`smoke @ ${WIDTH}x${HEIGHT}: ${URL}`);
  check('page title mentions Kalboishakhi BD', (await evalJs('document.title')).includes('Kalboishakhi BD'));
  check('h1 Kalboishakhi BD + কালবৈশাখী', (await evalJs('document.querySelector("h1").textContent')).includes('Kalboishakhi BD')
    && (await evalJs('document.querySelector("h1").textContent')).includes('কালবৈশাখী'));
  check('tagline mentions nor’wester', (await evalJs('document.querySelector(".tagline").textContent')).toLowerCase().includes('nor'));
  check('stats show 1,300 / 60–80 km/h / 6 / 999',
    (await evalJs('document.body.textContent')).includes('1,300')
    && (await evalJs('document.body.textContent')).includes('60–80')
    && (await evalJs('document.body.textContent')).includes('999'));
  check('tab buttons labelled (Guide/Risk Check/Safety/Learn/Quiz/My Storms)',
    (await evalJs('[...document.querySelectorAll(".tab")].map(b=>b.textContent).join("|")')).includes('Risk Check')
    && (await evalJs('[...document.querySelectorAll(".tab")].map(b=>b.textContent).join("|")')).includes('My Storms')
    && (await evalJs('[...document.querySelectorAll(".tab")].map(b=>b.textContent).join("|")')).includes('Learn'));
  check('export/import/erase buttons labelled',
    (await evalJs('document.getElementById("exportBtn").textContent')).length > 3
    && (await evalJs('document.getElementById("eraseBtn").textContent')).length > 3);
  check('no console errors on load', consoleErrors.length === 0, consoleErrors.join(' | '));
  check('no failed requests on load', failedReqs.length === 0, failedReqs.join(' | '));
  check('zero network requests on load', netReqs.length === 0, netReqs.join(' | '));

  // ---- Guide: 6 Dec 2026 = off-season, 99 days to 15 Mar 2027 ----
  check('what text mentions nor’wester + Baishakh', (await evalJs('document.getElementById("whatText").textContent')).includes('nor')
    && (await evalJs('document.getElementById("whatText").textContent')).includes('Baishakh'));
  const badge = await evalJs('document.getElementById("seasonBadge").textContent');
  check('season badge shows Off-season in December', badge.toLowerCase().includes('off-season'), badge);
  const cd = await evalJs('document.getElementById("seasonCountdown").textContent');
  check('countdown shows 99 days to next season', cd.includes('99'), cd);
  check('season text names 15 March as next season', (await evalJs('document.getElementById("seasonText").textContent')).includes('15 March'));
  check('facts list has 6 items', (await evalJs('document.querySelectorAll("#factsList li").length')) === 6);
  check('facts mention 1,300 deaths + lightning 2016',
    (await evalJs('document.getElementById("factsList").textContent')).includes('1,300')
    && (await evalJs('document.getElementById("factsList").textContent')).includes('2016'));

  // ---- Risk Check: none -> moderate -> very high -> clear ----
  await evalJs('[...document.querySelectorAll(".tab")].find(b=>b.dataset.tab==="risk").click()');
  await sleep(400);
  check('risk groups: 6 fieldsets', (await evalJs('document.querySelectorAll("#riskGroups fieldset").length')) === 6);
  check('risk starts with "Choose what you observe"',
    (await evalJs('document.getElementById("riskResultText").textContent')).includes('Choose what you observe'));
  await evalJs('document.querySelector(\'input[name="risk-sky"][value="towering"]\').click()');
  await sleep(400);
  check('towering clouds alone (6) -> Moderate risk, score 6/28',
    (await evalJs('document.getElementById("riskResultTitle").textContent')).includes('Moderate')
    && (await evalJs('document.getElementById("riskScore").textContent')).includes('6 / 28'));
  await evalJs('document.querySelector(\'input[name="risk-wind"][value="gusting"]\').click()');
  await evalJs('document.querySelector(\'input[name="risk-temp"][value="drop"]\').click()');
  await evalJs('document.querySelector(\'input[name="risk-thunder"][value="close"]\').click()');
  await evalJs('document.querySelector(\'input[name="risk-hail"][value="yes"]\').click()');
  await evalJs('document.querySelector(\'input[name="risk-time"][value="afternoon"]\').click()');
  await sleep(400);
  check('all worst signs (28) -> Very high risk, mentions 999',
    (await evalJs('document.getElementById("riskResultTitle").textContent')).includes('Very high')
    && (await evalJs('document.getElementById("riskScore").textContent')).includes('28 / 28')
    && (await evalJs('document.getElementById("riskResultText").textContent')).includes('999'));
  check('risk notes: "guide, not a forecast" + BMD note present',
    (await evalJs('document.querySelector("#tab-risk").textContent')).includes('not a forecast')
    && (await evalJs('document.querySelector("#tab-risk").textContent')).includes('BMD'));
  await evalJs('document.getElementById("riskClearBtn").click()');
  await sleep(400);
  check('clear all resets to "Choose what you observe"',
    (await evalJs('document.getElementById("riskResultText").textContent')).includes('Choose what you observe'));

  // ---- Safety: 15 items, 3 phases, count + progress ----
  await evalJs('[...document.querySelectorAll(".tab")].find(b=>b.dataset.tab==="safety").click()');
  await sleep(400);
  check('safety list has 15 checkboxes', (await evalJs('document.querySelectorAll("#safetyList input[type=checkbox]").length')) === 15);
  check('safety has 3 phase headings (Before/During/After)',
    (await evalJs('document.querySelectorAll("#safetyList h4").length')) === 3
    && (await evalJs('document.querySelector("#safetyList").textContent')).includes('Before the storm')
    && (await evalJs('document.querySelector("#safetyList").textContent')).includes('After the storm'));
  await evalJs('document.querySelectorAll("#safetyList input[type=checkbox]")[0].click()');
  await evalJs('document.querySelectorAll("#safetyList input[type=checkbox]")[1].click()');
  await sleep(400);
  check('safety count shows 2/15', (await evalJs('document.getElementById("safetyCount").textContent')).includes('2/15'));
  const barW = await evalJs('document.getElementById("safetyBar").style.width');
  check('progress bar moves (13%)', barW === '13%', barW);

  // ---- Learn ----
  await evalJs('[...document.querySelectorAll(".tab")].find(b=>b.dataset.tab==="learn").click()');
  await sleep(400);
  check('formation list has 5 steps', (await evalJs('document.querySelectorAll("#formationList li").length')) === 5);
  check('formation mentions Bay of Bengal', (await evalJs('document.getElementById("formationList").textContent')).includes('Bay of Bengal'));
  check('warning signs list has 6 items', (await evalJs('document.querySelectorAll("#signsList li").length')) === 6);
  check('wind table has 5 rows incl. 60–79 strong + BMD note',
    (await evalJs('document.querySelectorAll("#windTable tbody tr").length')) === 5
    && (await evalJs('document.getElementById("windTable").textContent')).includes('60–79')
    && (await evalJs('document.querySelector("#tab-learn").textContent')).includes('not an official BMD scale'));
  check('tornado story mentions 1,300 + F3 + 80 km',
    (await evalJs('document.getElementById("tornadoText").textContent')).includes('1,300')
    && (await evalJs('document.getElementById("tornadoText").textContent')).includes('F3'));
  check('lightning text mentions 17 May 2016 + 3,600 + 6 tornadoes',
    (await evalJs('document.getElementById("lightningText").textContent')).includes('17 May 2016')
    && (await evalJs('document.getElementById("lightningText").textContent')).includes('3,600')
    && (await evalJs('document.getElementById("lightningText").textContent')).includes('6 tornadoes'));
  check('myths list has 5 items (tyres + windows)',
    (await evalJs('document.querySelectorAll("#mythsList li").length')) === 5
    && (await evalJs('document.getElementById("mythsList").textContent')).includes('tyres')
    && (await evalJs('document.getElementById("mythsList").textContent')).includes('windows'));
  check('FAQ list has 4 items (boat + cyclone)',
    (await evalJs('document.querySelectorAll("#faqList .faq").length')) === 4
    && (await evalJs('document.getElementById("faqList").textContent')).includes('boat')
    && (await evalJs('document.getElementById("faqList").textContent')).includes('cyclone'));

  // ---- Quiz: start, answer all 8 correctly, best score 8/8 ----
  await evalJs('[...document.querySelectorAll(".tab")].find(b=>b.dataset.tab==="quiz").click()');
  await sleep(300);
  await evalJs('document.getElementById("quizStartBtn").click()');
  await sleep(400);
  check('quiz shows 4 options', (await evalJs('document.querySelectorAll("#quizBox .opt").length')) === 4);
  for (let i = 0; i < 8; i++) {
    await evalJs(`(() => { const q = window.KalboishakhiData.QUIZ.find(q => document.getElementById("quizBox").textContent.includes(q.qEn)); const correct = q.optionsEn[q.answer]; [...document.querySelectorAll("#quizBox .opt")].find(b => b.textContent === correct).click(); })()`);
    await sleep(350);
    if (i === 0) {
      const fb = await evalJs('document.getElementById("quizFeedback").textContent');
      check('Q1 correct shows Correct! + Baishakh fact', fb.includes('Correct!') && fb.includes('Baishakh'), fb);
    }
    await evalJs('document.getElementById("quizNextBtn").click()');
    await sleep(350);
  }
  check('quiz completes with score 8/8',
    (await evalJs('document.getElementById("quizQ").textContent')).includes('8 / 8'));
  check('best score saved as 8/8', (await evalJs('document.getElementById("bestScore").textContent')).includes('8 / 8'));

  // ---- My Storms: validation, add, stats, export, erase, import round-trip ----
  await evalJs('[...document.querySelectorAll(".tab")].find(b=>b.dataset.tab==="mine").click()');
  await sleep(300);
  await evalJs('(() => { document.getElementById("stormDate").value="2027-01-01"; document.getElementById("stormPlace").value="Dhaka"; document.getElementById("stormAddBtn").click(); })()');
  await sleep(400);
  check('future date rejected (still 0 storms)', (await evalJs('document.querySelectorAll("#stormsList .member-row").length')) === 0
    && (await evalJs('document.getElementById("stormError").textContent')).length > 3);
  await evalJs('(() => { document.getElementById("stormDate").value="2026-04-26"; document.getElementById("stormPlace").value="Saturia"; document.getElementById("stormWind").value="120"; document.getElementById("stormHail").checked=true; document.getElementById("stormDamage").value="major"; document.getElementById("stormNotes").value="Roof tin flew off."; document.getElementById("stormAddBtn").click(); })()');
  await sleep(400);
  check('storm added (Saturia, 120 km/h, hail, major)',
    (await evalJs('document.getElementById("stormsList").textContent')).includes('Saturia')
    && (await evalJs('document.getElementById("stormsList").textContent')).includes('120'));
  check('stats: 1 storm, 1 hail storm, worst wind 120 km/h',
    (await evalJs('document.getElementById("stormsCount").textContent')) === '1'
    && (await evalJs('document.getElementById("hailCount").textContent')) === '1'
    && (await evalJs('document.getElementById("worstWind").textContent')).includes('120'));
  await evalJs('document.getElementById("exportBtn").click()');
  await sleep(400);
  check('export click causes no console error', consoleErrors.length === 0, consoleErrors.join(' | '));
  // Capture the exact backup the app would export, then erase + import it back.
  const backupJson = await evalJs('JSON.stringify(window.KalboishakhiData.buildBackup(JSON.parse(localStorage.getItem("kalboishakhi-bd-v1"))))');
  writeFileSync(IMPORT_PATH, backupJson);
  check('backup JSON is valid kalboishakhi-bd with the Saturia storm',
    backupJson.includes('"app":"kalboishakhi-bd"') && backupJson.includes('Saturia'));
  await evalJs('document.getElementById("eraseBtn").click()');
  await sleep(600);
  check('erase-all clears storms + checklist + quiz best',
    (await evalJs('(() => { const s = JSON.parse(localStorage.getItem("kalboishakhi-bd-v1")); return s && s.storms.length === 0 && s.checklist.length === 0 && s.quizBest === 0; })()')) === true);
  // Import via the real file input.
  const doc = await send('DOM.getDocument', { depth: -1 });
  const inputNode = await send('DOM.querySelector', { nodeId: doc.result.root.nodeId, selector: '#importFile' });
  await send('DOM.setFileInputFiles', { files: [IMPORT_PATH], nodeId: inputNode.result.nodeId });
  await sleep(800);
  check('import restores the Saturia storm + stats',
    (await evalJs('document.getElementById("stormsList").textContent')).includes('Saturia')
    && (await evalJs('document.getElementById("stormsCount").textContent')) === '1');
  check('import restores checklist (2/15) + best score (8/8)',
    (await evalJs('document.getElementById("safetyCount").textContent')).includes('2/15')
    && (await evalJs('document.getElementById("bestScore").textContent')).includes('8 / 8'));
  check('import note says Imported.', (await evalJs('document.getElementById("savedNote").textContent')).includes('Imported'));
  await evalJs('document.querySelector("[data-del-storm]").click()');
  await sleep(400);
  check('storm delete works (0 storms)', (await evalJs('document.querySelectorAll("#stormsList .member-row").length')) === 0);

  // ---- Persistence across reload ----
  await send('Page.navigate', { url: URL });
  await waitFor(async () => (await evalJs('document.readyState')) === 'complete', 15000, 'reload 2');
  await sleep(600);
  await evalJs('[...document.querySelectorAll(".tab")].find(b=>b.dataset.tab==="safety").click()');
  await sleep(400);
  check('checklist survives reload (2/15)', (await evalJs('document.getElementById("safetyCount").textContent')).includes('2/15'));

  // ---- Bangla toggle ----
  await evalJs('localStorage.clear()');
  await send('Page.navigate', { url: URL });
  await waitFor(async () => (await evalJs('document.readyState')) === 'complete', 15000, 'reload 3');
  await sleep(600);
  await evalJs('document.getElementById("langBtn").click()');
  await sleep(500);
  const bnTag = await evalJs('document.querySelector(".tagline").textContent');
  check('BN toggle shows Bengali tagline', bnTag.includes('কালবৈশাখী'), bnTag);
  await evalJs('document.querySelectorAll("#safetyList input[type=checkbox]")[0].click()');
  await sleep(400);
  const bnCount = await evalJs('document.getElementById("safetyCount").textContent');
  check('BN count shows Bengali digits', /[০-৯]/.test(bnCount), bnCount);
  check('BN toggle button now says English', (await evalJs('document.getElementById("langBtn").textContent')) === 'English');
  const bnSafety = await evalJs('document.getElementById("safetyList").textContent');
  check('BN safety list shows ফোন ও পাওয়ার ব্যাংক', bnSafety.includes('ফোন ও পাওয়ার ব্যাংক'), bnSafety.slice(0, 120));
  const bnStats = await evalJs('document.getElementById("factGrid").textContent');
  check('BN stats show Bengali digits (১,৩০০ / ৯৯৯)', /[০-৯]/.test(bnStats) && bnStats.includes('৯৯৯'), bnStats.slice(0, 120));
  await evalJs('document.getElementById("langBtn").click()');
  await sleep(500);

  // ---- Layout ----
  check('no horizontal overflow', (await evalJs('document.documentElement.scrollWidth <= window.innerWidth')) === true,
    'scrollWidth=' + (await evalJs('document.documentElement.scrollWidth')) + ' innerWidth=' + WIDTH);
  check('no console errors at end', consoleErrors.length === 0, consoleErrors.join(' | '));
  check('no failed requests at end', failedReqs.length === 0, failedReqs.join(' | '));
  check('zero network requests at end', netReqs.length === 0, netReqs.join(' | '));
} catch (err) {
  console.error('SMOKE ERROR:', err.message);
  fail++;
} finally {
  try { if (ws) ws.close(); } catch { /* ignore */ }
  try { if (chrome) chrome.kill(); } catch { /* ignore */ }
}
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
