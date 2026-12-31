#!/usr/bin/env node
/* Smugglers Run: online game server.
   Runs the rules (../engine.js) for one table of 2-6 human captains and serves the online page.
   Browsers send moves with POST /api/act and wait for changes with GET /api/wait (long polling,
   which works through Cloudflare quick tunnels). Uses only Node.js built-ins.

   Start:  node server/server.js            (or double-click start-online.command / start-online.bat)
   Options: PORT=8787  NO_TUNNEL=1 (skip starting cloudflared) */
'use strict';
const http = require('http'), https = require('https'), dns = require('dns'), fs = require('fs'), path = require('path'), crypto = require('crypto'), { spawn } = require('child_process');
const E = require('../engine.js');

const PORT = Number(process.env.PORT) || 8787;
const ROOT = path.join(__dirname, '..');
const PAGE = path.join(ROOT, 'online', 'index.html');
const SAVE_FILE = path.join(__dirname, 'saved-game.json');
const MAX_PLAYERS = 6, WAIT_MS = 25000;

/* ---------------- table state ---------------- */
const id = n => crypto.randomBytes(n).toString('hex');
const defaults = () => ({ actionLimit: 2, winMode: 'rounds', rounds: 16, target: 80, boardSize: 4, threats: true, market: 'standard', order: 'listed', factions: false, slowPenalty: false, patrolReward: 5, contractMode: 'classic' });
let T = { server: id(4), hostKey: id(6), version: 1, players: [], hostToken: null, settings: defaults(), game: null, notice: '' };
try { const saved = JSON.parse(fs.readFileSync(SAVE_FILE, 'utf8')); if (saved && saved.server) { T = saved; T.version++; if (T.game) E.migrate(T.game); } } catch (e) { /* fresh table */ }
const seen = {};                       // token -> last time this browser was heard from
/* Captain records for this table, kept on the server so every captain sees the same list
   (guests' browsers lose their own storage whenever the tunnel address changes). */
const REC_FILE = path.join(__dirname, 'records.json'), REC_MAX = 50;
let RECORDS = [];
try { const r = JSON.parse(fs.readFileSync(REC_FILE, 'utf8')); if (Array.isArray(r)) RECORDS = r; } catch (e) { /* no records yet */ }
function recordGame() {
  const g = T.game; if (!g || !g.over || T.recordedGame === g.id) return;
  T.recordedGame = g.id; const when = Date.now();
  g.players.forEach((p, i) => {
    if (p.bot || RECORDS.some(r => r.id === g.id + ':' + i)) return;
    RECORDS.push({ id: g.id + ':' + i, name: p.name, profit: p.profit, done: p.completed, round: g.round, mode: g.winMode, limit: g.actionLimit,
      rank: 1 + g.players.filter(t => t.profit > p.profit).length, captains: g.players.length, when });
  });
  saveRecords();
}
function saveRecords() {
  RECORDS = RECORDS.sort((x, y) => y.profit - x.profit || (y.when || 0) - (x.when || 0)).slice(0, REC_MAX);
  try { fs.writeFileSync(REC_FILE, JSON.stringify(RECORDS)); } catch (e) { console.error('Could not save records:', e.message); }
}
/* The host's browser sends the records it saved before records moved to the server (once). Only well-formed rows are kept. */
function importRecords(rows) {
  if (!Array.isArray(rows)) return 0;
  const ok = n => Number.isInteger(n) && n >= 0 && n <= 9999;
  let added = 0;
  rows.slice(0, 200).forEach(r => {
    if (!r || typeof r.id !== 'string' || r.id.length > 80 || typeof r.name !== 'string' || !r.name.trim()) return;
    if (![r.profit, r.rank, r.round].every(ok) || !['rounds', 'profit'].includes(r.mode) || ![0, 2].includes(r.limit)) return;
    if (RECORDS.some(x => x.id === r.id)) return;
    RECORDS.push({ id: r.id, name: r.name.trim().slice(0, 24), profit: r.profit, done: ok(r.done) ? r.done : 0, round: r.round, mode: r.mode, limit: r.limit, rank: r.rank, imported: true });
    added++;
  });
  if (added) saveRecords();
  return added;
}
recordGame();
let saveTimer = null;
function changed(note) {
  T.version++; if (note !== undefined) T.notice = note; recordGame();
  clearTimeout(saveTimer); saveTimer = setTimeout(() => { try { fs.writeFileSync(SAVE_FILE, JSON.stringify(T)); } catch (e) { console.error('Could not save:', e.message); } }, 300);
  wake();
}
const player = tok => T.players.find(p => p.token === tok);
const online = p => Date.now() - (seen[p.token] || 0) < 40000;

