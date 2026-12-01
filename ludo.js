// Online play only: paste your Supabase URL + ANON (public) key. Never use the service-role key.
// Local and vs-Computer modes work without this.
const SUPABASE_URL = 'https://vnhaolaqtukjlgiyqbam.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZuaGFvbGFxdHVramxnaXlxYmFtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYxNTUyNzUsImV4cCI6MjExMTczMTI3NX0.OzC0IYk7A00M2Gx4Qw9LDYImQqv3C3UdoQRPQIeT1Zo';

const sb = (typeof supabase !== 'undefined' && !SUPABASE_URL.startsWith('YOUR')) ? supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;

const $ = id => document.getElementById(id);
const NS = 'http://www.w3.org/2000/svg';
const COLORS = ['#e53935', '#1e88e5', '#fdd835', '#43a047'];   // seats clockwise: red, blue, yellow, green
const NAMES = ['Red', 'Blue', 'Yellow', 'Green'];
const FACES = ['', '⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];
const SEATS = { 2: [0, 2], 3: [0, 1, 2], 4: [0, 1, 2, 3] };
const SECTIONS = ['menu', 'auth', 'online', 'game'];
const clone = o => JSON.parse(JSON.stringify(o));

// ---------- Board geometry (15x15 classic cross) ----------
const TRACK = [];
const seg = (r, c, dr, dc, n) => { for (let i = 0; i < n; i++) TRACK.push([r + dr * i, c + dc * i]); };
seg(6,1,0,1,5); seg(5,6,-1,0,6); seg(0,7,0,1,2); seg(1,8,1,0,5); seg(6,9,0,1,6); seg(7,14,1,0,2);
seg(8,13,0,-1,5); seg(9,8,1,0,6); seg(14,7,0,-1,2); seg(13,6,-1,0,5); seg(8,5,0,-1,6); seg(7,0,-1,0,2);
const HOME = [[7,1,0,1], [1,7,1,0], [7,13,0,-1], [13,7,-1,0]];
const YARD = [[0,0], [9,0], [9,9], [0,9]]; // [x,y] per seat
const isSafe = a => a % 13 === 0 || a % 13 === 8;

function xy(seat, t, p) {
  if (p < 0) return [YARD[seat][0] + 2 + (t % 2) * 2, YARD[seat][1] + 2 + (t >> 1) * 2];
  if (p <= 50) { const [r, c] = TRACK[(seat * 13 + p) % 52]; return [c + .5, r + .5]; }
  if (p < 56) { const [r, c, dr, dc] = HOME[seat], k = p - 51; return [c + dc * k + .5, r + dr * k + .5]; }
  const dx = [-1, 0, 1, 0][seat], dy = [0, -1, 0, 1][seat], o = (t - 1.5) * .25;
  return [7.5 + dx * .8 + dy * o, 7.5 + dy * .8 + dx * o];
}

function boardSVG() {
  let s = '<rect width="15" height="15" fill="#fff"/>';
  for (let k = 0; k < 4; k++) {
    const [x, y] = YARD[k];
    s += `<rect x="${x}" y="${y}" width="6" height="6" fill="${COLORS[k]}"/><rect x="${x+1}" y="${y+1}" width="4" height="4" rx=".5" fill="#fff"/>`;
    for (let t = 0; t < 4; t++) { const [cx, cy] = xy(k, t, -1); s += `<circle cx="${cx}" cy="${cy}" r=".5" fill="${COLORS[k]}" opacity=".3"/>`; }
  }
  const cell = (r, c, f) => `<rect x="${c}" y="${r}" width="1" height="1" fill="${f}" stroke="#333" stroke-width=".04"/>`;
  TRACK.forEach(([r, c], i) => {
    s += cell(r, c, i % 13 === 0 ? COLORS[i / 13] : '#fff');
    if (isSafe(i)) s += `<text x="${c+.5}" y="${r+.74}" font-size=".7" text-anchor="middle" fill="${i % 13 === 0 ? '#fff' : '#666'}">★</text>`;
  });
  HOME.forEach(([r, c, dr, dc], k) => { for (let j = 0; j < 5; j++) s += cell(r + dr * j, c + dc * j, COLORS[k]); });
  [[0, '6,6 6,9 7.5,7.5'], [1, '6,6 9,6 7.5,7.5'], [2, '9,6 9,9 7.5,7.5'], [3, '6,9 9,9 7.5,7.5']]
    .forEach(([k, p]) => s += `<polygon points="${p}" fill="${COLORS[k]}" stroke="#333" stroke-width=".04"/>`);
  return s;
}
const BOARD = boardSVG();

// ---------- Game engine (pure functions) ----------
// tokens[seat*4+t]: -1 yard, 0..50 track (relative to seat start), 51..55 home column, 56 finished
const newState = (seats, teams) => ({ seats, teams, tokens: Array(16).fill(-1), turn: seats[0], dice: 0, rolled: false, winner: null });
const can = (s, t) => { const p = s.tokens[s.turn * 4 + t]; return p < 0 ? s.dice === 6 : p + s.dice <= 56; };
const moves = s => [0, 1, 2, 3].filter(t => can(s, t));
const done = (s, o) => [0, 1, 2, 3].every(k => s.tokens[o * 4 + k] === 56);

function endTurn(s, bonus) {
  s.rolled = false;
  if (!bonus) {
    let i = s.seats.indexOf(s.turn);
    do { i = (i + 1) % s.seats.length; } while (s.teams && done(s, s.seats[i]));
    s.turn = s.seats[i];
  }
  return s;
}
function applyMove(s0, t) {
  const s = clone(s0), i = s.turn * 4 + t, d = s.dice;
  const p = s.tokens[i] < 0 ? 0 : s.tokens[i] + d;
  s.tokens[i] = p;
  let bonus = d === 6 || p === 56;
  if (p <= 50) {
    const a = (s.turn * 13 + p) % 52;
    if (!isSafe(a)) s.seats.forEach(o => {
      if (o === s.turn || (s.teams && o % 2 === s.turn % 2)) return;
      for (let k = 0; k < 4; k++) { const q = s.tokens[o * 4 + k]; if (q >= 0 && q <= 50 && (o * 13 + q) % 52 === a) { s.tokens[o * 4 + k] = -1; bonus = true; } }
    });
  }
  if (s.teams ? done(s, s.turn) && done(s, (s.turn + 2) % 4) : done(s, s.turn)) { s.winner = s.turn; return s; }
  return endTurn(s, bonus);
}
function cpuPick(s, ms) {
  const score = t => {
    const p = s.tokens[s.turn * 4 + t], np = p < 0 ? 0 : p + s.dice;
    let v = np;
    if (np === 56) v += 100;
    if (p < 0) v += 40;
    if (np <= 50) {
      const a = (s.turn * 13 + np) % 52;
      if (isSafe(a)) v += 10;
      else s.seats.forEach(o => { if (o === s.turn || (s.teams && o % 2 === s.turn % 2)) return;
        for (let k = 0; k < 4; k++) { const q = s.tokens[o * 4 + k]; if (q >= 0 && q <= 50 && (o * 13 + q) % 52 === a) v += 60; } });
    }
    return v + Math.random();
  };
  return ms.reduce((b, t) => score(t) > score(b) ? t : b);
}

// ---------- Game controller ----------
let G = null, timer = null, me = null, chan = null, M = [], F = [], profs = {}, localSel = 2;
const isCpu = x => !G.online && G.kinds[x] === 'cpu';
const controls = x => G.online ? G.online.seat === x : true;

function openGame() {
  showOnly('game');
  G.tok = {};
  $('board').innerHTML = BOARD + '<g id="tk"></g>';
  G.s.seats.forEach(x => { for (let t = 0; t < 4; t++) {
    const c = document.createElementNS(NS, 'circle');
    c.setAttribute('r', .36); c.setAttribute('fill', COLORS[x]); c.setAttribute('class', 'tok');
    c.onclick = () => humanMove(t, x);
    $('tk').appendChild(c); G.tok[x * 4 + t] = c;
  } });
  render(); drive();
}
function commit(s) {
  G.s = s; render();
  if (G.online) sb.from('matches').update({ state: s, status: s.winner != null ? 'finished' : 'playing' }).eq('id', G.online.id).then(({ error }) => error && alert(error.message));
  drive();
}
function drive() {
  clearTimeout(timer);
  const s = G.s;
  if (s.winner != null || !controls(s.turn)) return;
  const later = (ms, fn) => timer = setTimeout(() => { if (G && G.s === s) fn(); }, ms);
  if (!s.rolled) { if (isCpu(s.turn)) later(700, doRoll); return; }
  const ms = moves(s);
  if (!ms.length) later(900, () => commit(endTurn(clone(s), false)));
  else if (isCpu(s.turn)) later(700, () => commit(applyMove(s, cpuPick(s, ms))));
}
function doRoll() { const s = clone(G.s); s.dice = 1 + Math.floor(Math.random() * 6); s.rolled = true; commit(s); }
function humanMove(t, x) {
  const s = G.s;
  if (s.winner != null || x !== s.turn || !controls(x) || isCpu(x) || !s.rolled || !can(s, t)) return;
  commit(applyMove(s, t));
}
$('roll').onclick = doRoll;

function render() {
  const s = G.s, nm = x => G.names[x] || NAMES[x];
  const ctl = s.winner == null && controls(s.turn) && !isCpu(s.turn);
  $('players').innerHTML = s.seats.map(x => `<span class="pill${x === s.turn && s.winner == null ? ' on' : ''}" style="--c:${COLORS[x]}">${nm(x)}</span>`).join('');
  $('roll').hidden = !(ctl && !s.rolled);
  $('dice').textContent = FACES[s.dice] || '';
  $('status').textContent = s.winner != null
    ? '🏆 ' + (s.teams ? `${NAMES[s.winner]} & ${NAMES[(s.winner + 2) % 4]} team wins!` : nm(s.winner) + ' wins!')
    : ctl ? (s.rolled ? (moves(s).length ? 'Tap a glowing token' : 'No move possible…') : `${nm(s.turn)}: roll the dice!`)
          : `${nm(s.turn)}'s turn…`;
  const seen = {};
  s.seats.forEach(x => { for (let t = 0; t < 4; t++) {
    const i = x * 4 + t, p = s.tokens[i];
    let [px, py] = xy(x, t, p);
    if (p >= 0 && p < 56) { const k = px + ',' + py, n = seen[k] = (seen[k] || 0) + 1; px += (n - 1) * .14; py -= (n - 1) * .14; }
    const c = G.tok[i];
    c.style.transform = `translate(${px}px,${py}px)`;
    c.classList.toggle('can', ctl && s.rolled && x === s.turn && can(s, t));
  } });
}

// ---------- Menu / local / computer ----------
function showOnly(id) {
  SECTIONS.forEach(x => $(x).hidden = x !== id);
  $('home').hidden = id === 'menu';
  $('logout').hidden = !me;
  if (id !== 'game') { clearTimeout(timer); G = null; }
}
$('count').onclick = e => {
  const b = e.target.closest('button'); if (!b) return;
  localSel = +b.dataset.n;
  [...$('count').children].forEach(x => x.classList.toggle('sel', x === b));
  $('teamWrap').hidden = localSel !== 4;
};
function startLocal(cpu) {
  const seats = SEATS[localSel], teams = localSel === 4 && $('teams').checked;
  G = { s: newState(seats, teams), kinds: {}, names: {}, online: null };
  seats.forEach((x, i) => { G.kinds[x] = cpu && i ? 'cpu' : 'human'; G.names[x] = cpu ? (i ? 'CPU ' + NAMES[x] : 'You') : 'Player ' + (i + 1); });
  openGame();
}
$('pLocal').onclick = () => startLocal(false);
$('pCpu').onclick = () => startLocal(true);
$('home').onclick = () => { const wasOnline = G && G.online; showOnly('menu'); if (wasOnline && me) enterOnline(); };

// ---------- Online: auth ----------
const say = t => $('msg').textContent = t;
$('pOnline').onclick = async () => {
  if (!sb) return alert('Online needs Supabase keys in ludo.js (and internet).');
  if (!me) { const { data } = await sb.auth.getSession(); me = data.session ? data.session.user : null; }
  me ? enterOnline() : showOnly('auth');
};
$('signup').onclick = async () => {
  const username = $('username').value.trim();
  if (!/^[A-Za-z0-9_]{3,16}$/.test(username)) return say('Username: 3-16 letters, numbers, underscore');
  const { data, error } = await sb.auth.signUp({ email: $('email').value, password: $('password').value, options: { data: { username } } });
  if (error) return say(error.message);
  if (data.session) { me = data.user; enterOnline(); } else say('Check your email to confirm, then log in.');
};
$('login').onclick = async () => {
  const { data, error } = await sb.auth.signInWithPassword({ email: $('email').value, password: $('password').value });
  if (error) return say(error.message);
  me = data.user; enterOnline();
};
$('reset').onclick = async () => { const { error } = await sb.auth.resetPasswordForEmail($('email').value, { redirectTo: location.href }); say(error ? error.message : 'Password reset email sent.'); };
$('logout').onclick = async () => { await sb.auth.signOut(); location.reload(); };

// ---------- Online: friends & matches ----------
async function enterOnline() {
  showOnly('online');
  const { data } = await sb.from('profiles').select('*').eq('id', me.id).single();
  if (data) { $('who').textContent = data.username; $('coins').textContent = data.coins; profs[me.id] = data.username; }
  await loadFriends(); await loadMatches();
  if (!chan) chan = sb.channel('matches').on('postgres_changes', { event: '*', schema: 'public', table: 'matches' }, onMatch).subscribe();
}
async function loadFriends() {
  const { data } = await sb.from('friends').select('*').or(`a.eq.${me.id},b.eq.${me.id}`);
  F = data || [];
  const ids = [...new Set(F.flatMap(f => [f.a, f.b]))].filter(i => i !== me.id);
  if (ids.length) (await sb.from('profiles').select('id,username').in('id', ids)).data.forEach(p => profs[p.id] = p.username);
  $('flist').innerHTML = F.map(f => {
    const o = f.a === me.id ? f.b : f.a, n = profs[o] || '?';
    if (f.status === 'accepted') return `<div class="item">${n}<button data-inv="${o}">Invite</button></div>`;
    return f.b === me.id ? `<div class="item">${n} wants to be friends<button data-acc="${f.id}">Accept</button></div>` : `<div class="item">${n} <i>(request sent)</i></div>`;
  }).join('') || '<p class="hint">No friends yet.</p>';
}
$('fadd').onclick = async () => {
  const u = $('fname').value.trim();
  const { data } = await sb.from('profiles').select('id').eq('username', u).maybeSingle();
  if (!data) return alert('User not found');
  if (data.id === me.id) return alert('That is you 🙂');
  const { error } = await sb.from('friends').insert({ a: me.id, b: data.id });
  if (error) alert(error.message); else { $('fname').value = ''; loadFriends(); }
};
$('flist').onclick = async e => {
  const acc = e.target.dataset.acc, inv = e.target.dataset.inv;
  if (acc) { await sb.from('friends').update({ status: 'accepted' }).eq('id', acc); loadFriends(); }
  if (inv) {
    const m = M.find(x => x.host === me.id && x.status === 'lobby');
    if (!m) return alert('Create a match first.');
    if (m.invited.includes(inv) || m.players.includes(inv)) return alert('Already invited.');
    const { error } = await sb.from('matches').update({ invited: [...m.invited, inv] }).eq('id', m.id);
    alert(error ? error.message : 'Invited ' + profs[inv]);
  }
};
$('ocreate').onclick = async () => {
  const v = +$('osize').value, size = v === 42 ? 4 : v;
  const { error } = await sb.from('matches').insert({ host: me.id, size, teams: v === 42, players: [me.id], names: [profs[me.id]], invited: [] });
  if (error) alert(error.message); else loadMatches();
};
async function loadMatches() {
  const { data } = await sb.from('matches').select('*').neq('status', 'finished').order('created_at', { ascending: false });
  M = data || [];
  $('mlist').innerHTML = M.map(m => {
    const inM = m.players.includes(me.id), full = m.players.length === m.size;
    const t = (m.teams ? '2v2' : Array(m.size).fill(1).join('v')) + ' · ' + m.names.join(', ') + ` (${m.players.length}/${m.size})`;
    let b = '';
    if (m.status === 'playing' && inM) b = `<button data-open="${m.id}">Play</button>`;
    else if (m.status === 'lobby' && !inM) b = `<button data-join="${m.id}">Join</button>`;
    else if (m.status === 'lobby' && m.host === me.id) b = full ? `<button data-start="${m.id}">Start</button>` : '<i>waiting…</i>';
    return `<div class="item">${t}${b}</div>`;
  }).join('') || '<p class="hint">No matches.</p>';
}
$('mlist').onclick = async e => {
  const d = e.target.dataset, m = id => M.find(x => x.id === id);
  if (d.open) openOnline(m(d.open));
  if (d.join) {
    const x = m(d.join);
    const { error } = await sb.from('matches').update({ players: [...x.players, me.id], names: [...x.names, profs[me.id]] }).eq('id', x.id);
    if (error) alert(error.message); else loadMatches();
  }
  if (d.start) {
    const x = m(d.start);
    const { error } = await sb.from('matches').update({ state: newState(SEATS[x.size], x.teams), status: 'playing' }).eq('id', x.id);
    if (error) alert(error.message);
  }
};
function openOnline(m) {
  const seats = SEATS[m.size], i = m.players.indexOf(me.id), names = {};
  seats.forEach((x, k) => names[x] = m.names[k]);
  G = { s: m.state, kinds: {}, names, online: { id: m.id, seat: seats[i] } };
  openGame();
}
function onMatch(p) {
  const m = p.new;
  if (G && G.online && m && G.online.id === m.id) {
    if (JSON.stringify(m.state) !== JSON.stringify(G.s)) { G.s = m.state; render(); drive(); }
  } else if (!$('online').hidden) {
    loadMatches();
    if (m && m.status === 'playing' && m.players.includes(me.id) && !G) openOnline(m);
  }
}

// ---------- Boot ----------
if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
if (sb) sb.auth.getSession().then(({ data }) => { if (data.session) { me = data.session.user; $('logout').hidden = false; } });
