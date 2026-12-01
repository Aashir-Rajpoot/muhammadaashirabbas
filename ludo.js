// 1) Paste your Supabase project URL and ANON (public) key. Never use the service-role key here.
const SUPABASE_URL = 'https://vnhaolaqtukjlgiyqbam.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZuaGFvbGFxdHVramxnaXlxYmFtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYxNTUyNzUsImV4cCI6MjExMTczMTI3NX0.OzC0IYk7A00M2Gx4Qw9LDYImQqv3C3UdoQRPQIeT1Zo';

const sb = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
const $ = id => document.getElementById(id);
const COLORS = ['#e53935', '#43a047', '#fdd835', '#1e88e5'];
let me = null, room = null, chan = null;

const show = (id, on) => $(id).hidden = !on;
const say = t => $('msg').textContent = t;

async function boot() {
  const { data } = await sb.auth.getSession();
  if (data.session) { me = data.session.user; await enterLobby(); }
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
}

async function enterLobby() {
  show('auth', false); show('lobby', true); show('logout', true);
  const { data } = await sb.from('profiles').select('*').eq('id', me.id).single();
  if (data) { $('who').textContent = data.username; $('coins').textContent = data.coins; }
}

$('signup').onclick = async () => {
  const username = $('username').value.trim();
  if (!/^[A-Za-z0-9_]{3,16}$/.test(username)) return say('Username: 3-16 letters, numbers, underscore');
  const { data, error } = await sb.auth.signUp({
    email: $('email').value, password: $('password').value, options: { data: { username } }
  });
  if (error) return say(error.message);
  if (data.session) { me = data.user; enterLobby(); } else say('Check your email to confirm, then log in.');
};
$('login').onclick = async () => {
  const { data, error } = await sb.auth.signInWithPassword({ email: $('email').value, password: $('password').value });
  if (error) return say(error.message);
  me = data.user; enterLobby();
};
$('reset').onclick = async () => {
  const { error } = await sb.auth.resetPasswordForEmail($('email').value, { redirectTo: location.href });
  say(error ? error.message : 'Password reset email sent.');
};
$('logout').onclick = async () => { await sb.auth.signOut(); location.reload(); };

$('create').onclick = async () => {
  const { data, error } = await sb.rpc('create_room');
  if (error) return alert(error.message);
  openRoom(data);
};
$('join').onclick = async () => {
  const c = $('code').value.trim().toUpperCase();
  const { error } = await sb.rpc('join_room', { c });
  if (error) return alert(error.message);
  openRoom(c);
};
$('start').onclick = async () => { const { error } = await sb.rpc('start_room', { c: room.code }); if (error) alert(error.message); };
$('roll').onclick = async () => { const { error } = await sb.rpc('roll', { c: room.code }); if (error) alert(error.message); };

async function openRoom(code) {
  show('lobby', false); show('room', true); $('rcode').textContent = code;
  const { data } = await sb.from('rooms').select('*').eq('code', code).single();
  render(data);
  if (chan) sb.removeChannel(chan);
  chan = sb.channel('room-' + code)
    .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'rooms', filter: 'code=eq.' + code }, p => render(p.new))
    .subscribe();
}

// Board geometry: 52 track cells on a ring, 6 home-column cells per seat, yard in a corner per seat.
const C = 250;
function trackXY(i) { const a = i / 52 * 2 * Math.PI - Math.PI / 2; return [C + 200 * Math.cos(a), C + 200 * Math.sin(a)]; }
function tokenXY(seat, t, pos) {
  if (pos === -1) {
    const bx = seat % 2 ? 400 : 70, by = seat > 1 ? 400 : 70;
    return [bx + (t % 2) * 30, by + (t >> 1) * 30];
  }
  if (pos <= 50) return trackXY((seat * 13 + pos) % 52);
  const [ex, ey] = trackXY((seat * 13 + 50) % 52), f = (pos - 50) / 7;
  return [ex + (C - ex) * f, ey + (C - ey) * f];
}
const SAFE = [0, 8, 13, 21, 26, 34, 39, 47];

function canMove(tokens, seat, t, d) {
  const p = tokens[seat * 4 + t];
  return p === -1 ? d === 6 : p + d <= 56;
}

function render(r) {
  room = r;
  const seat = r.players.indexOf(me.id);
  $('players').textContent = r.players.length + ' player(s) joined' + (r.status === 'lobby' ? ' – waiting' : '');
  show('start', r.status === 'lobby' && r.host === me.id && r.players.length >= 2);
  const playing = r.status !== 'lobby';
  show('board', playing);
  if (!playing) return;

  const myTurn = r.status === 'playing' && r.turn === seat;
  show('roll', myTurn && !r.rolled);
  $('dice').textContent = r.dice ? ['', '⚀', '⚁', '⚂', '⚃', '⚄', '⚅'][r.dice] : '';
  $('status').textContent = r.status === 'finished'
    ? (r.winner === me.id ? '🏆 You won!' : 'Game over')
    : (myTurn ? (r.rolled ? 'Pick a token to move' : 'Your turn – roll!') : 'Waiting for player ' + (r.turn + 1));

  let svg = '<circle cx="250" cy="250" r="215" fill="none" stroke="#8884" stroke-width="30"/>';
  for (let i = 0; i < 52; i++) {
    const [x, y] = trackXY(i);
    svg += `<circle cx="${x}" cy="${y}" r="9" fill="${SAFE.includes(i) ? COLORS[Math.floor(i / 13)] : '#fff'}" stroke="#8886"/>`;
  }
  for (let s = 0; s < r.players.length; s++) {
    for (let k = 1; k <= 6; k++) {
      const [x, y] = tokenXY(s, 0, 50 + k);
      svg += `<circle cx="${x}" cy="${y}" r="8" fill="${COLORS[s]}" opacity=".35"/>`;
    }
  }
  for (let s = 0; s < r.players.length; s++) for (let t = 0; t < 4; t++) {
    const pos = r.tokens[s * 4 + t], [x, y] = tokenXY(s, t, pos);
    const can = myTurn && r.rolled && s === seat && canMove(r.tokens, s, t, r.dice);
    svg += `<circle class="tok${can ? ' can' : ''}" data-t="${t}" cx="${x}" cy="${y}" r="12" fill="${COLORS[s]}"/>`;
  }
  $('board').innerHTML = svg;
  $('board').querySelectorAll('.tok.can').forEach(el => el.onclick = async () => {
    const { error } = await sb.rpc('move_token', { c: r.code, t: +el.dataset.t });
    if (error) alert(error.message);
  });
}

boot();