/* What one browser is allowed to see: its own hand, everyone's public piles, nobody's draw order. */
function viewFor(seat) {
  const g = T.game; if (!g) return null;
  const v = JSON.parse(JSON.stringify(g));
  delete v.seed; delete v.bossOrder; v.cdeck = v.cdeck.map(() => 0); if (v.tdeck) for (const t in v.tdeck) v.tdeck[t] = v.tdeck[t].map(() => 0);
  v.undo = (v.undo || []).map(e => ({ what: e.what }));   // take-back snapshots hold every hidden card: names only
  if (!v.over) v.players.forEach((p, i) => {
    if (i === seat) { p.deck.sort(); return; }
    p.hand = p.hand.map(() => '?'); p.deck = p.deck.map(() => '?');
    delete p.intel;   // patrol intel on the next boss is private
  });
  return v;
}
function packet(tok) {
  const me = player(tok);
  return {
    version: T.version, server: T.server, notice: T.notice,
    you: me ? { name: me.name, seat: T.players.indexOf(me), host: T.hostToken === me.token } : null,
    players: T.players.map((p, i) => ({ name: p.name, seat: i, ship: p.ship, faction: p.faction || null, host: T.hostToken === p.token, online: online(p) })),
    settings: T.settings, records: me ? RECORDS : [], started: !!T.game, game: me && T.game ? viewFor(T.players.indexOf(me)) : null
  };
}

/* ---------------- long polling ---------------- */
let waiters = [];
function wake() { const w = waiters; waiters = []; w.forEach(x => { clearTimeout(x.timer); send(x.res, 200, packet(x.tok)); }); }

/* ---------------- moves ---------------- */
const TURN_MOVES = {
  play: (g, a) => E.play(g, int(a[0]), a[1] === undefined || a[1] === null ? undefined : int(a[1])),
  playResources: g => E.playResources(g), buy: (g, a) => E.buy(g, String(a[0])), complete: (g, a) => E.complete(g, int(a[0])),
  patrol: g => E.patrol(g), cashIn: g => E.cashIn(g), scrap: (g, a) => E.scrap(g, int(a[0])),
  attack: g => E.attack(g), mercs: g => E.mercs(g), end: g => E.end(g),
  requestUndo: g => E.requestUndo(g), cancelUndo: g => E.cancelUndo(g),
  chooseFaction: (g, a) => E.chooseFaction(g, String(a[0] || ''))
};
const int = v => (Number.isInteger(Number(v)) ? Number(v) : NaN);
function startTurnIfNeeded() { const g = T.game; if (g && !g.over && g.phase === 'handoff') E.begin(g); }

