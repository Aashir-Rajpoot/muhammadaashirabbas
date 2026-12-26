import { auth, db, ADMIN_UID } from "./firebase-config.js";
import { onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut, GoogleAuthProvider, signInWithPopup, updateProfile, sendPasswordResetEmail } from "https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js";
import { collection, doc, getDoc, getDocs, query, where, orderBy, limit, writeBatch, setDoc, deleteDoc, serverTimestamp, increment } from "https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js";

const SITE = 'https://muhammadaashirabbas.aashirrajpoot757.workers.dev';
const CATS = { general:'General Discussion', 'web-development':'Web Development', 'cyber-security':'Cyber Security', programming:'Programming', technology:'Technology & Innovation', projects:'Projects & Portfolio', qa:'Questions & Answers', community:'Community Discussion' };
const PER = 10, app = document.getElementById('app'), msg = document.getElementById('msg');
const q = new URLSearchParams(location.search);
let user = null;
const myName = () => (user.displayName || 'Member').slice(0, 60); // rules cap names at 60
const AUTH_ERRORS = {
  'auth/unauthorized-domain': 'Google sign-in is not enabled for this website address yet.',
  'auth/popup-blocked': 'Your browser blocked the sign-in window. Allow pop-ups and try again.',
  'auth/popup-closed-by-user': 'Sign-in window was closed before finishing.',
  'auth/operation-not-allowed': 'This sign-in method is not enabled.',
  'auth/invalid-credential': 'Incorrect email or password.',
  'auth/email-already-in-use': 'That email is already registered. Leave the name empty to log in.'
};

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const date = t => t ? t.toDate().toLocaleDateString('en-GB', {day:'numeric',month:'short',year:'numeric'}) : '';
const iso = t => t?.toDate().toISOString();
const go = url => location.href = url;
const rows = async (...a) => (await getDocs(query(...a))).docs.map(d => ({ id:d.id, ...d.data() }));
const posts = () => rows(collection(db,'fposts'), orderBy('createdAt','desc'), limit(300));
const mine = o => user && (o.uid === user.uid || user.uid === ADMIN_UID);
const who = o => `<a href="/forums?u=${esc(o.uid)}">${esc(o.name)}</a>`;
const catOptions = sel => Object.entries(CATS).map(([k,v]) => `<option value="${k}" ${k===sel?'selected':''}>${v}</option>`).join('');

function seo(title, desc, path, index = true, ld) {
  document.title = title;
  document.querySelector('meta[name=description]').content = desc;
  for (const [p,v] of [['og:title',title],['og:description',desc]]) document.querySelector(`meta[property="${p}"]`).content = v;
  const add = (tag, attrs) => document.head.appendChild(Object.assign(document.createElement(tag), attrs));
  if (index) { add('link', {rel:'canonical', href:SITE+path}); add('meta', {content:SITE+path}).setAttribute('property','og:url'); }
  else add('meta', {name:'robots', content:'noindex'});
  if (ld) add('script', {type:'application/ld+json', textContent:JSON.stringify(ld)});
}
const card = p => `<article class="card"><h3><a href="/forums?t=${p.id}">${esc(p.title)}</a></h3><div class="meta">${who(p)} · ${esc(CATS[p.cat])} · ${date(p.createdAt)} · ${p.replies} replies · ${p.likes} likes</div></article>`;