function act(tok, fn, args) {
  const me = player(tok), g = T.game;
  if (!me || !g) return { ok: false, error: 'No game is running.' };
  const seat = T.players.indexOf(me);
  if (fn === 'confirmBoss') { const ok = E.confirmBoss(g, int(args[0]), seat); if (ok) changed(); return { ok }; }
  if (fn === 'voteUndo') {   // every other captain answers a take-back request, whoever's turn it is
    const ok = E.voteUndo(g, seat, !!(Array.isArray(args) && args[0]));
    if (ok) changed();
    return { ok };
  }
  if (!TURN_MOVES[fn]) return { ok: false, error: 'Unknown move.' };
  if (g.over) return { ok: false, error: 'The run is over.' };
  if (g.current !== seat) return { ok: false, error: 'It is not your turn.' };
  const ok = TURN_MOVES[fn](g, Array.isArray(args) ? args : []) !== false;
  if (ok) { const name = g.players[seat].name; startTurnIfNeeded(); changed(fn === 'end' ? name + ' ended their turn.' : undefined); }
  return { ok };
}

function lobby(tok, op, body) {
  const me = player(tok); if (!me) return { ok: false, error: 'Join first.' };
  const host = T.hostToken === me.token;
  if (op === 'records') {
    if (!host) return { ok: false, error: 'Only the host can add old records.' };
    const added = importRecords(body.records); if (added) changed();
    return { ok: true, added };
  }
  if (op === 'ship') {
    if (T.game && !T.game.over) return { ok: false, error: 'Ships are chosen in the lobby.' };
    const k = String(body.ship || '');
    if (!E.SHIP_IDS.includes(k)) return { ok: false, error: 'Unknown ship.' };
    if (T.players.some(p => p !== me && p.ship === k)) return { ok: false, error: 'Another captain already flies that ship.' };
    me.ship = k; changed(); return { ok: true };
  }
  if (op === 'leave') {
    if (T.game) return { ok: false, error: 'You cannot leave a run in progress. The host can skip your turns.' };
    T.players = T.players.filter(p => p !== me); if (host) T.hostToken = T.players[0] ? T.players[0].token : null;
    changed(me.name + ' left the table.'); return { ok: true };
  }
  if (!host) return { ok: false, error: 'Only the host can do that.' };
  if (op === 'settings') {
    const s = body.settings || {}, S = T.settings;
    if ([0, 2].includes(s.actionLimit)) S.actionLimit = s.actionLimit;
    if (['rounds', 'profit'].includes(s.winMode)) S.winMode = s.winMode;
    if ([10, 12, 16, 20].includes(s.rounds)) S.rounds = s.rounds;
    if ([50, 80, 120].includes(s.target)) S.target = s.target;
    if ([3, 4, 5].includes(s.boardSize)) S.boardSize = s.boardSize;
    if (typeof s.threats === 'boolean') S.threats = s.threats;
    if (['standard', 'full'].includes(s.market)) S.market = s.market;
    if (['listed', 'random'].includes(s.order)) S.order = s.order;
    if (typeof s.factions === 'boolean') S.factions = s.factions;
    if (typeof s.slowPenalty === 'boolean') S.slowPenalty = s.slowPenalty;
    if (E.PATROL_VALUES.includes(s.patrolReward)) S.patrolReward = s.patrolReward;
    if (['classic', 'tiers'].includes(s.contractMode)) S.contractMode = s.contractMode;
    changed(); return { ok: true };
  }
  if (op === 'kick') {
    if (T.game) return { ok: false, error: 'You cannot remove a captain during a run.' };
    const p = T.players[int(body.seat)]; if (!p || p === me) return { ok: false, error: 'No such captain.' };
    T.players = T.players.filter(x => x !== p); changed(p.name + ' was removed from the table.'); return { ok: true };
  }
  if (op === 'start') {
    if (T.game && !T.game.over) return { ok: false, error: 'A run is already in progress.' };
    if (T.players.length < 2) return { ok: false, error: 'You need at least 2 captains.' };
    // random turn order: shuffle the seats themselves, so each browser keeps controlling its own captain
    if (T.settings.order === 'random') for (let i = T.players.length - 1; i > 0; i--) { const j = crypto.randomInt(i + 1); [T.players[i], T.players[j]] = [T.players[j], T.players[i]]; }
    T.game = E.create({ ...T.settings, order: 'listed', announceOrder: T.settings.order === 'random', mode: 'online', players: T.players.map(p => ({ name: p.name, ship: p.ship })) });
    E.begin(T.game); changed('The run has started. ' + T.game.players[0].name + ' goes first.'); return { ok: true };
  }
  if (op === 'skip') {       // move a stuck or absent captain's turn along
    const g = T.game; if (!g || g.over) return { ok: false, error: 'No run in progress.' };
    const who = g.players[g.current].name; E.cancelUndo(g); E.end(g); startTurnIfNeeded(); changed('The host skipped ' + who + "'s turn."); return { ok: true };
  }
  if (op === 'lobby') { T.game = null; changed('The host opened the lobby for a new run.'); return { ok: true }; }
  if (op === 'host') { const p = T.players[int(body.seat)]; if (!p) return { ok: false }; T.hostToken = p.token; changed(p.name + ' is now the host.'); return { ok: true }; }
  return { ok: false, error: 'Unknown request.' };
}

function join(body) {
  const name = String(body.name || '').replace(/[\u0000-\u001f]/g, '').trim().slice(0, 24);
  if (!name) return { ok: false, error: 'Enter a name.' };
  if (T.game) return { ok: false, error: 'A run is in progress. Ask the host to open the lobby, or rejoin from the browser you joined with.' };
  if (T.players.length >= MAX_PLAYERS) return { ok: false, error: 'The table is full (6 captains).' };
  if (T.players.some(p => p.name.toLowerCase() === name.toLowerCase())) return { ok: false, error: 'That name is taken.' };
  const tok = id(16); T.players.push({ token: tok, name, ship: E.SHIP_IDS.find(k => !T.players.some(p => p.ship === k)) });
  if (!T.hostToken || body.hostKey === T.hostKey) T.hostToken = tok;
  seen[tok] = Date.now(); changed(name + ' joined the table.'); return { ok: true, token: tok, server: T.server };
}

/* ---------------- http ---------------- */
function send(res, code, obj) { if (res.writableEnded) return; res.writeHead(code, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(obj)); }
function readBody(req) {
  return new Promise(resolve => { let d = ''; req.on('data', c => { d += c; if (d.length > 20000) req.destroy(); }); req.on('end', () => { try { resolve(JSON.parse(d || '{}')); } catch (e) { resolve({}); } }); });
}
/* A new trycloudflare address takes a while (often 10-60 s) to start working. A browser that looks it up too early
   gets "can't reach this page", and Windows then remembers that answer for a while. So the friends' link is only
   shown once it answers. The check asks public DNS servers directly, so it does not leave a "not found" answer
   in this computer's own DNS cache. */