function onSubmit(id, fn) {
  const f = document.getElementById(id);
  if (f) f.onsubmit = async e => { e.preventDefault(); const b = f.querySelector('button'); b.disabled = true; msg.textContent = '';
    try { await fn(Object.fromEntries(new FormData(f))); } catch (err) { fail(err); b.disabled = false; } };
}
function fail(e) {
  console.error(e);
  msg.textContent = e.code === 'permission-denied' ? 'Not allowed. Wait 30 seconds between posts and check the text length.' : AUTH_ERRORS[e.code] || e.message;
  msg.scrollIntoView({block:'center'});
}
function clean(s, min, max) {
  s = s.trim();
  if (s.length < min || s.length > max) throw new Error(`Text must be ${min}-${max} characters.`);
  if ((s.match(/https?:\/\//g) || []).length > 3) throw new Error('Maximum 3 links allowed.');
  return s;
}
// every post or reply also stamps the profile, which the rules use as a 30 s spam limit
const stamp = b => b.set(doc(db,'fusers',user.uid), {name:myName(), lastPost:serverTimestamp()}, {merge:true});

async function home() {
  const cat = CATS[q.get('c')] ? q.get('c') : '', s = (q.get('s') || '').trim(), sort = q.get('sort') || 'latest';
  const page = Math.max(1, parseInt(q.get('page')) || 1), all = await posts();
  let list = all.filter(p => (!cat || p.cat === cat) && (!s || (p.title+' '+p.body).toLowerCase().includes(s.toLowerCase())));
  if (sort === 'popular') list.sort((a,b) => (b.likes+b.replies) - (a.likes+a.replies));
  if (sort === 'active') list.sort((a,b) => (b.activeAt?.seconds||0) - (a.activeAt?.seconds||0));
  const link = o => { const p = new URLSearchParams(Object.entries({c:cat, s, sort:sort==='latest'?'':sort, ...o}).filter(x => x[1])); return '/forums' + (p.size ? '?'+p : ''); };
  const name = cat ? CATS[cat] : 'Muhammad Aashir Abbas Forums';
  seo(cat ? `${name} | Muhammad Aashir Abbas Forums` : `Muhammad Aashir Abbas Forums | Community Discussions by Aashir Rajpoot`,
      cat ? `${name} discussions on Muhammad Aashir Abbas Forums.` : document.querySelector('meta[name=description]').content,
      link({s:'', sort:'', page:page>1?page:''}), !s && sort === 'latest' && (!cat || list.length > 0));
  app.innerHTML = `<h1>${esc(name)}</h1>
  <p>A community run by Muhammad Aashir Abbas (Aashir Rajpoot) for questions, ideas and projects.</p>
  <div class="row"><a class="btn red" href="/forums?new=1">+ Create discussion</a></div>
  <form action="/forums"><input type="search" name="s" value="${esc(s)}" placeholder="Search discussions" aria-label="Search discussions"></form>
  <nav class="row" aria-label="Categories"><a class="btn ${cat?'':'red'}" href="/forums">All</a>${Object.entries(CATS).map(([k,v]) => `<a class="btn ${k===cat?'red':''}" href="/forums?c=${k}">${v}</a>`).join('')}</nav>
  <div class="meta">${all.length} discussions · ${all.reduce((n,p) => n+p.replies, 0)} replies · ${new Set(all.map(p => p.uid)).size} authors</div>
  <nav class="row">${[['latest','Latest'],['popular','Popular'],['active','Recently active']].map(([k,v]) => `<a class="btn ${k===sort?'red':''}" href="${link({sort:k==='latest'?'':k})}">${v}</a>`).join('')}</nav>
  ${list.slice((page-1)*PER, page*PER).map(card).join('') || '<div class="card">No discussions here yet. Be the first to start one.</div>'}
  <nav class="row">${page>1?`<a class="btn" href="${link({page:page-1})}">← Previous</a>`:''}${page*PER<list.length?`<a class="btn" href="${link({page:page+1})}">Next →</a>`:''}</nav>`;
}

async function thread(id) {
  const ref = doc(db,'fposts',id), snap = await getDoc(ref);
  if (!snap.exists()) { seo('Discussion not found', 'This discussion does not exist.', '', false); app.innerHTML = '<h1>Discussion not found</h1><a href="/forums">Back to forums</a>'; return; }
  const p = {id, ...snap.data()};
  const replies = (await rows(collection(db,'freplies'), where('postId','==',id))).sort((a,b) => a.createdAt.seconds - b.createdAt.seconds);
  const liked = user && (await getDoc(doc(db,'fposts',id,'likes',user.uid))).exists();
  const author = o => ({'@type':'Person', name:o.name, url:`${SITE}/forums?u=${o.uid}`});
  seo(`${p.title} | Muhammad Aashir Abbas Forums`, p.body.replace(/\s+/g,' ').slice(0,155), `/forums?t=${id}`, true, {
    '@context':'https://schema.org', '@type':'DiscussionForumPosting', headline:p.title, text:p.body, url:`${SITE}/forums?t=${id}`,
    author:author(p), datePublished:iso(p.createdAt), ...(p.updatedAt && {dateModified:iso(p.updatedAt)}),
    interactionStatistic:[{'@type':'InteractionCounter', interactionType:'https://schema.org/LikeAction', userInteractionCount:p.likes},
      {'@type':'InteractionCounter', interactionType:'https://schema.org/CommentAction', userInteractionCount:replies.length}],
    comment:replies.map(r => ({'@type':'Comment', text:r.body, author:author(r), datePublished:iso(r.createdAt), url:`${SITE}/forums?t=${id}#r-${r.id}`, ...(r.updatedAt && {dateModified:iso(r.updatedAt)})}))
  });
  const tools = (o, type) => `<div class="row">${mine(o)?`<button data-a="edit" data-k="${type}" data-id="${o.id}">Edit</button><button data-a="del" data-k="${type}" data-id="${o.id}">Delete</button>`:''}${user?`<button data-a="report" data-k="${type}" data-id="${o.id}">Report</button>`:''}</div>`;
  const byline = o => `<div class="meta">${who(o)} · ${date(o.createdAt)}${o.updatedAt?' · updated '+date(o.updatedAt):''}</div>`;
  app.innerHTML = `<a href="/forums?c=${esc(p.cat)}">← ${esc(CATS[p.cat])}</a><article class="card" id="post"><h1>${esc(p.title)}</h1>${byline(p)}<div class="text" data-body>${esc(p.body)}</div>
  <div class="row"><button data-a="like" class="${liked?'red':''}">♥ ${p.likes}</button><button data-a="share">Share link</button></div>${tools(p,'post')}</article>
  <h2>${replies.length} replies</h2>${replies.map(r => `<article class="card" id="r-${r.id}">${byline(r)}<div class="text" data-body>${esc(r.body)}</div>${tools(r,'reply')}</article>`).join('')}
  ${user ? '<form id="reply"><textarea name="body" rows="4" placeholder="Write a reply" aria-label="Reply" required></textarea><button class="red">Post reply</button></form>' : `<a class="btn red" href="/forums?login=1&next=${encodeURIComponent('?t='+id)}">Log in to reply</a>`}`;
  onSubmit('reply', async f => {
    const r = doc(collection(db,'freplies')), b = writeBatch(db);
    b.set(r, {postId:id, uid:user.uid, name:myName(), body:clean(f.body,2,5000), createdAt:serverTimestamp()});
    b.update(ref, {replies:increment(1), activeAt:serverTimestamp(), lastReply:r.id}); stamp(b);
    await b.commit(); location.reload();
  });
  app.onclick = async e => {
    const t = e.target.closest('[data-a]'); if (!t) return;
    const {a, k, id:target} = t.dataset, item = k === 'post' ? p : replies.find(r => r.id === target);
    try {
      if (a === 'share') { navigator.share ? await navigator.share({title:p.title, url:location.href}) : (await navigator.clipboard.writeText(location.href), t.textContent = 'Link copied'); }
      else if (a === 'like') {
        if (!user) return go(`/forums?login=1&next=${encodeURIComponent('?t='+id)}`);
        t.disabled = true;
        const l = doc(db,'fposts',id,'likes',user.uid), b = writeBatch(db);
        liked ? b.delete(l) : b.set(l, {at:serverTimestamp()});
        b.update(ref, {likes:increment(liked?-1:1)}); await b.commit(); location.reload();
      } else if (a === 'report') {
        const reason = prompt('Why are you reporting this?'); if (!reason?.trim()) return;
        await setDoc(doc(db,'freports',`${target}_${user.uid}`), {postId:id, target, uid:user.uid, reason:reason.trim().slice(0,500), createdAt:serverTimestamp()});
        t.textContent = 'Reported';
      } else if (a === 'del') {
        if (!confirm('Delete this permanently?')) return;
        if (k === 'post') { await deleteDoc(ref); return go('/forums'); }
        const b = writeBatch(db); b.delete(doc(db,'freplies',target)); b.update(ref, {replies:increment(-1), lastReply:target}); await b.commit(); location.reload();
      } else if (a === 'edit') {
        const box = t.closest('article');
        box.innerHTML = `<form id="edit">${k==='post'?`<input name="title" value="${esc(p.title)}" aria-label="Title"><select name="cat" aria-label="Category">${catOptions(p.cat)}</select>`:''}<textarea name="body" rows="8" aria-label="Text">${esc(item.body)}</textarea><button class="red">Save</button> <a class="btn" href="">Cancel</a></form>`;
        onSubmit('edit', async f => {
          const d = k === 'post' ? {title:clean(f.title,8,150), cat:f.cat, body:clean(f.body,20,10000)} : {body:clean(f.body,2,5000)};
          const b = writeBatch(db); b.update(k==='post'?ref:doc(db,'freplies',target), {...d, updatedAt:serverTimestamp()}); await b.commit(); location.reload();
        });
      }
    } catch (err) { if (err.name !== 'AbortError') fail(err); t.disabled = false; }
  };
}

function create() {
  if (!user) return login('?new=1');
  seo('New discussion | Muhammad Aashir Abbas Forums', 'Start a discussion.', '', false);
  app.innerHTML = `<h1>New discussion</h1><form id="new"><input name="title" placeholder="Title (8-150 characters)" aria-label="Title" required maxlength="150"><select name="cat" aria-label="Category">${catOptions('general')}</select><textarea name="body" rows="10" placeholder="Describe it in detail (at least 20 characters)" aria-label="Description" required></textarea><button class="red">Publish</button></form>`;
  onSubmit('new', async f => {
    const r = doc(collection(db,'fposts')), b = writeBatch(db);
    b.set(r, {uid:user.uid, name:myName(), title:clean(f.title,8,150), cat:f.cat, body:clean(f.body,20,10000), createdAt:serverTimestamp(), activeAt:serverTimestamp(), likes:0, replies:0});
    stamp(b); await b.commit(); go('/forums?t='+r.id);
  });
}

function login(next = q.get('next') || '') {
  seo('Log in | Muhammad Aashir Abbas Forums', 'Log in or register.', '', false);
  const done = () => go('/forums' + (next.startsWith('?') ? next : ''));
  app.innerHTML = `<h1>Log in or register</h1><button id="google" class="red">Continue with Google</button>
  <form id="auth"><input name="name" placeholder="Display name (only to register)" aria-label="Display name" maxlength="40"><input name="email" type="email" placeholder="Email" aria-label="Email" required><input name="password" type="password" placeholder="Password (6+ characters)" aria-label="Password" required minlength="6"><button class="red">Log in / Register</button></form><button id="reset">Forgot password</button>`;
  document.getElementById('google').onclick = e => {
    const b = e.currentTarget; b.disabled = true; msg.textContent = ''; // one popup at a time
    signInWithPopup(auth, new GoogleAuthProvider()).then(done, err => { b.disabled = false; fail(err); });
  };
  document.getElementById('reset').onclick = () => { const e = document.querySelector('[name=email]').value; e ? sendPasswordResetEmail(auth, e).then(() => msg.textContent = 'Reset email sent.', fail) : msg.textContent = 'Enter your email first.'; };
  onSubmit('auth', async f => {
    const name = f.name.trim();
    if (name) { const c = await createUserWithEmailAndPassword(auth, f.email, f.password); await updateProfile(c.user, {displayName:name}); }
    else await signInWithEmailAndPassword(auth, f.email, f.password);
    done();
  });
}

async function profile(uid) {
  const u = (await getDoc(doc(db,'fusers',uid))).data() || {}, own = user?.uid === uid;
  const mineP = (await posts()).filter(p => p.uid === uid);
  const mineR = (await rows(collection(db,'freplies'), where('uid','==',uid))).sort((a,b) => b.createdAt.seconds - a.createdAt.seconds);
  const name = u.name || (own && user.displayName) || 'Member';
  seo(`${name} | Muhammad Aashir Abbas Forums`, `Discussions and replies by ${name}.`, `/forums?u=${uid}`, mineP.length > 0,
    mineP.length ? {'@context':'https://schema.org', '@type':'ProfilePage', mainEntity:{'@type':'Person', name, identifier:uid, url:`${SITE}/forums?u=${uid}`, ...(u.bio && {description:u.bio})}} : null);
  app.innerHTML = `<h1>${esc(name)}</h1><p class="text">${esc(u.bio)}</p>
  ${own ? `<form id="prof" class="card"><input name="name" value="${esc(name)}" aria-label="Display name" required maxlength="40"><textarea name="bio" aria-label="Bio" maxlength="300" placeholder="Short bio">${esc(u.bio)}</textarea><button class="red">Save profile</button></form>` : ''}
  <h2>Discussions (${mineP.length})</h2>${mineP.map(card).join('') || '<p>None yet.</p>'}
  <h2>Replies (${mineR.length})</h2>${mineR.map(r => `<div class="card"><a href="/forums?t=${r.postId}#r-${r.id}">${esc(r.body.slice(0,120))}</a></div>`).join('') || '<p>None yet.</p>'}`;
  onSubmit('prof', async f => {
    const n = clean(f.name,2,40);
    await setDoc(doc(db,'fusers',uid), {name:n, bio:f.bio.trim()}, {merge:true});
    await updateProfile(user, {displayName:n}); location.reload();
  });
}

async function reports() {
  seo('Moderation', 'Moderation queue.', '', false);
  if (user?.uid !== ADMIN_UID) return app.innerHTML = '<h1>Admins only</h1>';
  const list = await rows(collection(db,'freports'));
  app.innerHTML = '<h1>Reports</h1>' + (list.map(r => `<div class="card">${esc(r.reason)}<div class="row"><a class="btn" href="/forums?t=${esc(r.postId)}#r-${esc(r.target)}">Open</a><button data-id="${esc(r.id)}">Dismiss</button></div></div>`).join('') || '<p>No reports.</p>');
  app.onclick = e => { const id = e.target.dataset.id; if (id) deleteDoc(doc(db,'freports',id)).then(() => location.reload(), fail); };
}

let started = false;
onAuthStateChanged(auth, async u => {
  if (started) return; started = true; user = u;
  const bar = document.getElementById('userbar');
  bar.innerHTML = u ? `<a href="/forums?u=${u.uid}">My profile</a> ${u.uid===ADMIN_UID?'<a href="/forums?mod=1">Reports</a> ':''}<button id="out">Log out</button>` : '<a class="btn" href="/forums?login=1">Log in / Register</a>';
  if (u) document.getElementById('out').onclick = () => signOut(auth).then(() => go('/forums'));
  try {
    if (q.get('t')) await thread(q.get('t'));
    else if (q.get('u')) await profile(q.get('u'));
    else if (q.has('new')) create();
    else if (q.has('login')) login();
    else if (q.has('mod')) await reports();
    else await home();
    if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
  } catch (e) { app.innerHTML = '<h1>Muhammad Aashir Abbas Forums</h1><p>Could not load. Please refresh.</p>'; fail(e); }
});