function linkWorks(url) {
  return new Promise(done => {
    const host = new URL(url).hostname, r = new dns.Resolver(); r.setServers(['1.1.1.1', '8.8.8.8']);
    const ping = lookup => {
      const req = https.get(url + '/api/ping', { timeout: 8000, ...(lookup ? { lookup } : {}) }, res => { res.resume(); done(res.statusCode < 500); });
      req.on('timeout', () => { req.destroy(); done(false); }); req.on('error', () => done(false));
    };
    r.resolve4(host, (err, ips) => {
      // public DNS servers blocked (some work networks): fall back to this computer's own lookup
      if (err && !['ENOTFOUND', 'ENODATA', 'NOTFOUND', 'NODATA'].includes(err.code)) return ping(null);
      if (err || !ips || !ips.length) return done(false);
      ping((h, o, cb) => o && o.all ? cb(null, [{ address: ips[0], family: 4 }]) : cb(null, ips[0], 4));
    });
  });
}
async function announce(url) {
  console.log('  Starting the link for your friends. This can take up to a minute...');
  const start = Date.now();
  while (Date.now() - start < 120000) {
    if (await linkWorks(url)) {
      console.log('\n  Link for your friends (send them this):\n    ' + url + '\n\n  Keep this window open while you play. Press Ctrl+C to close the table.\n');
      return;
    }
    await new Promise(r => setTimeout(r, 3000));
  }
  console.log('\n  Link for your friends (send them this):\n    ' + url + '\n\n  It has not answered yet, so it may need another minute.'
    + '\n  If a browser says it cannot reach the page, wait a minute and try again. On Windows, run "ipconfig /flushdns" first.'
    + '\n  A router web filter or a work or school network may block trycloudflare.com: try a phone on mobile data to check.'
    + '\n\n  Keep this window open while you play. Press Ctrl+C to close the table.\n');
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x'), tok = url.searchParams.get('t') || '';
  try {
    if (req.method === 'GET' && (url.pathname === '/' || url.pathname === '/index.html')) {
      fs.readFile(PAGE, (err, buf) => {
        if (err) { res.writeHead(500, { 'Content-Type': 'text/plain' }); res.end('online/index.html is missing. Run: bash build-online.sh'); return; }
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(buf);
      });
      return;
    }
    if (req.method === 'GET' && url.pathname === '/api/ping') return send(res, 200, { ok: true });
    if (req.method === 'GET' && url.pathname === '/api/wait') {
      if (player(tok)) { const was = online(player(tok)); seen[tok] = Date.now(); if (!was) changed(); }
      const v = Number(url.searchParams.get('v')) || 0;
      if (v !== T.version) return send(res, 200, packet(tok));
      const w = { res, tok, timer: setTimeout(() => { waiters = waiters.filter(x => x !== w); send(res, 200, packet(tok)); }, WAIT_MS) };
      waiters.push(w); req.on('close', () => { clearTimeout(w.timer); waiters = waiters.filter(x => x !== w); });
      return;
    }
    if (req.method === 'POST') {
      const body = await readBody(req);
      if (url.pathname === '/api/join') return send(res, 200, join(body));
      if (player(body.token)) seen[body.token] = Date.now();
      if (url.pathname === '/api/act') return send(res, 200, act(body.token, String(body.fn || ''), body.args));
      if (url.pathname === '/api/lobby') return send(res, 200, lobby(body.token, String(body.op || ''), body));
    }
    res.writeHead(404, { 'Content-Type': 'text/plain' }); res.end('Not found');
  } catch (e) { console.error(e); send(res, 500, { ok: false, error: 'Server error.' }); }
});
// notice captains who closed their browser
let presence = '';
setInterval(() => { const key = T.players.map(online).join(); if (key !== presence) { presence = key; T.version++; wake(); } }, 10000);

server.listen(PORT, () => {
  const local = 'http://localhost:' + PORT;
  console.log('\n  SMUGGLERS RUN · online table\n');
  console.log('  Your link (open this yourself, you become the host):\n    ' + local + '/?host=' + T.hostKey + '\n');
  if (process.env.NO_TUNNEL) { console.log('  Tunnel skipped (NO_TUNNEL is set).\n'); return; }
  let cf;
  try { cf = spawn('cloudflared', ['tunnel', '--no-autoupdate', '--url', local], { stdio: ['ignore', 'pipe', 'pipe'] }); }
  catch (e) { cf = null; }
  const noTunnel = () => console.log('  cloudflared was not found, so there is no public link yet.\n  Install it (see README, "Play online"), or run this in another window:\n    cloudflared tunnel --url ' + local + '\n');
  if (!cf) return noTunnel();
  cf.on('error', noTunnel);
  let shown = false;
  const scan = d => { const m = String(d).match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com/); if (m && !shown) { shown = true; announce(m[0]); } };
  cf.stdout.on('data', scan); cf.stderr.on('data', scan);
  const stop = () => { try { cf.kill(); } catch (e) {} process.exit(0); };
  process.on('SIGINT', stop); process.on('SIGTERM', stop);
});
