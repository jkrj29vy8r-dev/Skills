/* =========================================================
   Motor de scene pentru episoade „ca la Gus”:
   fiecare replică construiește scena din elemente desenate
   special (pop, alunecare, ștampilă, fantomă, mișcare),
   plus widget-uri care rămân pe ecran (lista de escaladare).
   Se încarcă după scriptul principal din index.html.
   ========================================================= */
const EPISODES = {};
let LAST_EP = null;
const SCENE = { els: [], t: 0, addT: 0, sfxBudget: 2 };

/* ---------- înregistrare episod: devine preset + script DSL ---------- */
function registerEpisode(key, EP) {
  EP.key = key; EPISODES[key] = EP; LAST_EP = key;
  PRESETS[key] = epToDSL(EP);
  const sel = document.getElementById('preset');
  if (sel && ![...sel.options].some(o => o.value === key)) { const o = document.createElement('option'); o.value = o.textContent = key; sel.prepend(o); }
}
function epToDSL(EP) {
  const L = [`# ${EP.title}`, `!episod ${EP.key}`, `!serie ${EP.serie.join(' | ')}`];
  EP.beats.forEach((b, i) => {
    L.push(`@scena ${i}`);
    if (b.sticker) L.push(`+eticheta ${b.sticker}`);
    L.push(`[${b.e || 'normal'}] ${b.say}`);
  });
  return L.join('\n');
}
const B = (e, say, fn, extra) => ({ e, say, do: fn, ...(extra || {}) });

function runBeat(i, t) {
  const ep = S.ep || S.preview, EP = ep && EPISODES[ep.scene]; if (!EP) return;
  const b = EP.beats[i]; if (!b) return;
  if (i === 0) SCENE.els = [];
  SCENE.t = t; SCENE.addT = i === 0 && !EP.animIntro ? t - 5 : t; SCENE.sfxBudget = 2;
  if (b.do) b.do(sc, t);
}

/* ---------- API pentru scene ---------- */
function dimOf(e, t) { return lerp(e.dim[0], e.dim[1], clamp((t - e.dim[2]) / .3, 0, 1)); }
const AUTO_SFX = { pop: 'pop', slideL: 'whoosh', slideR: 'whoosh', drop: 'pop', stamp: 'stamp', grow: 'pop' };
const sc = {
  add(id, type, o = {}) {
    const old = sc.get(id); if (old) old.out = SCENE.t;
    const e = { id, type, o, x: o.x ?? 540, y: o.y ?? 600, s: o.s ?? 1, r: o.r ?? 0, z: o.z ?? 0, t0: SCENE.addT + (o.delay || 0), inA: o.in || 'pop', out: null, dim: [0, 0, 0], tw: null, ch: {} };
    SCENE.els.push(e);
    const snd = o.sfx !== undefined ? o.sfx : AUTO_SFX[e.inA];
    if (snd && PB && actx && SCENE.addT === SCENE.t && (o.sfx || opts.sfxAuto) && SCENE.sfxBudget-- > 0) {
      const at = aNow() + (o.delay || 0); if (SFX[snd]) SFX[snd](at);
    }
    if (e.inA === 'stamp' && PB && SCENE.addT === SCENE.t) { spawnPuff(e.x, e.y); S.shake = Math.max(S.shake, .25); }
    return e;
  },
  get(id) { return SCENE.els.find(e => e.id === id && e.out === null); },
  clear(...keep) { for (const e of SCENE.els) if (e.out === null && !keep.includes(e.id) && !e.o.hud) e.out = SCENE.t; },
  out(...ids) { for (const id of ids) { const e = sc.get(id); if (e) e.out = SCENE.t; } },
  dim(id, v = 1) { const e = sc.get(id); if (e) e.dim = [dimOf(e, SCENE.t), v, SCENE.t]; },
  move(id, to, d = .45) { const e = sc.get(id); if (e) { const c = posOf(e, SCENE.t); e.x = c.x; e.y = c.y; e.s = c.s; e.r = c.r; e.tw = { f: c, to, t0: SCENE.t, d }; } },
  set(id, props) { const e = sc.get(id); if (e) { for (const k in props) e.ch[k] = SCENE.t; Object.assign(e.o, props); } },
  shake(v = .6) { S.shake = Math.max(S.shake, v); },
  fx(name) { fire(name); },
};
function posOf(e, t) {
  if (!e.tw) return { x: e.x, y: e.y, s: e.s, r: e.r };
  const k = easeInOut(clamp((t - e.tw.t0) / e.tw.d, 0, 1)), f = e.tw.f, to = e.tw.to;
  return { x: lerp(f.x, to.x ?? f.x, k), y: lerp(f.y, to.y ?? f.y, k), s: lerp(f.s, to.s ?? f.s, k), r: lerp(f.r, to.r ?? f.r, k) };
}
function drawScene(t) {
  SCENE.els = SCENE.els.filter(e => e.out === null || t - e.out < .35);
  for (const e of [...SCENE.els].sort((a, b) => a.z - b.z)) {
    const p = posOf(e, t), a = t - e.t0; if (a < 0) continue;
    const ka = clamp(a / .38, 0, 1);
    let alpha = 1, dx = 0, dy = 0, k = 1;
    switch (e.inA) {
      case 'pop': k = .3 + .7 * easeOutBack(ka); alpha = clamp(a * 8, 0, 1); break;
      case 'drop': dy = -420 * (1 - easeOutBack(ka)); alpha = clamp(a * 8, 0, 1); break;
      case 'slideL': dx = -1000 * (1 - easeOut(ka)); break;
      case 'slideR': dx = 1000 * (1 - easeOut(ka)); break;
      case 'grow': k = easeOutBack(ka); break;
      case 'fade': alpha = ka; break;
      case 'stamp': k = lerp(2.4, 1, easeOut(clamp(a / .2, 0, 1))); alpha = clamp(a * 10, 0, 1); break;
    }
    if (e.out !== null) { const ko = clamp((t - e.out) / .3, 0, 1); alpha *= 1 - ko; k *= 1 - .25 * ko; }
    alpha *= 1 - .72 * dimOf(e, t);
    if (alpha <= .01) continue;
    ctx.save(); ctx.globalAlpha = alpha; ctx.translate(p.x + dx, p.y + dy); ctx.rotate(p.r); ctx.scale(p.s * k, p.s * k);
    (E[e.type] || E.emoji)(e, a, t);
    ctx.restore();
  }
}

/* ---------- utilitare de desen ---------- */
const stroke8 = (fill, lw = 8) => fillStroke(fill, lw, OUT);
function flagCanvas(kind) {
  flagCanvas.c = flagCanvas.c || {};
  if (flagCanvas.c[kind]) return flagCanvas.c[kind];
  const c = document.createElement('canvas'); c.width = 300; c.height = 190; const g = c.getContext('2d');
  if (kind === 'us') {
    for (let i = 0; i < 13; i++) { g.fillStyle = i % 2 ? '#fff' : '#c8102e'; g.fillRect(0, i * 190 / 13, 300, 190 / 13 + 1); }
    g.fillStyle = '#1b3a8a'; g.fillRect(0, 0, 130, 102); g.fillStyle = '#fff';
    for (let r = 0; r < 5; r++) for (let q = 0; q < 6; q++) { g.beginPath(); g.arc(12 + q * 21 + (r % 2) * 8, 12 + r * 19, 4, 0, TAU); g.fill(); }
  } else if (kind === 'uk') {
    g.fillStyle = '#1b3a8a'; g.fillRect(0, 0, 300, 190);
    g.lineWidth = 38; g.strokeStyle = '#fff'; g.beginPath(); g.moveTo(0, 0); g.lineTo(300, 190); g.moveTo(300, 0); g.lineTo(0, 190); g.stroke();
    g.lineWidth = 13; g.strokeStyle = '#c8102e'; g.stroke();
    g.fillStyle = '#fff'; g.fillRect(120, 0, 60, 190); g.fillRect(0, 65, 300, 60);
    g.fillStyle = '#c8102e'; g.fillRect(132, 0, 36, 190); g.fillRect(0, 77, 300, 36);
  } else if (kind === 'fr') {
    ['#1d3f99', '#fff', '#e5484d'].forEach((col, i) => { g.fillStyle = col; g.fillRect(i * 100, 0, 101, 190); });
  } else if (kind === 'ar') {
    ['#74acdf', '#fff', '#74acdf'].forEach((col, i) => { g.fillStyle = col; g.fillRect(0, i * 190 / 3, 300, 190 / 3 + 1); });
    g.fillStyle = '#f6b40e'; g.beginPath(); g.arc(150, 95, 20, 0, TAU); g.fill(); g.strokeStyle = '#f6b40e'; g.lineWidth = 4; for (let i = 0; i < 16; i++) { const q = i / 16 * TAU; g.beginPath(); g.moveTo(150 + Math.cos(q) * 22, 95 + Math.sin(q) * 22); g.lineTo(150 + Math.cos(q) * 30, 95 + Math.sin(q) * 30); g.stroke(); }
  } else if (kind === 'jp') {
    g.fillStyle = '#fff'; g.fillRect(0, 0, 300, 190); g.fillStyle = '#bc002d'; g.beginPath(); g.arc(150, 95, 57, 0, TAU); g.fill();
  } else if (kind === 'ph') {
    g.fillStyle = '#0038a8'; g.fillRect(0, 0, 300, 95); g.fillStyle = '#ce1126'; g.fillRect(0, 95, 300, 95); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(0, 0); g.lineTo(165, 95); g.lineTo(0, 190); g.closePath(); g.fill(); g.fillStyle = '#fcd116'; g.beginPath(); g.arc(55, 95, 18, 0, TAU); g.fill();
  } else if (kind === 'ru') {
    ['#fff', '#1d48a8', '#d52b1e'].forEach((col, i) => { g.fillStyle = col; g.fillRect(0, i * 190 / 3, 300, 190 / 3 + 1); });
  } else if (kind === 'red') {
    g.fillStyle = '#cc1f1f'; g.fillRect(0, 0, 300, 190);
  } else if (kind === 'de') {
    ['#1d1d1d', '#fff', '#d0021b'].forEach((col, i) => { g.fillStyle = col; g.fillRect(0, i * 190 / 3, 300, 190 / 3 + 1); });
  } else {
    ['#002b7f', '#fcd116', '#ce1126'].forEach((col, i) => { g.fillStyle = col; g.fillRect(i * 100, 0, 101, 190); });
  }
  return (flagCanvas.c[kind] = c);
}
function drawPig(mode, t, walk) {
  const angel = mode === 'angel', dead = mode === 'dead';
  ctx.save();
  if (dead) { ctx.translate(0, -40); ctx.rotate(Math.PI); ctx.translate(0, 40); }
  if (angel) for (const s of [-1, 1]) { ctx.save(); ctx.translate(-40, -110); ctx.rotate(s * (.5 + Math.sin(t * 6) * .25) - .2); ell(0, -70, 60, 110); stroke8('#fff', 7); ctx.restore(); }
  const legs = [-140, -65, 55, 125];
  legs.forEach((x, i) => { ctx.save(); ctx.translate(x, 50); if (walk) ctx.rotate(Math.sin(t * 14 + i * Math.PI) * .35); rr(-22, 0, 44, 90, 14); stroke8('#f48fb1', 7); ctx.restore(); });
  ctx.beginPath(); for (let k = 0; k <= 30; k++) { const g = k * .38, r = 4 + k * .9, x = -222 - Math.cos(g) * r, y = -30 - Math.sin(g) * r; k ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.lineWidth = 9; ctx.strokeStyle = OUT; ctx.stroke();
  ell(-25, 0, 205, 135); stroke8('#f7a8c0', 9);
  ctx.save(); ctx.translate(150, -40); ctx.rotate(angel ? -.08 : walk ? Math.sin(t * 7) * .05 : .05);
  for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 55 - 30, -80); ctx.lineTo(s * 70, -150); ctx.lineTo(s * 55 + 30, -78); ctx.closePath(); stroke8('#f48fb1', 7); }
  circ(0, 0, 112); stroke8('#f7a8c0', 9);
  ell(86, 22, 52, 40); stroke8('#f48fb1', 8);
  ctx.fillStyle = '#7a2c45'; ell(72, 22, 9, 14); ctx.fill(); ell(100, 22, 9, 14); ctx.fill();
  ctx.fillStyle = 'rgba(255,105,130,.45)'; ell(-20, 45, 26, 16); ctx.fill();
  ctx.strokeStyle = OUT; ctx.lineWidth = 8;
  if (dead) { for (const x of [-30, 30]) { seg(x - 14, -39, x + 14, -11); seg(x + 14, -39, x - 14, -11); } ctx.fillStyle = '#e8798f'; rr(40, 50, 22, 34, 10); ctx.fill(); ctx.stroke(); }
  else if (angel) { for (const x of [-30, 30]) { ctx.beginPath(); ctx.arc(x, -20, 18, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke(); } }
  else { for (const x of [-30, 30]) { ctx.fillStyle = OUT; circ(x, -25, 13); ctx.fill(); ctx.fillStyle = '#fff'; circ(x - 4, -29, 4.5); ctx.fill(); } }
  if (angel) { ctx.lineWidth = 20; ell(0, -150, 75, 20); ctx.stroke(); ctx.strokeStyle = YEL; ctx.lineWidth = 12; ell(0, -150, 75, 20); ctx.stroke(); }
  ctx.restore(); ctx.restore();
}
function potato(x, y, r) { ctx.save(); ctx.translate(x, y); ctx.rotate(x * .01); ell(0, 0, r * 1.25, r); stroke8('#c9965a', 6); ctx.fillStyle = '#8a6136'; for (const [a, b] of [[-r * .5, -r * .2], [r * .3, r * .3], [r * .5, -r * .35]]) { circ(a, b, r * .1); ctx.fill(); } ctx.restore(); }
const PERSON = {
  farmer: { coat: '#d9534f', pants: '#3d6fb6', hat: 'straw', hair: '#6b4226', beard: 1 },
  worker: { coat: '#7a5a3a', pants: '#4a4a4a', hat: 'cap', hair: '#8a3b1d', must: 'small' },
  admiral: { coat: '#1f2f5c', pants: '#f4f1ea', hat: 'bicorne', hair: '#d8d8d8', gold: 1, side: 1 },
  kaiser: { coat: '#5f6f86', pants: '#2b2f3a', hat: 'pickel', hair: '#b9b9b9', must: 'kaiser', gold: 1, medals: 1 },
  governor: { coat: '#262626', pants: '#3a3a3a', hat: 'top', hair: '#9a9a9a', must: 'small' },
  napoleon: { coat: '#24386e', pants: '#f4f1ea', hat: 'bicorne', hair: '#5a3a24', gold: 1, vest: 1 },
  major: { coat: '#8a7a4a', pants: '#6f6340', hat: 'slouch', hair: '#6b4226', must: 'small', medals: 1 },
  aussie: { coat: '#c97b3c', pants: '#4a5f7a', hat: 'straw', hair: '#8a5a2a', beard: 1 },
  popper: { coat: '#3e4a5c', pants: '#2b2f3a', hat: 'kepi', hair: '#2a1a14', must: 'big', gold: 1 },
  poenaru: { coat: '#2f3e5c', pants: '#3a3a3a', hat: 'none', hair: '#4a2a1a', must: 'small', collar: 1, side: 1 },
  tudor: { coat: '#8a2a2a', pants: '#f2efe9', hat: 'cusma', hair: '#2a1a14', must: 'long', gold: 1 },
  onoda: { coat: '#7d7a4a', pants: '#6b6840', hat: 'jcap', hair: '#1d1d1d' },
  librar: { coat: '#6b5a4a', pants: '#3a3a3a', hat: 'none', hair: '#9a9a9a', glasses: 1 },
  suzuki: { coat: '#e07a3a', pants: '#3d5a8a', hat: 'cap', hair: '#1d1d1d', pack: 1 },
  count: { coat: '#1a1a1a', pants: '#1a1a1a', hat: 'widow', hair: '#111', cape: 1, fangs: 1, skin: '#e6e1ef' },
  vlad: { coat: '#7a1f2a', pants: '#3a2a20', hat: 'vlad', hair: '#2a1a14', must: 'long', longhair: 1, gold: 1 },
  stoker: { coat: '#3a3a3a', pants: '#2b2b2b', hat: 'none', hair: '#a0612e', beard: 2 },
  queen: { coat: '#efe4f7', pants: '#efe4f7', hat: 'none', hair: '#7a4a2a', dress: 1, gold: 1 },
  paznic: { coat: '#2f4f7a', pants: '#2b2f3a', hat: 'cap', hair: '#4a3a2a', must: 'small' },
  coanda: { coat: '#2b2f3a', pants: '#2b2f3a', hat: 'goggles', hair: '#1d1410', must: 'small', collar: 1 },
  vuia: { coat: '#4a3a2e', pants: '#2b2b2b', hat: 'none', hair: '#3a2a1e', must: 'small', beard: 1, collar: 1 },
  lenin: { coat: '#2b2b2b', pants: '#2b2b2b', hat: 'flat', hair: '#a0612e', goatee: 1 },
  young: { coat: '#5a4a6e', pants: '#2b2f3a', hat: 'none', hair: '#2a1a14', must: 'small' },
};
function drawPerson(o, t) {
  const P = PERSON[o.kind] || PERSON.farmer, mood = o.mood || 'normal', talk = o.talk ? Math.abs(Math.sin(t * 13)) : 0;
  const bob = Math.sin(t * 2.2 + (o.x || 0)) * 3, SK = P.skin || SKIN;
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (P.pack) { rr(-110, -300, 220, 150, 30); stroke8('#3f6b3a', 7); }
  if (P.cape) { const fl = Math.sin(t * 2.5) * 10; ctx.beginPath(); ctx.moveTo(-70, -300); ctx.quadraticCurveTo(-200 - fl, -120, -190 - fl, 0); ctx.lineTo(190 + fl, 0); ctx.quadraticCurveTo(200 + fl, -120, 70, -300); ctx.closePath(); stroke8('#141414', 8); ctx.beginPath(); ctx.moveTo(-60, -280); ctx.quadraticCurveTo(-160 - fl, -120, -150 - fl, -14); ctx.lineTo(150 + fl, -14); ctx.quadraticCurveTo(160 + fl, -120, 60, -280); ctx.closePath(); ctx.fillStyle = '#9b111e'; ctx.fill(); }
  if (P.dress) { ctx.beginPath(); ctx.moveTo(-70, -200); ctx.lineTo(70, -200); ctx.lineTo(130, -6); ctx.lineTo(-130, -6); ctx.closePath(); stroke8(P.coat, 8); ctx.fillStyle = '#c9a0dc'; ctx.fillRect(-126, -40, 252, 14); }
  else for (const s of [-1, 1]) { rr(s * 26 - 18, -150, 36, 140, 14); stroke8(P.pants, 7); ell(s * 30, -8, 34, 16); stroke8('#2b2020', 6); }
  ctx.translate(0, bob);
  rr(-72, -300, 144, 165, 34); stroke8(P.coat, 8);
  if (o.kind === 'farmer') { rr(-48, -250, 96, 115, 10); stroke8(P.pants, 6); ctx.strokeStyle = OUT; ctx.lineWidth = 6; seg(-40, -250, -55, -296); seg(40, -250, 55, -296); ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 4; for (let x = -60; x <= 60; x += 24) seg(x, -296, x, -255); }
  if (P.vest) { ctx.beginPath(); ctx.moveTo(-34, -298); ctx.lineTo(34, -298); ctx.lineTo(30, -140); ctx.lineTo(-30, -140); ctx.closePath(); stroke8('#f4f1ea', 5); }
  if (P.gold) { ctx.fillStyle = '#e0b13a'; for (const s of [-1, 1]) { rr(s * 72 - 26, -306, 52, 18, 6); ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 4; ctx.stroke(); } ctx.fillStyle = '#e0b13a'; for (let y = -270; y < -150; y += 28) { circ(-14, y, 6); ctx.fill(); circ(14, y, 6); ctx.fill(); } }
  if (P.medals) { for (const [x, c] of [[-40, '#d0021b'], [-22, '#3d8bfd'], [-4, '#e0b13a']]) { ctx.fillStyle = c; ctx.fillRect(x, -268, 14, 20); ctx.fillStyle = '#e0b13a'; circ(x + 7, -240, 8); ctx.fill(); } }
  const pose = o.pose || 'rest';
  const H = { hand: [[-88, -160], [18, -235]], rest: [[-88, -160], [88, -160]], point: [[-88, -160], [112, -330]], shrug: [[-140, -235], [140, -235]], hips: [[-76, -185], [76, -185]], stop: [[-88, -160], [150, -270]], wave: [[-88, -160], [120, -330 + Math.sin(t * 10) * 18]] }[pose];
  const EL = { hand: [[-92, -220], [96, -210]], rest: [[-92, -220], [92, -220]], point: [[-92, -220], [118, -250]], shrug: [[-120, -200], [120, -200]], hips: [[-120, -225], [120, -225]], stop: [[-92, -220], [120, -240]], wave: [[-92, -220], [125, -250]] }[pose];
  for (const i of [0, 1]) {
    const sx = i ? 66 : -66;
    ctx.strokeStyle = OUT; ctx.lineWidth = 40; ctx.beginPath(); ctx.moveTo(sx, -282); ctx.lineTo(EL[i][0], EL[i][1]); ctx.lineTo(H[i][0], H[i][1]); ctx.stroke();
    ctx.strokeStyle = P.coat; ctx.lineWidth = 28; ctx.stroke();
    circ(H[i][0], H[i][1], 20); stroke8(o.kind === 'admiral' ? '#fff' : SK, 6);
    if (pose === 'point' && i) { rr(H[i][0] - 7, H[i][1] - 50, 14, 40, 7); stroke8(SK, 5); }
  }
  const hy = -362;
  if (P.cape) for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 40, -300); ctx.lineTo(s * 120, hy - 40); ctx.lineTo(s * 70, -300); ctx.closePath(); stroke8('#9b111e', 6); }
  if (P.longhair) { ctx.fillStyle = P.hair; for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(s * 62, hy + 30, 26, 80, s * .15, 0, TAU); ctx.fill(); } }
  ell(0, hy + 8, 70, 74); stroke8(SK, 8);
  if (P.side) { ctx.fillStyle = P.hair; for (const s of [-1, 1]) { rr(s * 62 - 9, hy - 10, 18, 50, 8); ctx.fill(); } }
  ctx.fillStyle = 'rgba(255,105,130,.35)'; for (const s of [-1, 1]) { ell(s * 38, hy + 30, 14, 9); ctx.fill(); }
  ctx.strokeStyle = OUT; ctx.lineWidth = 6;
  const br = mood === 'angry' ? 1 : mood === 'shock' ? -1 : 0;
  for (const s of [-1, 1]) {
    if (mood === 'shock') { ctx.fillStyle = '#fff'; circ(s * 24, hy, 13); ctx.fill(); ctx.stroke(); ctx.fillStyle = OUT; circ(s * 24, hy, 5); ctx.fill(); }
    else { ctx.fillStyle = OUT; circ(s * 24, hy, 7); ctx.fill(); }
    ctx.beginPath(); ctx.moveTo(s * 12, hy - 24 + br * 8); ctx.lineTo(s * 38, hy - 28 - br * 6 - (mood === 'shock' ? 8 : 0)); ctx.stroke();
  }
  if (P.must === 'kaiser') { ctx.lineWidth = 11; for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(0, hy + 34); ctx.quadraticCurveTo(s * 40, hy + 46, s * 66, hy + 24); ctx.quadraticCurveTo(s * 80, hy + 12, s * 74, hy - 2); ctx.stroke(); } }
  else if (P.must === 'big') { ctx.fillStyle = P.hair; for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(0, hy + 30); ctx.quadraticCurveTo(s * 34, hy + 22, s * 58, hy + 40); ctx.quadraticCurveTo(s * 30, hy + 50, 0, hy + 40); ctx.closePath(); ctx.fill(); } }
  else if (P.must === 'long') { ctx.strokeStyle = P.hair; ctx.lineWidth = 13; for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(0, hy + 34); ctx.quadraticCurveTo(s * 46, hy + 30, s * 58, hy + 96); ctx.stroke(); } ctx.strokeStyle = OUT; ctx.lineWidth = 6; }
  else if (P.must === 'small') { ctx.fillStyle = P.hair; ell(0, hy + 36, 26, 9); ctx.fill(); }
  if (P.goatee) { ctx.fillStyle = P.hair; ctx.beginPath(); ctx.moveTo(-34, hy + 40); ctx.quadraticCurveTo(0, hy + 66, 34, hy + 40); ctx.lineTo(0, hy + 100); ctx.closePath(); ctx.fill(); ell(0, hy + 34, 30, 8); ctx.fill(); }
  if (P.beard === 2) { ctx.fillStyle = P.hair; ctx.beginPath(); ctx.moveTo(-66, hy + 10); ctx.quadraticCurveTo(-70, hy + 100, 0, hy + 112); ctx.quadraticCurveTo(70, hy + 100, 66, hy + 10); ctx.quadraticCurveTo(40, hy + 60, 0, hy + 62); ctx.quadraticCurveTo(-40, hy + 60, -66, hy + 10); ctx.fill(); }
  else if (P.beard) { ctx.fillStyle = 'rgba(107,66,38,.35)'; ell(0, hy + 56, 46, 22); ctx.fill(); }
  ctx.strokeStyle = OUT; ctx.lineWidth = 6;
  if (talk > .15 || mood === 'shock') { ell(0, hy + 50, 13, 6 + 10 * Math.max(talk, mood === 'shock' ? .9 : 0)); stroke8('#5a1426', 5); }
  else { ctx.beginPath(); const c = mood === 'angry' ? -8 : mood === 'smug' ? 6 : 8; ctx.moveTo(-16, hy + 48); ctx.quadraticCurveTo(0, hy + 48 + c, 16, hy + 48); ctx.stroke(); }
  if (P.glasses) { ctx.strokeStyle = OUT; ctx.lineWidth = 5; for (const s of [-1, 1]) { circ(s * 24, hy, 18); ctx.stroke(); } seg(-6, hy, 6, hy); }
  if (P.collar) { ctx.fillStyle = '#fff'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 8, -300); ctx.lineTo(s * 44, -318); ctx.lineTo(s * 30, -286); ctx.closePath(); ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 4; ctx.stroke(); } }
  if (P.fangs) { ctx.fillStyle = '#fff'; ctx.strokeStyle = OUT; ctx.lineWidth = 3; for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 9 - 5, hy + 50); ctx.lineTo(s * 9 + 5, hy + 50); ctx.lineTo(s * 9, hy + 66); ctx.closePath(); ctx.fill(); ctx.stroke(); } ctx.lineWidth = 6; }
  if (P.hat === 'straw') { ell(0, hy - 52, 112, 22); stroke8('#e9c46a', 7); rr(-56, hy - 112, 112, 66, 26); stroke8('#e9c46a', 7); ctx.fillStyle = RED; ctx.fillRect(-55, hy - 64, 110, 12); }
  else if (P.hat === 'cap') { ctx.beginPath(); ctx.ellipse(0, hy - 46, 74, 40, 0, Math.PI, TAU); ctx.closePath(); stroke8('#6b6b6b', 7); ell(46, hy - 46, 50, 14); stroke8('#5a5a5a', 6); }
  else if (P.hat === 'bicorne') { ctx.beginPath(); ctx.moveTo(-120, hy - 50); ctx.quadraticCurveTo(0, hy - 170, 120, hy - 50); ctx.quadraticCurveTo(0, hy - 80, -120, hy - 50); ctx.closePath(); stroke8('#1d1d1d', 7); ctx.strokeStyle = '#e0b13a'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-110, hy - 56); ctx.quadraticCurveTo(0, hy - 84, 110, hy - 56); ctx.stroke(); circ(0, hy - 92, 14); stroke8('#c8102e', 4); }
  else if (P.hat === 'pickel') { ctx.beginPath(); ctx.ellipse(0, hy - 40, 76, 58, 0, Math.PI, TAU); ctx.closePath(); stroke8('#1d1d1d', 7); ctx.beginPath(); ctx.moveTo(-12, hy - 96); ctx.lineTo(0, hy - 150); ctx.lineTo(12, hy - 96); ctx.closePath(); stroke8('#e0b13a', 5); circ(0, hy - 62, 18); stroke8('#e0b13a', 4); ctx.fillStyle = '#1d1d1d'; ctx.fillRect(-82, hy - 46, 164, 12); }
  else if (P.hat === 'slouch') { ell(0, hy - 50, 118, 20); stroke8('#9a8a5a', 7); rr(-58, hy - 118, 116, 72, 28); stroke8('#9a8a5a', 7); ctx.fillStyle = '#5a4a2a'; ctx.fillRect(-57, hy - 70, 114, 14); ctx.save(); ctx.translate(-92, hy - 70); ctx.rotate(-1.2); ell(0, 0, 44, 14); stroke8('#9a8a5a', 6); ctx.restore(); }
  else if (P.hat === 'flat') { ctx.beginPath(); ctx.ellipse(0, hy - 44, 76, 38, 0, Math.PI, TAU); ctx.closePath(); stroke8('#3a3a3a', 7); ell(40, hy - 44, 56, 13); stroke8('#2a2a2a', 6); }
  else if (P.hat === 'cusma') { ctx.beginPath(); ctx.moveTo(-66, hy - 40); ctx.quadraticCurveTo(-80, hy - 150, 0, hy - 160); ctx.quadraticCurveTo(80, hy - 150, 66, hy - 40); ctx.closePath(); stroke8('#2a1d16', 7); ctx.strokeStyle = 'rgba(255,255,255,.12)'; ctx.lineWidth = 4; for (let k = -50; k <= 50; k += 20) seg(k, hy - 50, k + 6, hy - 140); }
  else if (P.hat === 'jcap') { ctx.beginPath(); ctx.ellipse(0, hy - 40, 74, 46, 0, Math.PI, TAU); ctx.closePath(); stroke8('#7d7a4a', 7); ell(34, hy - 40, 52, 12); stroke8('#5f5c38', 6); for (const s of [-1, 1]) { rr(s * 70 - 14, hy - 40, 28, 70, 8); stroke8('#7d7a4a', 5); } circ(0, hy - 64, 9); ctx.fillStyle = '#e0b13a'; ctx.fill(); }
  else if (P.hat === 'goggles') { ctx.fillStyle = P.hair; ctx.beginPath(); ctx.ellipse(0, hy - 30, 74, 50, 0, Math.PI, TAU); ctx.fill(); ctx.fillStyle = '#6b4a2a'; ctx.fillRect(-74, hy - 64, 148, 16); for (const s of [-1, 1]) { circ(s * 30, hy - 58, 22); stroke8('#9fd3e6', 5); } }
  else if (P.hat === 'widow') { ctx.fillStyle = P.hair; ctx.beginPath(); ctx.moveTo(-72, hy + 10); ctx.quadraticCurveTo(-80, hy - 80, 0, hy - 74); ctx.quadraticCurveTo(80, hy - 80, 72, hy + 10); ctx.quadraticCurveTo(50, hy - 40, 0, hy - 10); ctx.quadraticCurveTo(-50, hy - 40, -72, hy + 10); ctx.fill(); }
  else if (P.hat === 'vlad') { rr(-66, hy - 140, 132, 96, 30); stroke8('#8e1b2a', 7); ctx.fillStyle = '#e0b13a'; ctx.fillRect(-64, hy - 62, 128, 16); ctx.fillStyle = '#fff'; for (let x = -54; x <= 54; x += 18) { circ(x, hy - 54, 5); ctx.fill(); } circ(20, hy - 110, 16); stroke8('#e0b13a', 4); ctx.save(); ctx.translate(30, hy - 120); ctx.rotate(.5 + Math.sin(t * 3) * .05); ell(0, -50, 16, 60); stroke8('#f2efe9', 4); ctx.restore(); }
  else if (P.hat === 'none') { ctx.fillStyle = P.hair; ctx.beginPath(); ctx.ellipse(0, hy - 30, 72, 46, 0, Math.PI, TAU); ctx.fill(); }
  else if (P.hat === 'kepi') { ctx.beginPath(); ctx.moveTo(-58, hy - 40); ctx.lineTo(-50, hy - 118); ctx.lineTo(50, hy - 118); ctx.lineTo(58, hy - 40); ctx.closePath(); stroke8('#3e4a5c', 7); ctx.fillStyle = '#e0b13a'; ctx.fillRect(-54, hy - 64, 108, 10); ell(30, hy - 40, 52, 13); stroke8('#1d1d1d', 6); circ(0, hy - 90, 11); stroke8('#e0b13a', 4); }
  else if (P.hat === 'top') { rr(-50, hy - 160, 100, 112, 8); stroke8('#1d1d1d', 7); ell(0, hy - 48, 86, 16); stroke8('#1d1d1d', 7); ctx.fillStyle = '#7a1f2a'; ctx.fillRect(-49, hy - 78, 98, 14); }
  if (o.crown) { ctx.save(); ctx.translate(0, hy - 112 + Math.sin(t * 3) * 4); ctx.rotate(-.12); drawCrown(.8); ctx.restore(); }
}
function drawCrown(k = 1) {
  ctx.save(); ctx.scale(k, k); ctx.beginPath(); ctx.moveTo(-80, 0); ctx.lineTo(-90, -90); ctx.lineTo(-45, -45); ctx.lineTo(0, -110); ctx.lineTo(45, -45); ctx.lineTo(90, -90); ctx.lineTo(80, 0); ctx.closePath(); stroke8('#f5c518', 8);
  for (const [x, c] of [[-45, '#e5484d'], [0, '#3d8bfd'], [45, '#2e9d55']]) { circ(x, -18, 12); stroke8(c, 4); } ctx.restore();
}
function drawSoldier(side, t, i) {
  const coat = side === 'uk' ? '#c8102e' : side === 'pp' ? '#4a5568' : '#2f4f9a', bob = Math.abs(Math.sin(t * 9 + i)) * -4;
  ctx.save(); ctx.translate(0, bob); ctx.lineCap = 'round';
  for (const s of [-1, 1]) { rr(s * 10 - 7, -40, 14, 40, 5); stroke8('#2b2f3a', 4); }
  rr(-22, -95, 44, 58, 12); stroke8(coat, 5);
  if (side === 'uk') { ctx.strokeStyle = '#fff'; ctx.lineWidth = 5; seg(-18, -92, 16, -42); seg(18, -92, -16, -42); }
  ctx.strokeStyle = '#6b4226'; ctx.lineWidth = 6; seg(24, -40, 30, -130);
  circ(0, -116, 22); stroke8(SKIN, 5);
  ctx.fillStyle = OUT; circ(-8, -118, 3); ctx.fill(); circ(8, -118, 3); ctx.fill();
  if (side === 'uk') { rr(-18, -170, 36, 40, 5); stroke8('#1d1d1d', 4); } else { rr(-22, -150, 44, 22, 6); stroke8('#2f4f9a', 4); ell(10, -128, 20, 6); ctx.fillStyle = '#1d1d1d'; ctx.fill(); }
  ctx.restore();
}
function drawShip(t, flag) {
  ctx.strokeStyle = OUT; ctx.lineWidth = 8;
  for (const mx of [-45, 45]) seg(mx, -20, mx, -255);
  for (const mx of [-45, 45]) for (const [y0, w0] of [[-240, 74], [-170, 92], [-95, 104]]) { ctx.beginPath(); ctx.moveTo(mx - w0 / 2, y0); ctx.quadraticCurveTo(mx, y0 - 14, mx + w0 / 2, y0); ctx.lineTo(mx + w0 / 2 + 6, y0 + 58); ctx.quadraticCurveTo(mx, y0 + 70, mx - w0 / 2 - 6, y0 + 58); ctx.closePath(); fillStroke('#fffaf0', 6); }
  ctx.drawImage(flagCanvas(flag || 'uk'), 45, -262, 60, 38); ctx.strokeStyle = OUT; ctx.lineWidth = 3; ctx.strokeRect(45, -262, 60, 38);
  ctx.beginPath(); ctx.moveTo(-150, -25); ctx.lineTo(150, -25); ctx.lineTo(118, 45); ctx.lineTo(-118, 45); ctx.closePath(); fillStroke('#7a4b2a', 8);
  ctx.fillStyle = INK; for (let g = -100; g <= 100; g += 40) ctx.fillRect(g - 9, -6, 18, 16);
}
function bubbleText(text, maxW) {
  const T = fitWrap(up(text), `$px ${CAP}`, 46, maxW, 3, 26);
  ctx.font = `${T.size}px ${CAP}`; const w = Math.max(...T.lines.map(l => ctx.measureText(l).width));
  return { ...T, w, h: T.lines.length * (T.size + 6) };
}
function checkPath(x, y, k) {
  ctx.beginPath(); const p = [[x - 12, y], [x - 2, y + 11], [x + 18, y - 14]];
  const L1 = Math.min(1, k * 2), L2 = clamp(k * 2 - 1, 0, 1);
  ctx.moveTo(p[0][0], p[0][1]); ctx.lineTo(lerp(p[0][0], p[1][0], L1), lerp(p[0][1], p[1][1], L1));
  if (L2 > 0) ctx.lineTo(lerp(p[1][0], p[2][0], L2), lerp(p[1][1], p[2][1], L2));
  ctx.stroke();
}

/* ---------- bibliotecă de elemente ---------- */
const E = {
  emoji(e, a, t) { drawEmoji(e.o.e || '❓', 0, Math.sin(t * 2.2) * 6, e.o.size || 300); },
  prop(e, a, t) { ctx.translate(-PX, -PY); (PROPS[e.o.prop] || PROPS.emoji)({ type: e.o.prop, args: e.o.args || [], stamps: [], start: 0, ...(e.o.extra || {}) }, a, t, 99); },
  pig(e, a, t) { if (e.o.flip) ctx.scale(-1, 1); drawPig(e.o.mode, t, e.o.walk); },
  garden(e, a, t) {
    rr(-300, -40, 600, 140, 40); stroke8('#8a5a35', 8);
    const n = 6, left = e.o.left ?? n, ch = e.ch.left;
    for (let i = 0; i < n; i++) {
      const x = -230 + i * 92;
      ctx.fillStyle = '#4f9a3c'; ctx.strokeStyle = '#2f6b25'; ctx.lineWidth = 4;
      for (const [dx, dy, r] of [[-16, -58, 20], [16, -62, 22], [0, -84, 20]]) { circ(x + dx, dy, r); ctx.fill(); ctx.stroke(); }
      if (i < left) potato(x, 30, 26);
      else if (ch !== undefined && t - ch < .5) { const k = (t - ch) / .5; ctx.fillStyle = `rgba(201,150,90,${1 - k})`; for (let j = 0; j < 6; j++) { circ(x + Math.cos(j) * 60 * k, 30 - 40 * k + Math.sin(j * 2) * 20, 7); ctx.fill(); } }
    }
  },
  fence(e) { for (let x = -330; x <= 330; x += 66) { rr(x - 24, -240, 48, 240, 10); stroke8('#e9c38f', 7); } rr(-360, -175, 720, 28, 10); stroke8('#d9ae72', 7); },
  person(e, a, t) { drawPerson(e.o, t); },
  flag(e, a, t) {
    const img = flagCanvas(e.o.c), W = 300, H = 190, top = -460;
    ctx.strokeStyle = OUT; ctx.lineWidth = 12; ctx.lineCap = 'round'; seg(0, 0, 0, top - 20); circ(0, top - 26, 12); stroke8('#e0b13a', 5);
    for (let sx = 0; sx < W; sx += 10) { const off = Math.sin(t * 4 - sx / 45) * 10 * (sx / W); ctx.drawImage(img, sx, 0, 10, H, sx, top + off, 10.6, H); }
    ctx.lineWidth = 5; ctx.beginPath();
    for (let sx = 0; sx <= W; sx += 10) { const off = Math.sin(t * 4 - sx / 45) * 10 * (sx / W); sx ? ctx.lineTo(sx, top + off) : ctx.moveTo(sx, top + off); }
    for (let sx = W; sx >= 0; sx -= 10) { const off = Math.sin(t * 4 - sx / 45) * 10 * (sx / W); ctx.lineTo(sx, top + H + off); }
    ctx.closePath(); ctx.stroke();
  },
  map(e, a, t) {
    const o = e.o;
    rr(-380, -280, 760, 560, 36); stroke8('#8fd0f5', 9);
    ctx.save(); rr(-380, -280, 760, 560, 36); ctx.clip();
    ctx.beginPath(); ctx.moveTo(-380, -280); ctx.lineTo(380, -280); ctx.lineTo(380, -200); ctx.quadraticCurveTo(160, -140, 60, -175); ctx.quadraticCurveTo(-70, -70, -200, -115); ctx.quadraticCurveTo(-300, -50, -380, -70); ctx.closePath(); stroke8('#f6c1c1', 8);
    ctx.beginPath(); ctx.moveTo(-380, 280); ctx.lineTo(380, 280); ctx.lineTo(380, 40); ctx.quadraticCurveTo(250, 95, 170, 60); ctx.quadraticCurveTo(40, 185, -120, 160); ctx.quadraticCurveTo(-260, 225, -380, 185); ctx.closePath(); stroke8('#bcd6f7', 8);
    ctx.restore();
    const isl = o.owner === 'us' ? '#9cc2f2' : o.owner === 'uk' ? '#f4a9a9' : '#bfe3a0';
    landBlob(-10, -5, .5, isl); landBlob(80, 40, .28, isl);
    ctx.setLineDash([18, 14]); ctx.lineWidth = 9; ctx.lineCap = 'butt';
    const showUS = o.lines && o.lines.includes('us'), showUK = o.lines && o.lines.includes('uk');
    if (showUS) { ctx.strokeStyle = '#2f5fc4'; ctx.beginPath(); ctx.moveTo(-200, -150); ctx.quadraticCurveTo(-120, 0, -170, 170); ctx.stroke(); }
    if (showUK) { ctx.strokeStyle = '#d62f3a'; ctx.beginPath(); ctx.moveTo(150, -160); ctx.quadraticCurveTo(190, 0, 170, 120); ctx.stroke(); }
    ctx.setLineDash([]);
    drawTag('CANADA BRITANICĂ', -150, -235, 34, 'rosu', -.03, 'center', 420);
    drawTag('SUA', 260, 232, 40, 'albastru', .03);
    drawTag(o.name || 'SAN JUAN', -10, 95, 32, 'verde', 0);
    if (o.q) { ctx.font = `110px ${CAP}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const y = -85 - Math.abs(Math.sin(t * 4)) * 22; ctx.lineWidth = 14; ctx.strokeStyle = INK; ctx.strokeText('?', -10, y); ctx.fillStyle = YEL; ctx.fillText('?', -10, y); }
  },
  bubble(e, a, t) {
    const T = bubbleText(e.o.text, e.o.w || 420), pw = T.w + 64, ph = T.h + 50, tail = e.o.tail || [-.3, 1];
    ctx.beginPath(); ctx.moveTo(tail[0] * pw / 2 - 26, ph / 2 - 8); ctx.lineTo(tail[0] * pw / 2 + tail[0] * 60 - 10, ph / 2 + 70 * tail[1]); ctx.lineTo(tail[0] * pw / 2 + 26, ph / 2 - 8); ctx.closePath(); stroke8('#fff', 8);
    rr(-pw / 2, -ph / 2, pw, ph, 34); stroke8('#fff', 8);
    ctx.beginPath(); ctx.moveTo(tail[0] * pw / 2 - 22, ph / 2 - 6); ctx.lineTo(tail[0] * pw / 2 + 22, ph / 2 - 6); ctx.strokeStyle = '#fff'; ctx.lineWidth = 10; ctx.stroke();
    ctx.font = `${T.size}px ${CAP}`; ctx.fillStyle = e.o.color || INK; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    T.lines.forEach((l, i) => ctx.fillText(l, 0, (i - (T.lines.length - 1) / 2) * (T.size + 6) + 3));
  },
  bill(e, a, t) {
    ctx.rotate(Math.sin(t * 2) * .03);
    rr(-170, -80, 340, 160, 14); stroke8('#9fd49a', 8);
    rr(-150, -60, 300, 120, 10); ctx.strokeStyle = '#3f7d3a'; ctx.lineWidth = 4; ctx.stroke();
    circ(0, 0, 46); stroke8('#c7e8c2', 5);
    bigText(e.o.text || '10 $', 0, 4, 64, '#fff', 300, 12);
  },
  soldiers(e, a, t) {
    const n = e.o.n || 6, gap = e.o.gap || 70, dir = e.o.side === 'uk' ? 1 : -1;
    for (let i = 0; i < n; i++) {
      const k = easeOut(clamp((a - i * .08) / .35, 0, 1)); if (k <= 0) continue;
      ctx.save(); ctx.translate((i - (n - 1) / 2) * gap + dir * 500 * (1 - k), 0); drawSoldier(e.o.side, t, i); ctx.restore();
    }
    if (e.o.label && a > .4) drawTag(e.o.label, 0, 60, 46, e.o.side === 'uk' ? 'rosu' : 'albastru', -.02);
  },
  ship(e, a, t) { ctx.translate(0, Math.sin(t * 2 + e.x) * 6); ctx.rotate(Math.sin(t * 1.5 + e.x) * .03); drawShip(t, e.o.flag); },
  sea(e, a, t) {
    ctx.fillStyle = '#8fd0f5'; ctx.fillRect(-600, 0, 1200, e.o.h || 230); ctx.strokeStyle = OUT; ctx.lineWidth = 8; seg(-600, 0, 600, 0);
    ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 5;
    for (let i = 0; i < 9; i++) { const x = -480 + i * 120 + Math.sin(t + i) * 12, y = 60 + (i % 3) * 45; ctx.beginPath(); ctx.arc(x, y, 18, Math.PI * 1.1, Math.PI * 1.9); ctx.arc(x + 32, y, 18, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); }
  },
  tent(e, a, t) {
    ctx.beginPath(); ctx.moveTo(-150, 0); ctx.lineTo(0, -200); ctx.lineTo(150, 0); ctx.closePath(); stroke8(e.o.c || '#e9dcc3', 8);
    ctx.beginPath(); ctx.moveTo(0, -200); ctx.lineTo(-40, 0); ctx.lineTo(40, 0); ctx.closePath(); stroke8('#5a4636', 6);
    ctx.strokeStyle = OUT; ctx.lineWidth = 6; seg(0, -200, 0, -290);
    ctx.drawImage(flagCanvas(e.o.flag || 'us'), 0, -292, 84, 54); ctx.lineWidth = 3; ctx.strokeRect(0, -292, 84, 54);
  },
  cannon(e, a, t) {
    circ(-40, 30, 34); stroke8('#7a4b2a', 7); circ(-40, 30, 8); ctx.fillStyle = OUT; ctx.fill();
    ctx.save(); ctx.rotate(-.25); rr(-70, -26, 190, 52, 24); stroke8('#3a3a3a', 7); ctx.restore();
  },
  years(e, a, t) {
    const v = Math.round(lerp(e.o.from, e.o.to, easeInOut(clamp(a / (e.o.d || 1.4), 0, 1))));
    rr(-200, -220, 400, 440, 30); stroke8('#fff', 9);
    ctx.save(); rr(-200, -220, 400, 440, 30); ctx.clip(); ctx.fillStyle = RED; ctx.fillRect(-200, -220, 400, 106); ctx.restore();
    rr(-200, -220, 400, 440, 30); ctx.lineWidth = 9; ctx.strokeStyle = OUT; ctx.stroke();
    for (const s of [-1, 1]) { rr(s * 100 - 14, -250, 28, 64, 14); stroke8('#7c7c7c', 6); }
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `46px ${CAP}`; ctx.fillStyle = '#fff'; ctx.fillText('ANUL', 0, -165);
    ctx.font = `140px ${CAP}`; ctx.fillStyle = INK; ctx.fillText(String(v), 0, 30);
    if (e.o.sub) { ctx.font = `italic 700 34px ${FONT}`; ctx.fillStyle = '#5b4a5e'; ctx.fillText(up(e.o.sub), 0, 160); }
  },
  gavel(e, a, t) {
    const k = clamp(a / .25, 0, 1), ang = lerp(-1.1, .15, easeOut(k));
    rr(-150, 80, 300, 40, 12); stroke8('#8a5a35', 7);
    ctx.save(); ctx.translate(90, 40); ctx.rotate(ang); rr(-200, -14, 220, 28, 12); stroke8('#b5733d', 7); rr(-250, -50, 90, 100, 18); stroke8('#8a5a35', 7); ctx.restore();
    if (a > .22 && a < .6) { ctx.strokeStyle = OUT; ctx.lineWidth = 7; for (const g of [-2.4, -1.9, -1.2]) seg(-120 + Math.cos(g) * 70, 70 + Math.sin(g) * 70, -120 + Math.cos(g) * 110, 70 + Math.sin(g) * 110); }
  },
  checklist(e, a, t) {
    const o = e.o, items = o.items || [], W = 330, Hh = 92 + items.length * 52;
    ctx.fillStyle = INK; rr(-W / 2 + 6, -Hh / 2 + 8, W, Hh, 18); ctx.fill();
    rr(-W / 2, -Hh / 2, W, Hh, 18); stroke8('#fff', 7);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `${fitFont(up(o.title || ''), `$px ${CAP}`, 34, W - 40)}px ${CAP}`; ctx.fillStyle = '#d62f3a'; ctx.fillText(up(o.title || ''), 0, -Hh / 2 + 40);
    o.tickT = o.tickT || [];
    items.forEach((it, i) => {
      const y = -Hh / 2 + 92 + i * 52, done = i < (o.done || 0);
      if (done && o.tickT[i] === undefined) o.tickT[i] = t;
      rr(-W / 2 + 24, y - 16, 32, 32, 6); stroke8('#fff', 5);
      ctx.font = `italic 700 ${fitFont(up(it), `italic 700 $px ${FONT}`, 30, W - 86)}px ${FONT}`; ctx.textAlign = 'left'; ctx.fillStyle = done ? OUT : '#b3aab0'; ctx.fillText(up(it), -W / 2 + 70, y + 1);
      if (done) {
        const k = clamp((t - o.tickT[i]) / .3, 0, 1); ctx.strokeStyle = '#2e9d55'; ctx.lineWidth = 7; ctx.lineCap = 'round'; checkPath(-W / 2 + 40, y, k);
        if (k < 1) { ctx.fillStyle = `rgba(255,201,39,${.5 * (1 - k)})`; rr(-W / 2 + 10, y - 24, W - 20, 48, 10); ctx.fill(); }
      }
      if (Array.isArray(o.cross) ? o.cross.includes(i) : o.cross === i) {
        o.crossTs = o.crossTs || {}; o.crossTs[i] = o.crossTs[i] ?? t; const k = clamp((t - o.crossTs[i]) / .3, 0, 1);
        ctx.strokeStyle = '#d62f3a'; ctx.lineWidth = 8; seg(-W / 2 + 18, y, lerp(-W / 2 + 18, W / 2 - 18, k), y);
        if (k >= 1) drawTag(o.crossText || 'ANULAT', 70, y - 6, 30, 'stampila', -.12);
      }
      if (o.alarm === i && !(Array.isArray(o.cross) ? o.cross.includes(i) : o.cross === i) && Math.sin(t * 12) > 0) { ctx.strokeStyle = '#d62f3a'; ctx.lineWidth = 5; rr(-W / 2 + 10, y - 24, W - 20, 48, 10); ctx.stroke(); }
    });
  },
  tag(e) { drawTag(e.o.text, 0, 0, e.o.size || 46, e.o.style || 'galben', 0, 'center', e.o.maxW || 700); },
  text(e) { bigText(e.o.text, 0, 0, e.o.size || 80, e.o.color || '#fff', e.o.maxW || 900); },
  burst(e, a, t) {
    ctx.rotate(Math.sin(t * 3) * .04 - .05); const k = .92 + .08 * Math.sin(t * 8), R = e.o.r || 300; ctx.scale(k, k);
    ctx.beginPath(); for (let i = 0; i < 32; i++) { const g = i / 32 * TAU, r = i % 2 ? R * .74 : R; i ? ctx.lineTo(Math.cos(g) * r, Math.sin(g) * r * .85) : ctx.moveTo(Math.cos(g) * r, Math.sin(g) * r * .85); } ctx.closePath();
    fillStroke(e.o.fill || YEL, 12, RED);
    bigText(e.o.text || 'BUM!', 0, 4, R * .42, RED, R * 1.4, 16);
  },
  circle(e, a, t) {
    const k = clamp(a / .4, 0, 1), r = e.o.r || 120;
    ctx.strokeStyle = '#d62f3a'; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.beginPath(); ctx.ellipse(0, 0, r * 1.1, r, -.1, -1.4, -1.4 + TAU * 1.05 * k); ctx.stroke();
    if (e.o.label && k >= 1) drawTag(e.o.label, r * .7, -r - 20, 34, 'rosu', .08);
  },
  xmark(e, a, t) {
    const k = clamp(a / .35, 0, 1), r = e.o.r || 120, k1 = Math.min(1, k * 2), k2 = clamp(k * 2 - 1, 0, 1);
    ctx.strokeStyle = '#d62f3a'; ctx.lineWidth = 22; ctx.lineCap = 'round';
    seg(-r, -r, lerp(-r, r, k1), lerp(-r, r, k1)); if (k2 > 0) seg(r, -r, lerp(r, -r, k2), lerp(-r, r, k2));
  },
  q(e, a, t) { ctx.font = `${e.o.size || 130}px ${CAP}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const y = -Math.abs(Math.sin(t * 4 + e.x)) * 22; ctx.lineWidth = 16; ctx.strokeStyle = INK; ctx.strokeText(e.o.text || '?', 0, y); ctx.fillStyle = e.o.color || YEL; ctx.fillText(e.o.text || '?', 0, y); },
  speed(e, a, t) { ctx.strokeStyle = 'rgba(29,18,32,.35)'; ctx.lineWidth = 7; ctx.lineCap = 'round'; for (let i = 0; i < 6; i++) { const y = -120 + i * 45, x = -((t * 900 + i * 170) % 260); seg(x - 160, y, x, y); } },
  sparkle(e, a, t) { for (let i = 0; i < 5; i++) { const g = t * 1.6 + i * 1.25; drawEmoji('✨', Math.cos(g) * (e.o.r || 260), Math.sin(g * 1.3) * (e.o.r || 260) * .5, 52); } },
};

/* ---------- legătura cu studioul ---------- */
const _setProp = setProp;
setProp = function (p, t) {
  const changed = p !== S.prop;
  _setProp(p, t);
  if (changed && p && p.type === 'scena') runBeat(+p.args[0], t);
};
const _drawPropLayer = drawPropLayer;
drawPropLayer = function (t) {
  const ep = S.ep || S.preview;
  if (ep && ep.scene && EPISODES[ep.scene]) { drawBurst(t); drawScene(t); return; }
  _drawPropLayer(t);
};


/* ---------- elemente pentru „Războiul cu emu” ---------- */
function drawEmu(o, t) {
  const run = o.run ? 1 : 0, ph = t * 16 + (o.seed || 0);
  const bob = run ? -Math.abs(Math.sin(ph)) * 18 : Math.sin(t * 2 + (o.seed || 0)) * 3;
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  // picioare
  for (const k of [0, 1]) {
    const sw = run ? Math.sin(ph + k * Math.PI) * .7 : (k ? .08 : -.08);
    const hx = 10 + k * 18, hy = -175 + bob;
    const kx = hx + Math.sin(sw) * 70, ky = hy + Math.cos(sw) * 85;
    const fx = kx - Math.sin(sw * 1.3) * 55, fy = Math.min(0, ky + 90 + (run ? Math.min(0, Math.sin(ph + k * Math.PI)) * 30 : 0));
    ctx.strokeStyle = OUT; ctx.lineWidth = 22; ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(kx, ky); ctx.lineTo(fx, fy); ctx.stroke();
    ctx.strokeStyle = '#9a8a7a'; ctx.lineWidth = 12; ctx.stroke();
    ctx.strokeStyle = OUT; ctx.lineWidth = 7; for (const d of [-22, 0, 22]) seg(fx, fy, fx + 26, fy + d * .3);
  }
  ctx.translate(0, bob);
  // coada + corp zburlit
  ctx.beginPath(); ctx.moveTo(-120, -260);
  for (let i = 0; i <= 14; i++) { const g = Math.PI * (1 + i / 14), r = i % 2 ? 128 : 148; ctx.lineTo(Math.cos(g) * r * 1.05 - 5, -235 + Math.sin(g) * r * .72); }
  for (let i = 0; i <= 10; i++) { const g = i / 10 * Math.PI, r = i % 2 ? 120 : 138; ctx.lineTo(Math.cos(g) * r * 1.05 - 5, -235 + Math.sin(g) * r * .62); }
  ctx.closePath(); stroke8('#6b5a4a', 8);
  ctx.strokeStyle = 'rgba(40,28,20,.45)'; ctx.lineWidth = 5;
  for (let i = 0; i < 9; i++) { const x = -110 + i * 26, y = -250 + (i % 3) * 22; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 10, y + 26); ctx.lineTo(x + 20, y); ctx.stroke(); }
  // gât + cap
  const sway = run ? Math.sin(ph * .5) * 10 : Math.sin(t * 1.5) * 6;
  ctx.strokeStyle = OUT; ctx.lineWidth = 42; ctx.beginPath(); ctx.moveTo(80, -275); ctx.quadraticCurveTo(150 + sway, -340, 150 + sway, -440); ctx.stroke();
  ctx.strokeStyle = '#8fa6bd'; ctx.lineWidth = 30; ctx.stroke();
  const hx = 160 + sway, hy = -455;
  ell(hx, hy, 40, 32); stroke8('#8fa6bd', 7);
  ctx.beginPath(); ctx.moveTo(hx + 30, hy - 6); ctx.quadraticCurveTo(hx + 78, hy + 2, hx + 34, hy + 16); ctx.closePath(); stroke8('#5a4a3a', 6);
  ctx.fillStyle = '#fff'; circ(hx + 4, hy - 8, 15); ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 5; ctx.stroke();
  ctx.fillStyle = OUT; circ(hx + 9, hy - 8, 7); ctx.fill();
  if (o.mood === 'smug') { ctx.lineWidth = 6; seg(hx - 14, hy - 30, hx + 22, hy - 22); }
  else if (o.mood === 'shock') { ctx.lineWidth = 6; seg(hx - 10, hy - 34, hx + 20, hy - 36); }
  ctx.strokeStyle = OUT; ctx.lineWidth = 4; for (const d of [-14, 0, 14]) seg(hx - 10 + d * .3, hy - 30, hx - 16 + d, hy - 52);
}
function drawLewis(t, fire, s = 1) {
  ctx.save(); ctx.scale(s, s); ctx.lineCap = 'round';
  ctx.strokeStyle = OUT; ctx.lineWidth = 12; for (const [x2, y2] of [[-60, 150], [120, 150], [30, 165]]) seg(30, 20, x2, y2);
  ctx.strokeStyle = '#5a5a5a'; ctx.lineWidth = 6; for (const [x2, y2] of [[-60, 150], [120, 150], [30, 165]]) seg(30, 20, x2, y2);
  ctx.beginPath(); ctx.moveTo(-170, -10); ctx.lineTo(-60, -24); ctx.lineTo(-60, 22); ctx.lineTo(-150, 40); ctx.closePath(); stroke8('#8a5a35', 7);
  rr(-70, -26, 330, 50, 18); stroke8('#3d4248', 8);
  ctx.strokeStyle = '#6a7078'; ctx.lineWidth = 5; for (let x = -30; x < 240; x += 22) seg(x, -20, x, 18);
  rr(255, -10, 60, 20, 8); stroke8('#2a2e33', 6);
  circ(40, -62, 50); stroke8('#4a5058', 8); ctx.strokeStyle = '#2a2e33'; ctx.lineWidth = 5; for (let i = 0; i < 8; i++) { const g = i / 8 * TAU + t * (fire ? 20 : 0); seg(40, -62, 40 + Math.cos(g) * 42, -62 + Math.sin(g) * 42); } circ(40, -62, 12); stroke8('#2a2e33', 4);
  if (fire && Math.sin(t * 60) > 0) { ctx.beginPath(); for (let i = 0; i < 10; i++) { const g = i / 10 * TAU, r = i % 2 ? 22 : 55; const x = 345 + Math.cos(g) * r, y = Math.sin(g) * r * .7; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.closePath(); fillStroke(YEL, 5, RED); }
  ctx.restore();
}
function wheel(x, y, r, t, spin) { circ(x, y, r); stroke8('#2a2a2a', 7); circ(x, y, r * .5); stroke8('#b0b0b0', 5); ctx.strokeStyle = OUT; ctx.lineWidth = 4; for (let i = 0; i < 5; i++) { const g = i / 5 * TAU + t * spin; seg(x, y, x + Math.cos(g) * r * .48, y + Math.sin(g) * r * .48); } }
Object.assign(E, {
  emu(e, a, t) { if (e.o.flip) ctx.scale(-1, 1); drawEmu(e.o, t); },
  emus(e, a, t) {
    const n = e.o.n || 7, r = seeded(e.o.seed || 7);
    const pts = [...Array(n)].map((_, i) => ({ x: (r() - .5) * (e.o.w || 760), y: (r() - .5) * (e.o.h || 160), s: .32 + r() * .14, f: r() < .5, k: i * .07 }));
    pts.sort((p, q) => p.y - q.y);
    for (const p of pts) {
      const k = easeOut(clamp((a - p.k) / .35, 0, 1)); if (k <= 0) continue;
      ctx.save(); ctx.translate(p.x + (e.o.scatter ? (p.f ? -1 : 1) * a * 520 : 0), p.y + (e.o.zig ? Math.sin(a * 9 + p.x) * 40 : 0)); ctx.scale(p.s * k, p.s * k); if (p.f) ctx.scale(-1, 1);
      drawEmu({ run: e.o.run, seed: p.x, mood: e.o.mood }, t); ctx.restore();
    }
  },
  australia(e, a, t) {
    const P = [[-290, 40], [-300, -20], [-270, -90], [-210, -130], [-150, -160], [-90, -150], [-60, -190], [-20, -205], [30, -235], [80, -210], [100, -150], [125, -175], [140, -280], [165, -235], [190, -165], [230, -120], [270, -60], [300, 0], [300, 60], [270, 120], [230, 170], [170, 210], [110, 200], [60, 170], [20, 140], [-30, 150], [-80, 120], [-150, 120], [-210, 130], [-260, 110]];
    ctx.beginPath(); P.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath(); stroke8('#f2c16b', 9);
    ell(205, 262, 34, 26); stroke8('#f2c16b', 7);
    if (e.o.west) { ctx.save(); ctx.beginPath(); P.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath(); ctx.clip(); ctx.fillStyle = 'rgba(229,72,77,.35)'; ctx.fillRect(-310, -260, 210, 420); ctx.restore(); }
    if (e.o.pin) { const y = -40 - Math.abs(Math.sin(t * 3)) * 10; ctx.beginPath(); ctx.moveTo(-200, 40); ctx.lineTo(-222, y); ctx.arc(-200, y, 22, Math.PI, 0); ctx.closePath(); stroke8(RED, 6); circ(-200, y, 8); ctx.fillStyle = '#fff'; ctx.fill(); }
  },
  lewis(e, a, t) { drawLewis(t, e.o.fire, 1); if (e.o.jam) { const k = clamp(a / .3, 0, 1); ctx.strokeStyle = '#d62f3a'; ctx.lineWidth = 18; ctx.lineCap = 'round'; seg(-120, -110, lerp(-120, 260, k), lerp(-110, 110, k)); } },
  truck(e, a, t) {
    const drive = e.o.drive, bounce = drive ? Math.abs(Math.sin(t * 11)) * -10 : 0;
    if (drive) for (let i = 0; i < 4; i++) { const k = ((t * 1.6 + i / 4) % 1); ctx.fillStyle = `rgba(160,130,100,${.5 * (1 - k)})`; circ(-260 - k * 160, 30 - k * 40, 20 + k * 30); ctx.fill(); }
    ctx.save(); ctx.translate(0, bounce); ctx.rotate(drive ? Math.sin(t * 7) * .03 : 0);
    rr(-250, -70, 300, 60, 10); stroke8('#7a6a4a', 7);
    rr(40, -170, 140, 150, 20); stroke8('#5f7a5a', 8); rr(70, -150, 80, 60, 10); stroke8('#cfe8f0', 5);
    rr(170, -100, 110, 90, 22); stroke8('#5f7a5a', 8);
    ctx.save(); ctx.translate(-110, -120); drawLewis(t, e.o.fire, .55); ctx.restore();
    ctx.restore();
    wheel(-170, 10, 42, t, drive ? 14 : 0); wheel(200, 10, 42, t, drive ? 14 : 0);
  },
  wheat(e, a, t) {
    const n = e.o.n || 22, left = e.o.left ?? n;
    for (let i = 0; i < n; i++) {
      const x = -330 + i * (660 / (n - 1)), sw = Math.sin(t * 2 + i * .7) * 8;
      if (i >= left) { ctx.strokeStyle = '#b08a4a'; ctx.lineWidth = 6; seg(x, 0, x + 6, -24); continue; }
      ctx.strokeStyle = '#b08a4a'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(x, 0); ctx.quadraticCurveTo(x + sw * .5, -80, x + sw, -150); ctx.stroke();
      ctx.fillStyle = '#e8b84a'; ctx.strokeStyle = OUT; ctx.lineWidth = 3;
      for (let j = 0; j < 5; j++) for (const s of [-1, 1]) { ell(x + sw + s * 9, -150 - j * 16, 8, 13); ctx.fill(); ctx.stroke(); }
    }
    rr(-360, 0, 720, 40, 14); stroke8('#8a5a35', 7);
  },
  bullets(e, a, t) {
    const n = e.o.n || 10, gap = e.o.gap || 56;
    for (let i = 0; i < n; i++) {
      const k = easeOutBack(clamp((a - i * .06) / .25, 0, 1)); if (k <= 0) continue;
      ctx.save(); ctx.translate((i - (n - 1) / 2) * gap, 0); ctx.scale(k, k);
      rr(-14, -20, 28, 60, 6); stroke8('#c9973a', 5);
      ctx.beginPath(); ctx.moveTo(-14, -20); ctx.quadraticCurveTo(0, -64, 14, -20); ctx.closePath(); stroke8('#b0753a', 5);
      ctx.restore();
    }
  },
  score(e, a, t) {
    const o = e.o, W = 340, Hh = 230;
    ctx.fillStyle = INK; rr(-W / 2 + 6, -Hh / 2 + 8, W, Hh, 18); ctx.fill();
    rr(-W / 2, -Hh / 2, W, Hh, 18); stroke8('#1f3b2a', 7);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `30px ${CAP}`; ctx.fillStyle = YEL; ctx.fillText(up(o.title || 'SCOR'), 0, -Hh / 2 + 30);
    const lb = o.labels || ['ARMATA', 'EMU'];
    const cols = [[lb[0], o.army ?? 0, 'army', -W / 4], [lb[1], o.emu ?? 0, 'emu', W / 4]];
    for (const [lab, v, key, x] of cols) {
      const ch = e.ch[key], k = ch !== undefined ? clamp((t - ch) / .35, 0, 1) : 1;
      ctx.font = `italic 700 26px ${FONT}`; ctx.fillStyle = '#d7e6da'; ctx.fillText(lab, x, -28);
      ctx.save(); ctx.translate(x, 40); const sc = 1 + .5 * (1 - easeOut(k)); ctx.scale(sc, sc);
      ctx.font = `${fitFont(String(v), `$px ${CAP}`, 96, W / 2 - 24)}px ${CAP}`; ctx.fillStyle = k < 1 ? YEL : '#fff'; ctx.fillText(String(v), 0, 4); ctx.restore();
    }
    ctx.strokeStyle = 'rgba(255,255,255,.25)'; ctx.lineWidth = 3; seg(0, -50, 0, Hh / 2 - 20);
  },
  eiffel(e, a, t) {
    const C = '#8a6a4a', L = (y, w) => [w, y];
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    const side = s1 => { ctx.beginPath(); ctx.moveTo(s1 * 190, 0); ctx.quadraticCurveTo(s1 * 70, -200, s1 * 18, -560); ctx.lineTo(s1 * 6, -560); ctx.quadraticCurveTo(s1 * 40, -220, s1 * 110, 0); ctx.closePath(); };
    for (const s1 of [-1, 1]) { side(s1); stroke8(C, 8); }
    ctx.beginPath(); ctx.moveTo(-110, 0); ctx.quadraticCurveTo(0, -150, 110, 0); ctx.lineWidth = 10; ctx.strokeStyle = OUT; ctx.stroke(); ctx.strokeStyle = C; ctx.lineWidth = 5; ctx.stroke();
    ctx.strokeStyle = 'rgba(59,38,32,.55)'; ctx.lineWidth = 3;
    for (let y = -20; y > -540; y -= 34) { const w = 150 * Math.pow(1 - (-y) / 600, 1.6) + 10; seg(-w, y, w, y - 30); seg(w, y, -w, y - 30); }
    for (const [y, w] of [[-170, 120], [-330, 62], [-470, 30]]) { rr(-w - 14, y - 12, (w + 14) * 2, 24, 6); stroke8(C, 6); }
    ctx.strokeStyle = OUT; ctx.lineWidth = 8; seg(0, -560, 0, -640); circ(0, -580, 14); stroke8(C, 5);
    ctx.drawImage(flagCanvas('fr'), 2, -640, 60, 38); ctx.lineWidth = 3; ctx.strokeRect(2, -640, 60, 38);
  },
  gauge(e, a, t) {
    const v = lerp(0, e.o.v || 50, easeOut(clamp(a / .9, 0, 1))), max = e.o.max || 60;
    ctx.beginPath(); ctx.arc(0, 0, 200, Math.PI, TAU); ctx.lineTo(200, 0); ctx.arc(0, 0, 0, 0, Math.PI, true); ctx.closePath(); stroke8('#fff', 9);
    ctx.lineWidth = 26; ctx.lineCap = 'butt'; [['#3f9b5a', 0, .5], [YEL, .5, .8], [RED, .8, 1]].forEach(([c, a1, a2]) => { ctx.strokeStyle = c; ctx.beginPath(); ctx.arc(0, 0, 165, Math.PI + a1 * Math.PI, Math.PI + a2 * Math.PI); ctx.stroke(); });
    const g = Math.PI + clamp(v / max, 0, 1) * Math.PI + (a > .9 ? Math.sin(t * 30) * .02 : 0);
    ctx.strokeStyle = OUT; ctx.lineWidth = 12; ctx.lineCap = 'round'; seg(0, 0, Math.cos(g) * 150, Math.sin(g) * 150); circ(0, 0, 18); stroke8(RED, 5);
    bigText(`${Math.round(v)} KM/H`, 0, 70, 64, YEL, 420, 12);
  },
});


/* ---------- elemente pentru „Napoleon și iepurii” ---------- */
const BUNNY = ['#f2efe9', '#c9a27a', '#9a9a9a', '#e6d3b8', '#8a6a4a'];
function drawRabbit(t, o) {
  const col = o.col || BUNNY[0], hop = o.hop ? Math.abs(Math.sin(t * 12 + (o.seed || 0))) : 0, angry = o.angry;
  ctx.save(); ctx.translate(0, -hop * 60); ctx.rotate(o.hop ? -.15 * Math.sin(t * 12 + (o.seed || 0)) : 0);
  circ(-95, -55, 26); stroke8('#fff', 6);
  ell(0, -60, 100, 70); stroke8(col, 7);
  ell(55, 0, 30, 14); stroke8(col, 6); ell(-45, 0, 34, 16); stroke8(col, 6);
  ctx.save(); ctx.translate(85, -120);
  for (const s1 of [-1, 1]) { ctx.save(); ctx.rotate(s1 * .18 - .1 + Math.sin(t * 3 + s1) * .05); ell(s1 * 14 - 6, -80, 16, 52); stroke8(col, 6); ell(s1 * 14 - 6, -78, 7, 36); ctx.fillStyle = '#f4a6b8'; ctx.fill(); ctx.restore(); }
  circ(0, 0, 52); stroke8(col, 7);
  ctx.fillStyle = OUT; circ(18, -8, 9); ctx.fill(); ctx.fillStyle = '#fff'; circ(15, -11, 3.5); ctx.fill();
  if (angry) { ctx.strokeStyle = OUT; ctx.lineWidth = 6; seg(2, -30, 32, -20); }
  ctx.fillStyle = '#f48fb1'; ell(48, 6, 8, 6); ctx.fill();
  ctx.strokeStyle = OUT; ctx.lineWidth = 3; for (const d of [-8, 0, 8]) seg(52, 10, 78, 6 + d);
  ctx.restore(); ctx.restore();
}
function drawCarriage(t, drive) {
  const b = drive ? Math.abs(Math.sin(t * 11)) * -8 : 0;
  if (drive) for (let i = 0; i < 4; i++) { const k = (t * 1.6 + i / 4) % 1; ctx.fillStyle = `rgba(160,130,100,${.5 * (1 - k)})`; circ(-260 - k * 160, 20 - k * 40, 20 + k * 30); ctx.fill(); }
  ctx.save(); ctx.translate(0, b);
  rr(-200, -260, 340, 200, 40); stroke8('#2b3a6e', 8);
  rr(-150, -230, 110, 90, 14); stroke8('#cfe8f0', 6); rr(-10, -230, 110, 90, 14); stroke8('#cfe8f0', 6);
  ctx.fillStyle = '#e0b13a'; circ(-30, -110, 22); ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 5; ctx.stroke();
  ctx.font = `bold 26px ${FONT}`; ctx.fillStyle = OUT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('N', -30, -109);
  rr(140, -150, 90, 30, 10); stroke8('#5a3a24', 6);
  ctx.restore();
  wheel(-130, 0, 62, t, drive ? 12 : 0); wheel(90, 0, 62, t, drive ? 12 : 0);
}
Object.assign(E, {
  rabbit(e, a, t) { if (e.o.flip) ctx.scale(-1, 1); drawRabbit(t, e.o); },
  rabbits(e, a, t) {
    const n = e.o.n || 8, r = seeded(e.o.seed || 11);
    const P = [...Array(n)].map((_, i) => ({ x: (r() - .5) * (e.o.w || 700), y: (r() - .5) * (e.o.h || 140), s: .42 + r() * .16, c: BUNNY[i % BUNNY.length], k: i * .05, sd: r() * 9 }));
    P.sort((p, q) => p.y - q.y);
    const tx = e.o.toward ?? null, sp = e.o.speed || 420;
    for (const p of P) {
      const k = easeOut(clamp((a - p.k) / .3, 0, 1)); if (k <= 0) continue;
      let x = p.x, y = p.y;
      if (tx !== null) { const d = tx - p.x, m = Math.min(Math.abs(d), Math.max(0, a - .1) * sp); x = p.x + Math.sign(d) * m; }
      if (e.o.out) { y = p.y + 80 * (1 - k); }
      ctx.save(); ctx.translate(x, y); ctx.scale(p.s * k, p.s * k);
      const fl = tx !== null ? tx < p.x : e.o.flip; if (fl) ctx.scale(-1, 1);
      drawRabbit(t, { col: p.c, hop: e.o.hop, angry: e.o.angry, seed: p.sd }); ctx.restore();
    }
  },
  crate(e, a, t) {
    rr(-150, -170, 300, 170, 10); stroke8('#c08a52', 8);
    ctx.strokeStyle = OUT; ctx.lineWidth = 6; for (let x = -100; x <= 100; x += 50) seg(x, -170, x, 0);
    if (!e.o.open) { ctx.save(); ctx.translate(0, -120); ctx.scale(.45, .45); drawRabbit(t, { col: BUNNY[(e.x / 10 | 0) % 5] }); ctx.restore(); ctx.strokeStyle = OUT; ctx.lineWidth = 6; for (let x = -100; x <= 100; x += 50) seg(x, -170, x, 0); }
    else { ctx.save(); ctx.translate(-150, -170); ctx.rotate(-1.1 * clamp((t - (e.ch.open ?? t)) / .3, 0, 1)); rr(0, -10, 300, 16, 6); stroke8('#c08a52', 6); ctx.restore(); }
    rr(-160, -180, 320, 20, 8); stroke8('#a8743e', 6);
  },
  carriage(e, a, t) { if (e.o.flip) ctx.scale(-1, 1); drawCarriage(t, e.o.drive); },
  whip(e, a, t) {
    ctx.strokeStyle = OUT; ctx.lineWidth = 7; ctx.lineCap = 'round';
    const g = Math.sin(t * 14) * .6; ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(90, -120 + g * 80, 220, -40 + g * 120); ctx.stroke();
    if (Math.sin(t * 14) > .7) bigText('PLEOSC!', 240, -90, 46, YEL, 300, 10);
  },
});


/* ---------- elemente pentru „Regele Țării de Foc” (Iuliu Popper) ---------- */
const SAM = [[-60, -470], [10, -480], [90, -440], [160, -400], [230, -330], [300, -260], [330, -200], [300, -130], [250, -80], [200, -20], [150, 60], [100, 120], [60, 190], [30, 260], [0, 320], [-20, 380], [-40, 430], [-60, 460], [-90, 440], [-100, 380], [-110, 300], [-120, 200], [-140, 100], [-170, 0], [-210, -100], [-230, -200], [-200, -300], [-150, -380], [-100, -440]];
function goldNug(x, y, r, sd) { ctx.beginPath(); for (let i = 0; i < 7; i++) { const q = i / 7 * TAU, rr2 = r * (.75 + .3 * Math.sin(sd * 3 + i * 2.1)); i ? ctx.lineTo(x + Math.cos(q) * rr2, y + Math.sin(q) * rr2 * .8) : ctx.moveTo(x + Math.cos(q) * rr2, y + Math.sin(q) * rr2 * .8); } ctx.closePath(); stroke8('#f5c518', 6); ctx.save(); ctx.clip(); ctx.fillStyle = '#d99a0b'; ell(x + r * .3, y + r * .45, r * .9, r * .45); ctx.fill(); ctx.restore(); ctx.lineWidth = 6; ctx.strokeStyle = OUT; ctx.stroke(); ctx.fillStyle = 'rgba(255,255,255,.6)'; ell(x - r * .25, y - r * .25, r * .22, r * .14); ctx.fill(); }
Object.assign(E, {
  southamerica(e, a, t) {
    const o = e.o;
    ctx.beginPath(); SAM.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath(); stroke8('#a8d08d', 9);
    // Argentina, aproximativ
    ctx.save(); ctx.beginPath(); SAM.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath(); ctx.clip();
    ctx.fillStyle = 'rgba(116,172,223,.55)'; ctx.beginPath(); ctx.moveTo(-120, 0); ctx.lineTo(120, 20); ctx.lineTo(60, 200); ctx.lineTo(-40, 470); ctx.lineTo(-90, 470); ctx.lineTo(-110, 200); ctx.closePath(); ctx.fill(); ctx.restore();
    // Țara de Foc
    ell(-40, 500, 52, 22); stroke8(o.fire ? '#f2994a' : '#a8d08d', 7);
    if (o.ba) { circ(40, 120, 12); stroke8('#fff', 5); if (a > .3) drawTag('BUENOS AIRES', 210, 110, 30, 'albastru', .03); }
    if (o.route) { const k = clamp((a - .3) / 1.2, 0, 1); ctx.setLineDash([16, 12]); ctx.strokeStyle = RED; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(40, 120); for (let i = 1; i <= 20 * k; i++) { const u = i / 20; ctx.lineTo(lerp(40, -40, u) + Math.sin(u * Math.PI) * 120, lerp(120, 490, u)); } ctx.stroke(); ctx.setLineDash([]); }
    if (o.pin) { const y = 430 - Math.abs(Math.sin(t * 3)) * 12; ctx.beginPath(); ctx.moveTo(-40, 492); ctx.lineTo(-62, y); ctx.arc(-40, y, 22, Math.PI, 0); ctx.closePath(); stroke8(RED, 6); circ(-40, y, 8); ctx.fillStyle = '#fff'; ctx.fill(); }
    if (o.fire && a > .5) drawTag('ȚARA DE FOC', -40, 580, 40, 'rosu', -.03);
  },
  gold(e, a, t) {
    const n = e.o.n || 9, r = seeded(e.o.seed || 3);
    const P = [...Array(n)].map((_, i) => ({ x: (r() - .5) * 300, y: -r() * 150, r: 40 + r() * 30, k: i * .06, sd: r() * 9 }));
    P.sort((p, q) => p.y - q.y);
    for (const p of P) { const k = easeOutBack(clamp((a - p.k) / .3, 0, 1)); if (k <= 0) continue; ctx.save(); ctx.translate(p.x, p.y); ctx.scale(k, k); goldNug(0, 0, p.r, p.sd); ctx.restore(); }
    for (let i = 0; i < 4; i++) { const g = t * 1.8 + i * 1.6; drawEmoji('✨', Math.cos(g) * 200, -70 + Math.sin(g * 1.3) * 80, 48); }
  },
  coin(e, a, t) {
    const sp = Math.cos(t * 2.4), w = Math.max(.08, Math.abs(sp));
    ctx.save(); ctx.scale(w, 1);
    circ(0, 0, 230); stroke8('#e0a91f', 10); circ(0, 0, 190); ctx.strokeStyle = '#a8741a'; ctx.lineWidth = 6; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.35)'; ell(-80, -90, 50, 26); ctx.fill();
    if (sp > 0) { bigText('POPPER', 0, -40, 72, '#fff3c4', 330, 12); bigText(e.o.year || '1889', 0, 40, 60, '#fff3c4', 300, 10); }
    else { bigText(e.o.back || '5 GRAME', 0, -10, 58, '#fff3c4', 330, 10); bigText('AUR', 0, 60, 46, '#fff3c4', 300, 8); }
    ctx.restore();
  },
  stamp(e, a, t) {
    ctx.rotate(-.05 + Math.sin(t * 2) * .02);
    const W = 300, H = 380;
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.rect(-W / 2, -H / 2, W, H); ctx.fill();
    ctx.fillStyle = INK; for (let x = -W / 2; x <= W / 2; x += 25) { circ(x, -H / 2, 8); ctx.fill(); circ(x, H / 2, 8); ctx.fill(); } for (let y = -H / 2; y <= H / 2; y += 25) { circ(-W / 2, y, 8); ctx.fill(); circ(W / 2, y, 8); ctx.fill(); }
    rr(-W / 2 + 22, -H / 2 + 22, W - 44, H - 44, 6); stroke8('#c9463d', 6);
    ctx.save(); ctx.translate(0, 30); ctx.scale(.36, .36); drawPerson({ kind: 'popper', mood: 'smug' }, t); ctx.restore();
    bigText('TIERRA DEL FUEGO', 0, -H / 2 + 52, 30, '#fff', 250, 7); bigText(e.o.value || '10 C', 0, H / 2 - 50, 42, YEL, 220, 8);
    if (e.o.post) { const k = clamp((t - (e.ch.post ?? t)) / .25, 0, 1); ctx.save(); ctx.translate(90, 90); ctx.rotate(-.3); ctx.globalAlpha = .75 * k; ctx.strokeStyle = '#2b3a8a'; ctx.lineWidth = 8; circ(0, 0, 90); ctx.stroke(); circ(0, 0, 70); ctx.stroke(); ctx.globalAlpha = 1; ctx.restore(); }
  },
  mountains(e, a, t) {
    for (const [x, h, w, c] of [[-230, 330, 260, '#8b9bb4'], [180, 300, 250, '#7d8ca6'], [-10, 420, 300, '#95a5bf']]) {
      ctx.beginPath(); ctx.moveTo(x - w, 0); ctx.lineTo(x, -h); ctx.lineTo(x + w, 0); ctx.closePath(); stroke8(c, 8);
      ctx.beginPath(); ctx.moveTo(x - w * .3, -h * .7); ctx.lineTo(x, -h); ctx.lineTo(x + w * .3, -h * .7); ctx.lineTo(x + w * .1, -h * .62); ctx.lineTo(x - w * .05, -h * .72); ctx.closePath(); stroke8('#fff', 6);
    }
    if (e.o.sign) { const k = easeOutBack(clamp((a - .4) / .35, 0, 1)); ctx.save(); ctx.translate(260, 40); ctx.scale(k, k); ctx.strokeStyle = OUT; ctx.lineWidth = 12; seg(0, 0, 0, -210); drawTag(e.o.sign, 0, -230, 40, 'verde', -.04, 'center', 560); ctx.restore(); }
  },
  crown(e, a, t) {
    let y = Math.sin(t * 2.5) * 8, r = 0;
    if (e.o.fall) { const k = clamp((a - (e.o.fallAt || 0)) / .7, 0, 1); y = k * k * 520; r = k * 1.6; ctx.globalAlpha *= 1 - clamp((k - .8) / .2, 0, 1); }
    ctx.translate(0, y); ctx.rotate(r); drawCrown(1.6);
  },
  poison(e, a, t) {
    ctx.rotate(Math.sin(t * 2) * .05);
    rr(-40, -300, 80, 70, 12); stroke8('#8a5a35', 7);
    ctx.beginPath(); ctx.moveTo(-45, -230); ctx.lineTo(45, -230); ctx.lineTo(55, -170); ctx.quadraticCurveTo(140, -130, 140, -30); ctx.lineTo(140, 0); ctx.lineTo(-140, 0); ctx.lineTo(-140, -30); ctx.quadraticCurveTo(-140, -130, -55, -170); ctx.closePath(); stroke8('#4fa86a', 8);
    rr(-95, -120, 190, 100, 12); stroke8('#f4f1ea', 6); drawEmoji('☠️', 0, -70, 80);
    for (let i = 0; i < 3; i++) { const k = (t * .8 + i / 3) % 1; ctx.fillStyle = `rgba(120,220,140,${.6 * (1 - k)})`; circ(Math.sin(k * 8 + i) * 20, -310 - k * 160, 12 + k * 14); ctx.fill(); }
  },
});


/* ---------- elemente pentru „Tezaurul de la Moscova” ---------- */
function drawWagon(t, i, lab) {
  rr(-150, -170, 300, 150, 12); stroke8(i % 2 ? '#7a4b2a' : '#8a5a35', 8);
  ctx.strokeStyle = 'rgba(59,38,32,.5)'; ctx.lineWidth = 4; for (let x = -110; x <= 110; x += 44) seg(x, -160, x, -30);
  rr(-90, -140, 180, 70, 8); stroke8('#e0b13a', 6); bigText(lab || 'AUR', 0, -104, 40, '#fff', 160, 8);
  wheel(-90, 0, 32, t, 10); wheel(90, 0, 32, t, 10);
}
Object.assign(E, {
  train(e, a, t) {
    const n = e.o.n || 3, drive = e.o.drive ?? 1, bob = drive ? Math.abs(Math.sin(t * 10)) * -5 : 0;
    ctx.strokeStyle = 'rgba(59,38,32,.35)'; ctx.lineWidth = 8; seg(-700, 34, 700, 34); ctx.lineWidth = 6; for (let x = -700; x < 700; x += 60) { const xx = x - ((t * (drive ? 300 : 0)) % 60); seg(xx, 26, xx + 30, 42); }
    for (let i = 0; i < n; i++) { ctx.save(); ctx.translate(-330 * (i + 1) + 120, bob * (i % 2 ? 1 : .6)); drawWagon(t, i, e.o.lab); ctx.restore(); ctx.strokeStyle = OUT; ctx.lineWidth = 8; seg(-330 * (i + 1) + 270, -40, -330 * (i + 1) + 300, -40); }
    ctx.save(); ctx.translate(120, bob);
    rr(-150, -150, 220, 130, 16); stroke8('#2f3a4a', 8); rr(60, -230, 120, 210, 14); stroke8('#3d4a5c', 8); rr(80, -205, 80, 60, 8); stroke8('#cfe8f0', 5);
    rr(-120, -230, 50, 85, 6); stroke8('#2a2a2a', 7); ctx.beginPath(); ctx.moveTo(-160, -20); ctx.lineTo(-200, 20); ctx.lineTo(-150, 20); ctx.closePath(); stroke8('#d62f3a', 6);
    wheel(-90, 0, 36, t, drive ? 10 : 0); wheel(20, 0, 36, t, drive ? 10 : 0); wheel(130, 0, 36, t, drive ? 10 : 0);
    if (drive) for (let i = 0; i < 5; i++) { const k = (t * 1.2 + i / 5) % 1; ctx.fillStyle = `rgba(230,230,235,${.85 * (1 - k)})`; ctx.strokeStyle = `rgba(59,38,32,${.4 * (1 - k)})`; ctx.lineWidth = 4; circ(-95 - k * 220, -250 - k * 150, 26 + k * 40); ctx.fill(); ctx.stroke(); }
    ctx.restore();
    if (e.o.label && a > .5) drawTag(e.o.label, -220, -330, 46, 'galben', -.04);
  },
  kremlin(e, a, t) {
    const R = '#c0392b';
    rr(-380, -150, 760, 150, 6); stroke8(R, 8);
    ctx.fillStyle = R; ctx.strokeStyle = OUT; ctx.lineWidth = 6;
    for (let x = -370; x < 370; x += 56) { ctx.beginPath(); ctx.moveTo(x, -150); ctx.lineTo(x, -190); ctx.lineTo(x + 14, -176); ctx.lineTo(x + 28, -190); ctx.lineTo(x + 28, -150); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    rr(-90, -430, 180, 430, 6); stroke8(R, 8); rr(-70, -560, 140, 140, 6); stroke8(R, 8);
    circ(0, -340, 50); stroke8('#fff', 6); ctx.strokeStyle = OUT; ctx.lineWidth = 6; const h = t * .5; seg(0, -340, Math.cos(h) * 30, -340 + Math.sin(h) * 30); seg(0, -340, 0, -370);
    ctx.beginPath(); ctx.moveTo(-70, -560); ctx.lineTo(0, -760); ctx.lineTo(70, -560); ctx.closePath(); stroke8('#2e6b4a', 8);
    circ(0, -790, 26); stroke8('#f5c518', 6);
    ctx.beginPath(); ctx.arc(0, 0, 60, Math.PI, TAU); ctx.lineTo(60, 0); ctx.lineTo(-60, 0); ctx.closePath(); stroke8('#3b2620', 6);
    if (e.o.lock) { const k = easeOutBack(clamp((a - .6) / .35, 0, 1)); ctx.save(); ctx.translate(0, -60); ctx.scale(k, k); ctx.strokeStyle = OUT; ctx.lineWidth = 34; ctx.beginPath(); ctx.arc(0, -70, 60, Math.PI, TAU); ctx.stroke(); ctx.strokeStyle = '#b0b0b0'; ctx.lineWidth = 20; ctx.stroke(); rr(-95, -75, 190, 150, 22); stroke8('#e0b13a', 9); circ(0, -10, 18); ctx.fillStyle = OUT; ctx.fill(); ctx.fillRect(-7, -5, 14, 45); ctx.restore(); }
  },
  hen(e, a, t) {
    const G = '#f5c518', D = '#d99a0b', bob = Math.sin(t * 3) * 6;
    ctx.save(); ctx.translate(0, bob);
    ell(0, -150, 200, 140); stroke8(G, 9);
    ctx.beginPath(); ctx.moveTo(-170, -190); ctx.quadraticCurveTo(-300, -330, -240, -150); ctx.closePath(); stroke8(D, 7);
    ell(-20, -150, 110, 70); stroke8(D, 6);
    circ(170, -290, 80); stroke8(G, 9);
    for (const [x, y] of [[140, -380], [175, -392], [210, -378]]) { circ(x, y, 22); stroke8('#e5484d', 5); }
    ctx.beginPath(); ctx.moveTo(240, -300); ctx.lineTo(300, -282); ctx.lineTo(240, -264); ctx.closePath(); stroke8('#f2994a', 5);
    ctx.fillStyle = OUT; circ(190, -305, 10); ctx.fill();
    ctx.restore();
    const n = e.o.n || 5;
    for (let i = 0; i < n; i++) { const k = easeOutBack(clamp((a - .4 - i * .12) / .3, 0, 1)); if (k <= 0) continue; const x = -280 + i * 120, y = 60 - Math.abs(Math.sin(t * 6 + i)) * 14; ctx.save(); ctx.translate(x, y); ctx.scale(k, k); ell(0, -40, 46, 38); stroke8(G, 6); circ(36, -78, 26); stroke8(G, 6); ctx.beginPath(); ctx.moveTo(58, -80); ctx.lineTo(80, -74); ctx.lineTo(58, -68); ctx.closePath(); stroke8('#f2994a', 3); ctx.fillStyle = OUT; circ(42, -84, 5); ctx.fill(); ctx.restore(); }
    for (let i = 0; i < 4; i++) { const g = t * 1.7 + i * 1.6; drawEmoji('✨', Math.cos(g) * 280, -200 + Math.sin(g * 1.3) * 140, 46); }
  },
});


/* =========================================================
   ATMOSFERĂ ȘI EFECTE CINEMATICE (noapte, fulger, ceață,
   puls de inimă, lilieci, sunete de groază, muzică de fundal)
   ========================================================= */
Object.assign(SCENE, { atmo: { from: 0, to: 0, t0: 0, d: .6 }, bolt: null, pulse: -9, timers: [] });
function nightAmt(t) { const A = SCENE.atmo; return lerp(A.from, A.to, easeInOut(clamp((t - A.t0) / A.d, 0, 1))); }
Object.assign(sc, {
  night(v = 1, d = .6) { const t = SCENE.t; SCENE.atmo = { from: nightAmt(t), to: v, t0: t, d }; },
  day(d = .6) { sc.night(0, d); },
  // efect cu întârziere: sunetul se programează exact, imaginea pornește la momentul lui
  fx(name, delay = 0) {
    if (!delay) { fire(name); return; }
    if (PB && actx && SFX[name]) SFX[name](aNow() + delay);
    SCENE.timers.push({ at: SCENE.t + delay, fn: () => fireVisual(name) });
  },
  lightning(delay = 0) { sc.fx('thunder', delay); },
  heart(n = 3, delay = 0, gap = .85) { for (let i = 0; i < n; i++) sc.fx('heart', delay + i * gap); },
  punch(v = 1) { S.bump = Math.max(S.bump, v * 3); },
});
function fireVisual(name) {
  const t = SCENE.t;
  if (name === 'thunder') { S.flash = 1; S.shake = Math.max(S.shake, .55); SCENE.bolt = { t: SCENE.now, x: 300 + Math.random() * 480, seed: Math.random() * 1e4 | 0 }; }
  else if (name === 'heart') { SCENE.pulse = SCENE.now; S.bump = Math.max(S.bump, 1.4); }
  else if (name === 'impact' || name === 'organ') { S.shake = Math.max(S.shake, .5); S.bump = Math.max(S.bump, 2); S.flash = Math.max(S.flash, .25); }
  else { const ac = actx; actx = null; try { fire(name); } finally { actx = ac; } }   // doar partea vizuală: sunetul e deja programat
}
const _fireOrig = fire;
fire = function (name) { if (['thunder', 'heart', 'impact', 'organ'].includes(name)) { if (actx && SFX[name]) SFX[name](aNow()); fireVisual(name); return; } _fireOrig(name); };

/* ---------- sunete noi (sintetizate) ---------- */
Object.assign(SFX, {
  thunder: t => {
    noiseHit(t, .09, .55, 'highpass', 2500); noiseHit(t + .02, .25, .4, 'bandpass', 900, .7);
    const f = noiseHit(t + .05, 2.6, .55, 'lowpass', 900, .5, 0, fxBus, .04); f.frequency.setValueAtTime(900, t + .05); f.frequency.exponentialRampToValueAtTime(90, t + 2.4);
    tone('sine', 70, 30, t + .03, 1.8, .5);
    for (let i = 0; i < 5; i++) noiseHit(t + .3 + i * .27 + Math.random() * .1, .4, .18, 'lowpass', 300 + Math.random() * 200);
  },
  heart: t => { tone('sine', 62, 40, t, .16, .9); noiseHit(t, .05, .15, 'lowpass', 160); tone('sine', 55, 36, t + .2, .2, .7); },
  howl: t => {
    const o = actx.createOscillator(); o.type = 'triangle';
    o.frequency.setValueAtTime(330, t); o.frequency.exponentialRampToValueAtTime(620, t + .5); o.frequency.setValueAtTime(620, t + 1.1); o.frequency.exponentialRampToValueAtTime(400, t + 2.1);
    const v = actx.createOscillator(), vg = actx.createGain(); v.frequency.value = 5.5; vg.gain.value = 9; v.connect(vg); vg.connect(o.frequency);
    const bp = actx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 900; bp.Q.value = .8;
    const g = actx.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.28, t + .35); g.gain.setValueAtTime(.28, t + 1.3); g.gain.exponentialRampToValueAtTime(.0001, t + 2.2);
    const pan = actx.createStereoPanner(); pan.pan.value = -.4;
    o.connect(bp); bp.connect(g); g.connect(pan); pan.connect(fxBus); o.start(t); v.start(t); o.stop(t + 2.3); v.stop(t + 2.3);
  },
  organ: t => {
    const play = (fs, t0, d, pk) => { const lp = actx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2600; lp.connect(envGain(t0, .015, pk, d, fxBus)); for (const f of fs) for (const [m, ty] of [[1, 'sawtooth'], [2, 'square'], [.5, 'sine']]) { const o = actx.createOscillator(); o.type = ty; o.frequency.value = f * m; o.connect(lp); o.start(t0); o.stop(t0 + d + .1); } };
    play([880], t, .09, .08); play([783.99], t + .1, .09, .08); play([880], t + .2, .5, .08);
    play([293.66, 349.23, 440, 587.33], t + .75, 1.6, .05); play([73.42, 146.83], t + .75, 1.6, .12);
  },
  squeak: t => { for (let i = 0; i < 6; i++) { const t0 = t + i * .11 + Math.random() * .05; tone('sine', 5200 + Math.random() * 1500, 3600, t0, .05, .035); } noiseHit(t, .8, .06, 'bandpass', 2200, 2, 0, panner(t, -.9, .9, .8), .2); },
  creak: t => { const f = noiseHit(t, 1.1, .22, 'bandpass', 500, 18, 0, fxBus, .2); f.frequency.setValueAtTime(400, t); f.frequency.linearRampToValueAtTime(900, t + .5); f.frequency.linearRampToValueAtTime(600, t + 1.1); const o = tone('sawtooth', 70, 95, t, 1.1, .06, fxBus, .2); },
  riser: t => { noiseHit(t, 1.2, .25, 'bandpass', 300, 2, 4800, fxBus, 1.0); tone('sawtooth', 110, 440, t, 1.1, .05, fxBus, .9); },
  impact: t => { tone('sine', 90, 28, t, 1.2, 1); noiseHit(t, .5, .5, 'lowpass', 700); noiseHit(t, .06, .3, 'highpass', 3000); },
  chime: t => { [1174.66, 1396.91, 1760, 2349.32].forEach((f, i) => tone('sine', f, 0, t + i * .12, 1.2, .07)); },
});
// muzică de groază pentru episoadele cu music: 'spooky' (doar la randarea offline, cu ducking pe voce)
function spookyBed(t0, total, dest) {
  const dr = actx.createGain(); dr.gain.value = .55; dr.connect(dest);
  const lp = actx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 320; lp.Q.value = 3; lp.connect(dr);
  const lfo = actx.createOscillator(), lg = actx.createGain(); lfo.frequency.value = .12; lg.gain.value = 140; lfo.connect(lg); lg.connect(lp.frequency); lfo.start(t0); lfo.stop(t0 + total);
  for (const [f, d] of [[73.42, 0], [73.9, 0], [110, 0], [146.83, 3]]) { const o = actx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = d; const g = actx.createGain(); g.gain.value = f > 140 ? .05 : .12; o.connect(g); g.connect(lp); o.start(t0); o.stop(t0 + total); }
  const BOX = [587.33, 698.46, 880, 1108.73, 1174.66, 880, 698.46, 659.25];
  for (let k = 0, t = t0 + 1; t < t0 + total - 1; k++, t += .55) {
    if (k % 16 < 8 || k % 2 === 0) tone('triangle', BOX[k % 8] * (k % 32 >= 16 ? 1 : 1), 0, t, 1.1, .035, dest);
    if (k % 8 === 0) tone('sine', 73.42 * (k % 32 >= 16 ? 1.189 : 1), 0, t, 2.6, .12, dest, .08);
  }
}
const _offStart = window.offlineStart;
window.offlineStart = cfg => {
  const n = _offStart(cfg);
  SCENE.timers = []; SCENE.bolt = null; SCENE.pulse = -9; SCENE.atmo = { from: 0, to: 0, t0: 0, d: .6 };
  const EP = S.ep && EPISODES[S.ep.scene];
  if (EP && EP.night) SCENE.atmo = { from: 1, to: 1, t0: 0, d: .1 };
  if (EP && EP.music === 'spooky') {
    const g = actx.createGain(); g.gain.value = .34; g.connect(fxBus);
    spookyBed(.05, cfg.total + .5, g);
    cfg.env.forEach((e, f) => { if (f % 2 === 0) g.gain.setTargetAtTime(.34 * (1 - .55 * Math.min(1, e * 1.5)), f / cfg.fps, .08); });
    g.gain.setTargetAtTime(.0001, cfg.total - .3, .3);
  }
  return n;
};

/* ---------- straturile de atmosferă ---------- */
const STARS = (() => { const r = seeded(77); return [...Array(70)].map(() => ({ x: r() * 1300 - 110, y: r() * 1000 - 60, s: 2 + r() * 4, p: r() * 9 })); })();
function drawNightBack(t, n) {
  if (n <= .01) return;
  ctx.save(); ctx.globalAlpha = n;
  const g = ctx.createLinearGradient(0, -200, 0, 1500); g.addColorStop(0, '#0b1030'); g.addColorStop(.6, '#2a2150'); g.addColorStop(1, '#3d2a55');
  ctx.fillStyle = g; ctx.fillRect(-300, -300, 1700, 2600);
  for (const st of STARS) { ctx.globalAlpha = n * (.4 + .6 * Math.abs(Math.sin(t * 1.3 + st.p))); ctx.fillStyle = '#fff'; circ(st.x, st.y, st.s * .6); ctx.fill(); }
  ctx.globalAlpha = n;
  const mx = 840, my = 300, gl = ctx.createRadialGradient(mx, my, 60, mx, my, 330); gl.addColorStop(0, 'rgba(255,248,214,.45)'); gl.addColorStop(1, 'rgba(255,248,214,0)'); ctx.fillStyle = gl; ctx.fillRect(mx - 340, my - 340, 680, 680);
  circ(mx, my, 110); ctx.fillStyle = '#fff4cf'; ctx.fill();
  ctx.fillStyle = 'rgba(210,195,150,.5)'; for (const [x, y, r] of [[-30, -20, 22], [35, 25, 16], [10, 55, 12], [-45, 40, 10]]) { circ(mx + x, my + y, r); ctx.fill(); }
  ctx.restore();
}
function drawBolt(t) {
  const B = SCENE.bolt; if (!B) return; const a = t - B.t; if (a > .35) return;
  if (a > .12 && a < .2) return; // pâlpâie
  const r = seeded(B.seed); ctx.save(); ctx.globalAlpha = 1 - a / .35;
  const pts = [[B.x, -100]]; let x = B.x, y = -100; while (y < 760) { y += 60 + r() * 50; x += (r() - .5) * 130; pts.push([x, y]); }
  for (const [lw, c] of [[30, 'rgba(160,190,255,.35)'], [12, '#dfe8ff'], [5, '#fff']]) { ctx.strokeStyle = c; ctx.lineWidth = lw; ctx.lineJoin = 'miter'; ctx.beginPath(); pts.forEach(([px, py], i) => i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)); ctx.stroke(); }
  ctx.restore();
}
function drawFog(t, n) {
  if (n <= .01) return;
  ctx.save();
  for (let L = 0; L < 3; L++) for (let i = 0; i < 7; i++) {
    const x = ((i * 260 + t * (25 + L * 18) * (L % 2 ? -1 : 1)) % 1820 + 1820) % 1820 - 370, y = 1010 + L * 45 + Math.sin(t * .6 + i) * 12;
    const g = ctx.createRadialGradient(x, y, 10, x, y, 230); g.addColorStop(0, `rgba(220,215,240,${.22 * n})`); g.addColorStop(1, 'rgba(220,215,240,0)');
    ctx.fillStyle = g; ctx.fillRect(x - 240, y - 240, 480, 480);
  }
  ctx.restore();
}
function drawPulse(t) {
  const a = t - SCENE.pulse; if (a < 0 || a > .7) return;
  const k = Math.sin(clamp(a / .7, 0, 1) * Math.PI) * (1 - a / .7 * .4);
  const g = ctx.createRadialGradient(540, 860, 380, 540, 860, 1100); g.addColorStop(0, 'rgba(180,0,30,0)'); g.addColorStop(1, `rgba(180,0,30,${.42 * k})`);
  ctx.fillStyle = g; ctx.fillRect(-300, -300, 1700, 2600);
}
const _dpl = drawPropLayer;
drawPropLayer = function (t) {
  const ep = S.ep || S.preview;
  if (!(ep && ep.scene && EPISODES[ep.scene])) return _dpl(t);
  SCENE.now = t;
  SCENE.timers = SCENE.timers.filter(tm => { if (t >= tm.at) { tm.fn(); return false; } return true; });
  const n = nightAmt(t);
  drawNightBack(t, n); drawBolt(t);
  _dpl(t);
  drawFog(t, n); drawPulse(t);
};

/* ---------- elemente pentru „Castelul lui Dracula” ---------- */
function batShape(t, sd) {
  const fl = Math.sin(t * 18 + sd) ; ctx.fillStyle = '#16121f'; ctx.strokeStyle = '#16121f';
  for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(s * 40, -40 * fl - 20, s * 90, -30 * fl); ctx.quadraticCurveTo(s * 75, -10 * fl + 6, s * 62, 4 - 8 * fl); ctx.quadraticCurveTo(s * 48, -4 * fl + 8, s * 34, 12 - 6 * fl); ctx.quadraticCurveTo(s * 20, 4, 0, 10); ctx.closePath(); ctx.fill(); }
  ell(0, 4, 16, 22); ctx.fill(); for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 5, -12); ctx.lineTo(s * 13, -28); ctx.lineTo(s * 15, -8); ctx.fill(); }
  ctx.fillStyle = '#ff4d4d'; circ(-6, -4, 3); ctx.fill(); circ(6, -4, 3); ctx.fill();
}
function drawBranCastle(t, o) {
  // stânca
  ctx.beginPath(); ctx.moveTo(-360, 0); ctx.lineTo(-300, -120); ctx.lineTo(-220, -170); ctx.lineTo(-60, -200); ctx.lineTo(120, -190); ctx.lineTo(260, -150); ctx.lineTo(330, -90); ctx.lineTo(380, 0); ctx.closePath(); stroke8('#8a7a6a', 8);
  ctx.strokeStyle = 'rgba(59,38,32,.35)'; ctx.lineWidth = 5; seg(-250, -60, -150, -150); seg(80, -120, 180, -60); seg(-40, -40, 40, -150);
  const W = '#f3eee4', R = '#b4532a', win = o.lights ? '#ffd76a' : '#4a3a4a';
  const tower = (x, y, w, h, rh, round) => { rr(x - w / 2, y - h, w, h, 6); stroke8(W, 7); ctx.beginPath(); ctx.moveTo(x - w / 2 - 14, y - h); ctx.lineTo(x, y - h - rh); ctx.lineTo(x + w / 2 + 14, y - h); ctx.closePath(); stroke8(R, 7); for (let k = 0; k < Math.floor(h / 90); k++) { rr(x - 12, y - h + 40 + k * 80, 24, 36, 10); ctx.fillStyle = win; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 4; ctx.stroke(); } };
  rr(-230, -380, 460, 200, 8); stroke8(W, 8);
  ctx.beginPath(); ctx.moveTo(-250, -380); ctx.lineTo(-160, -470); ctx.lineTo(160, -470); ctx.lineTo(250, -380); ctx.closePath(); stroke8(R, 8);
  for (let x = -180; x <= 180; x += 72) { rr(x - 14, -330, 28, 40, 10); ctx.fillStyle = win; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 4; ctx.stroke(); }
  tower(-230, -200, 110, 330, 120); tower(220, -190, 120, 380, 150); tower(40, -380, 90, 200, 110);
  if (o.lights) { const g = ctx.createRadialGradient(0, -300, 40, 0, -300, 520); g.addColorStop(0, 'rgba(255,215,106,.18)'); g.addColorStop(1, 'rgba(255,215,106,0)'); ctx.fillStyle = g; ctx.fillRect(-520, -820, 1040, 1040); }
  if (o.gift) { const k = easeOutBack(clamp((t - (o._g ?? (o._g = t)) - .3) / .4, 0, 1)); ctx.save(); ctx.scale(k, k); ctx.strokeStyle = '#e5484d'; ctx.lineWidth = 34; seg(-380, -280, 380, -280); seg(0, -620, 0, 0); ctx.translate(0, -620); for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(s * 70, -20, 80, 45, s * -.4, 0, TAU); stroke8('#e5484d', 7); } circ(0, -10, 26); stroke8('#c9363d', 6); ctx.restore(); }
}
const RO = [[-300, -60], [-250, -140], [-170, -190], [-60, -240], [60, -260], [170, -250], [240, -200], [290, -130], [320, -40], [360, 20], [330, 80], [250, 110], [150, 170], [40, 190], [-80, 170], [-180, 130], [-260, 80], [-320, 20]];
Object.assign(E, {
  bran(e, a, t) { drawBranCastle(t, e.o); },
  poenari(e, a, t) {
    ctx.beginPath(); ctx.moveTo(-420, 0); ctx.lineTo(-120, -560); ctx.lineTo(-40, -600); ctx.lineTo(60, -590); ctx.lineTo(140, -540); ctx.lineTo(420, 0); ctx.closePath(); stroke8('#5f7a5a', 8);
    ctx.fillStyle = '#4f6a4a'; for (let i = 0; i < 14; i++) { const x = -360 + i * 55, y = -30 - Math.min(i, 13 - i) * 40; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 26, y - 70); ctx.lineTo(x + 52, y); ctx.closePath(); ctx.fill(); }
    // ruine
    for (const [x, h] of [[-110, 120], [-50, 80], [10, 140], [70, 70], [120, 100]]) { rr(x - 28, -590 - h, 56, h, 4); stroke8('#c9bfae', 6); ctx.fillStyle = '#c9bfae'; for (let k = -1; k <= 1; k += 2) ctx.fillRect(x + k * 14 - 7, -590 - h - 18, 14, 20); }
    // treptele în zigzag
    const k = clamp(a / 2.2, 0, 1); ctx.strokeStyle = '#f5c518'; ctx.lineWidth = 9; ctx.setLineDash([16, 10]); ctx.beginPath(); ctx.moveTo(-300, -10);
    const Z = [[-300, -10], [120, -110], [-200, -220], [90, -320], [-130, -420], [40, -520], [-20, -580]];
    const tot = Z.length - 1, upto = k * tot; for (let i = 1; i <= Math.floor(upto); i++) ctx.lineTo(...Z[i]); if (upto % 1 && Math.floor(upto) < tot) { const [x0, y0] = Z[Math.floor(upto)], [x1, y1] = Z[Math.floor(upto) + 1], f = upto % 1; ctx.lineTo(lerp(x0, x1, f), lerp(y0, y1, f)); }
    ctx.stroke(); ctx.setLineDash([]);
  },
  counter(e, a, t) {
    const v = Math.round(lerp(e.o.from || 0, e.o.to || 100, easeOut(clamp((a - (e.o.wait || 0)) / (e.o.d || 2), 0, 1))));
    bigText((e.o.plain ? String(v) : v.toLocaleString('ro-RO')) + (e.o.suffix || ''), 0, 0, e.o.size || 120, e.o.color || YEL, 900, 18);
    if (e.o.label) bigText(e.o.label, 0, (e.o.size || 120) * .8, 52, '#fff', 800, 12);
  },
  book(e, a, t) {
    ctx.rotate(Math.sin(t * 1.8) * .04 - .06);
    rr(-210, -290, 420, 580, 18); stroke8('#5a0f18', 9); rr(-190, -280, 30, 560, 8); ctx.fillStyle = '#3a0a10'; ctx.fill();
    rr(-140, -230, 320, 460, 10); ctx.strokeStyle = '#e0b13a'; ctx.lineWidth = 5; ctx.stroke();
    bigText(e.o.title || 'DRACULA', 20, -110, 70, '#f3e6c0', 300, 10);
    drawEmoji('🦇', 20, 20, 120);
    bigText(e.o.author || 'BRAM STOKER', 20, 150, 34, '#e0b13a', 280, 7); bigText(e.o.year || '1897', 20, 200, 34, '#e0b13a', 280, 7);
  },
  romania(e, a, t) {
    ctx.beginPath(); RO.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath(); stroke8('#f6d58a', 9);
    ctx.strokeStyle = 'rgba(59,38,32,.25)'; ctx.lineWidth = 5; ctx.setLineDash([12, 10]); ctx.beginPath(); ctx.moveTo(-220, 60); ctx.quadraticCurveTo(-40, -40, 120, 10); ctx.quadraticCurveTo(200, -60, 230, -180); ctx.stroke(); ctx.setLineDash([]);
    const pin = (x, y, c, lab, d) => { const k = easeOutBack(clamp((a - d) / .35, 0, 1)); if (k <= 0) return; ctx.save(); ctx.translate(x, y); ctx.scale(k, k); const yy = -60 - Math.abs(Math.sin(t * 3 + x)) * 10; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-22, yy); ctx.arc(0, yy, 22, Math.PI, 0); ctx.closePath(); stroke8(c, 6); circ(0, yy, 8); ctx.fillStyle = '#fff'; ctx.fill(); ctx.restore(); if (lab) drawTag(lab, x, y + 40, 30, c === RED ? 'rosu' : 'albastru', 0); };
    for (const P of e.o.pins || []) pin(P.x, P.y, P.c || RED, P.label, P.d || 0);
    if (e.o.x2) { const k = clamp((a - e.o.x2) / .3, 0, 1); ctx.strokeStyle = '#d62f3a'; ctx.lineWidth = 34; ctx.lineCap = 'round'; seg(-260, -200, lerp(-260, 260, k), lerp(-200, 160, k)); if (k >= 1) seg(260, -200, lerp(260, -260, clamp((a - e.o.x2 - .3) / .3, 0, 1)), lerp(-200, 160, clamp((a - e.o.x2 - .3) / .3, 0, 1))); }
  },
  bats(e, a, t) {
    const n = e.o.n || 8, r = seeded(e.o.seed || 5), dur = e.o.dur || 2.2;
    for (let i = 0; i < n; i++) {
      const d = r() * .6, sp = .8 + r() * .5, k = (a - d) / dur * sp; if (k < 0 || k > 1.15) continue;
      const y0 = (r() - .5) * (e.o.h || 700), x = lerp(-900, 900, k) * (e.o.dir || 1), y = y0 + Math.sin(k * 9 + i) * 70 - k * 120, s = .55 + r() * .7;
      ctx.save(); ctx.translate(x, y); ctx.scale(s, s); batShape(t, i * 2); ctx.restore();
    }
  },
  bat(e, a, t) { ctx.translate(Math.sin(t * 1.7) * 30, Math.sin(t * 2.6) * 22); batShape(t, e.x); },
  heart(e, a, t) {
    const ph = (t * 1.25) % 1, b = 1 + .12 * Math.exp(-ph * 14) + .07 * Math.exp(-Math.max(0, ph - .22) * 14) * (ph > .22 ? 1 : 0);
    if (e.o.casket) { rr(-230, 60, 460, 170, 18); stroke8('#c9ccd4', 8); rr(-250, 30, 500, 50, 14); stroke8('#dfe2e8', 7); ctx.strokeStyle = 'rgba(59,38,32,.3)'; ctx.lineWidth = 4; for (let x = -180; x <= 180; x += 60) { circ(x, 145, 16); ctx.stroke(); } }
    const gl = ctx.createRadialGradient(0, -120, 30, 0, -120, 300); gl.addColorStop(0, 'rgba(255,90,110,.45)'); gl.addColorStop(1, 'rgba(255,90,110,0)'); ctx.fillStyle = gl; ctx.fillRect(-320, -440, 640, 640);
    ctx.save(); ctx.translate(0, -120); ctx.scale(b * 1.25, b * 1.25);
    ctx.beginPath(); ctx.moveTo(0, 90); ctx.bezierCurveTo(-170, -10, -110, -150, 0, -70); ctx.bezierCurveTo(110, -150, 170, -10, 0, 90); ctx.closePath(); stroke8('#e0304a', 8);
    ctx.fillStyle = 'rgba(255,255,255,.5)'; ell(-55, -55, 22, 13); ctx.fill(); ctx.restore();
  },
  barrier(e, a, t) {
    rr(160, -300, 220, 300, 14); stroke8('#d8c8a8', 8); rr(185, -270, 170, 90, 8); stroke8('#cfe8f0', 5);
    ctx.beginPath(); ctx.moveTo(140, -300); ctx.lineTo(270, -380); ctx.lineTo(400, -300); ctx.closePath(); stroke8('#b4532a', 7);
    drawTag(e.o.label || 'VAMĂ', 270, -150, 50, 'galben', 0, 'center', 300);
    rr(-40, -110, 50, 110, 8); stroke8('#6b6b6b', 6);
    const k = e.o.down ? easeOutBack(clamp((a - (e.o.downAt || .6)) / .4, 0, 1)) : 0, g = lerp(-1.25, 0, k);
    ctx.save(); ctx.translate(-15, -90); ctx.rotate(g); rr(-430, -16, 440, 32, 14); stroke8('#fff', 6); ctx.fillStyle = '#e5484d'; for (let x = -410; x < 0; x += 80) ctx.fillRect(x, -14, 40, 28); ctx.restore();
  },
  fridge(e, a, t) {
    rr(-230, -560, 460, 560, 34); stroke8('#f4f6f8', 9); ctx.strokeStyle = OUT; ctx.lineWidth = 6; seg(-230, -380, 230, -380); rr(150, -520, 20, 100, 10); ctx.stroke(); rr(150, -340, 20, 160, 10); ctx.stroke();
    const M = e.o.items || ['🧛', '🦇', '🏰', '🧄', '🩸', '🧛'], r = seeded(4);
    M.forEach((m, i) => { const k = easeOutBack(clamp((a - .2 - i * .15) / .3, 0, 1)); if (k <= 0) return; const x = -140 + (i % 3) * 120, y = -480 + Math.floor(i / 3) * 210 + (i > 2 ? 130 : 0); ctx.save(); ctx.translate(x, y); ctx.rotate((r() - .5) * .4); ctx.scale(k, k); rr(-50, -50, 100, 100, 16); stroke8(['#ffd54f', '#81d4fa', '#ef9a9a', '#a5d6a7', '#ce93d8', '#ffcc80'][i % 6], 5); drawEmoji(m, 0, 4, 64); ctx.restore(); });
  },
  bloc(e, a, t) {
    rr(-300, -900, 600, 900, 6); stroke8('#b9b4ad', 8);
    ctx.strokeStyle = 'rgba(59,38,32,.25)'; ctx.lineWidth = 4; for (let y = -900; y < 0; y += 150) seg(-300, y, 300, y);
    for (let f = 0; f < 6; f++) for (let c = 0; c < 4; c++) {
      const x = -230 + c * 140, y = -860 + f * 150, lit = e.o.lit && f === 6 - 1 - (e.o.floor ?? 4) + 1 - 1 && c === 2;
      rr(x, y, 90, 90, 6); ctx.fillStyle = lit ? '#ffd76a' : (e.o.night ? '#2c2a44' : '#9ec9e6'); ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 5; ctx.stroke(); ctx.lineWidth = 3; seg(x + 45, y, x + 45, y + 90);
      if (lit) { ctx.save(); ctx.beginPath(); ctx.rect(x, y, 90, 90); ctx.clip(); ctx.fillStyle = '#1b1426'; ctx.translate(x + 45, y + 95); ctx.scale(.35, .35); ell(0, -120, 70, 80); ctx.fill(); rr(-90, -60, 180, 140, 40); ctx.fill(); if (e.o.fangs !== false) { ctx.fillStyle = '#fff'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 14 - 7, -95); ctx.lineTo(s * 14 + 7, -95); ctx.lineTo(s * 14, -70); ctx.fill(); } } ctx.restore(); }
    }
    rr(-60, -110, 120, 110, 8); stroke8('#7a5a3a', 6);
  },
});


/* =========================================================
   Muzici de fundal pe episod (music: 'spooky' | 'taiko' | 'baroc')
   și elemente pentru „Poenaru” și „Onoda”
   ========================================================= */
function taikoBed(t0, total, dest) {
  const PENTA = [293.66, 349.23, 392, 440, 523.25, 587.33, 698.46];
  const beat = 60 / 84;
  for (let k = 0, t = t0 + .5; t < t0 + total - .5; k++, t += beat / 2) {
    const b = k % 16;
    if (b === 0 || b === 6 || b === 10) { tone('sine', 110, 45, t, .5, .5, dest); noiseHit(t, .12, .12, 'lowpass', 400, 1, 0, dest); }
    if (b === 4 || b === 12) { tone('sine', 180, 90, t, .18, .22, dest); noiseHit(t, .05, .08, 'bandpass', 1500, 2, 0, dest); }
    if (b % 2 === 1) noiseHit(t, .03, .025, 'highpass', 6000, 1, 0, dest);
    if (k % 4 === 0 && (k / 4) % 8 !== 7) { const n = PENTA[(k * 3 + (k >> 4)) % PENTA.length]; const o = tone('triangle', n, 0, t + .02, beat * 1.6, .05, dest, .06); }
  }
  const lp = actx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 260; lp.connect(dest);
  for (const f of [73.42, 110]) { const o = actx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; const g = actx.createGain(); g.gain.value = .05; o.connect(g); g.connect(lp); o.start(t0); o.stop(t0 + total); }
}
function barocBed(t0, total, dest) {
  // clavecin jucăuș: arpegii în Do major / La minor / Fa / Sol
  const CH = [[261.63, 329.63, 392, 523.25], [220, 261.63, 329.63, 440], [174.61, 220, 261.63, 349.23], [196, 246.94, 293.66, 392]];
  const st = 60 / 112 / 2;
  for (let k = 0, t = t0 + .3; t < t0 + total - .5; k++, t += st) {
    const c = CH[Math.floor(k / 8) % 4], n = c[[0, 2, 1, 3, 2, 1, 3, 2][k % 8]];
    tone('square', n * 2, 0, t, .14, .018, dest, .002); tone('triangle', n * 2, 0, t, .2, .03, dest, .002);
    if (k % 8 === 0) tone('triangle', c[0] / 2, 0, t, st * 7, .09, dest, .01);
    if (k % 8 === 4) tone('triangle', c[2] / 2, 0, t, st * 3, .06, dest, .01);
  }
}
const _offStart2 = window.offlineStart;
window.offlineStart = cfg => {
  const n = _offStart2(cfg);
  const EP = S.ep && EPISODES[S.ep.scene], BED = { taiko: taikoBed, baroc: barocBed };
  if (EP && BED[EP.music]) {
    const lvl = EP.musicLevel || .32, g = actx.createGain(); g.gain.value = lvl; g.connect(fxBus);
    BED[EP.music](.05, cfg.total + .5, g);
    cfg.env.forEach((e, f) => { if (f % 2 === 0) g.gain.setTargetAtTime(lvl * (1 - .55 * Math.min(1, e * 1.5)), f / cfg.fps, .08); });
    g.gain.setTargetAtTime(.0001, cfg.total - .3, .3);
  }
  return n;
};
Object.assign(SFX, {
  jungle: t => { for (let i = 0; i < 9; i++) { const t0 = t + i * .28 + Math.random() * .12, f = 1800 + Math.random() * 1800; tone('sine', f, f * 1.4, t0, .07, .05); tone('sine', f * 1.3, f, t0 + .08, .06, .04); } noiseHit(t, 2.4, .05, 'bandpass', 5200, 6, 0, fxBus, .4); },
  paper: t => { for (let i = 0; i < 6; i++) noiseHit(t + i * .09 + Math.random() * .05, .08, .1, 'bandpass', 2500 + Math.random() * 2000, 1.5); },
  taiko: t => { tone('sine', 95, 40, t, .7, .9); noiseHit(t, .15, .3, 'lowpass', 500); tone('sine', 95, 40, t + .32, .5, .6); },
  scribble: t => { for (let i = 0; i < 10; i++) noiseHit(t + i * .07, .06, .07, 'bandpass', 3000 + (i % 3) * 600, 3); },
  choo: t => { for (let i = 0; i < 4; i++) noiseHit(t + i * .22, .16, .22, 'bandpass', 900, 1.2); tone('sine', 523.25, 0, t + 1, .5, .12); tone('sine', 659.25, 0, t + 1, .5, .1); },
});

/* --- „Poenaru” --- */
function drawQuill(t, ink) {
  ctx.save(); ctx.rotate(-.6);
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-60, -200, -10, -420); ctx.quadraticCurveTo(70, -230, 20, 0); ctx.closePath(); stroke8('#f7f5ef', 7);
  ctx.strokeStyle = 'rgba(59,38,32,.35)'; ctx.lineWidth = 3; for (let y = -60; y > -400; y -= 26) seg(8, y, -40 + y * -.02, y - 30);
  ctx.strokeStyle = OUT; ctx.lineWidth = 5; seg(10, -10, 4, -380);
  if (ink) { ctx.save(); ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-60, -200, -10, -420); ctx.quadraticCurveTo(70, -230, 20, 0); ctx.closePath(); ctx.clip(); ctx.fillStyle = 'rgba(40,60,160,.55)'; ctx.fillRect(-80, -180 - Math.sin(t * 2) * 10, 200, 200); ctx.restore(); }
  ctx.beginPath(); ctx.moveTo(4, 0); ctx.lineTo(16, 0); ctx.lineTo(10, 30); ctx.closePath(); stroke8('#c9a24a', 4);
  ctx.restore();
}
Object.assign(E, {
  quill(e, a, t) {
    const W = e.o.write;
    if (W) { const k = clamp((a - .3) / 1.6, 0, 1), pts = []; for (let i = 0; i <= 80 * k; i++) { const u = i / 80; pts.push([-280 + u * 520, 60 + Math.sin(u * 28) * 26 * Math.sin(u * 7 + 1)]); } ctx.strokeStyle = '#2a3a8a'; ctx.lineWidth = 8; ctx.lineCap = 'round'; ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke(); const p = pts[pts.length - 1] || [-280, 60]; ctx.translate(p[0], p[1]); }
    else ctx.translate(0, Math.sin(t * 2) * 10);
    drawQuill(t, e.o.ink);
    if (e.o.dip) { const k = (t * 1.3) % 1, dy = Math.sin(k * Math.PI) * 90; ctx.translate(0, -dy); }
  },
  inkwell(e, a, t) {
    ctx.beginPath(); ctx.moveTo(-110, 0); ctx.lineTo(-90, -130); ctx.lineTo(90, -130); ctx.lineTo(110, 0); ctx.closePath(); stroke8('#3a4a6e', 8);
    rr(-55, -175, 110, 50, 10); stroke8('#2a3550', 7); ell(0, -175, 46, 12); ctx.fillStyle = '#10163a'; ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.35)'; ell(-50, -80, 14, 34); ctx.fill();
  },
  fpen(e, a, t) {
    ctx.rotate(-.7 + Math.sin(t * 1.6) * .04);
    rr(-40, -360, 80, 360, 36); stroke8('#1d2a4a', 8); rr(-46, -420, 92, 110, 40); stroke8('#1d2a4a', 8); rr(-48, -330, 96, 22, 6); stroke8('#e0b13a', 5); rr(30, -420, 14, 150, 7); stroke8('#e0b13a', 4);
    ctx.beginPath(); ctx.moveTo(-34, 0); ctx.quadraticCurveTo(-30, 80, 0, 140); ctx.quadraticCurveTo(30, 80, 34, 0); ctx.closePath(); stroke8('#e0b13a', 6); ctx.strokeStyle = OUT; ctx.lineWidth = 4; seg(0, 40, 0, 130); circ(0, 40, 7); ctx.fillStyle = OUT; ctx.fill();
    if (e.o.drip) { const k = (t * .9) % 1; ctx.fillStyle = '#2a3a8a'; ctx.beginPath(); ctx.arc(0, 150 + k * 160, 12 * (1 - k * .3), 0, TAU); ctx.fill(); }
  },
  patent(e, a, t) {
    ctx.rotate(-.03 + Math.sin(t * 1.4) * .01);
    rr(-300, -400, 600, 800, 12); stroke8('#f4ead2', 8); rr(-270, -370, 540, 740, 6); ctx.strokeStyle = '#b08a4a'; ctx.lineWidth = 4; ctx.stroke();
    bigText('BREVET', 0, -300, 72, '#c9463d', 480, 10); bigText(e.o.nr || 'NR. 3208', 0, -220, 40, '#fff', 460, 8);
    ctx.fillStyle = 'rgba(59,38,32,.55)'; for (let y = -150; y < 180; y += 46) rr(-220, y, 440 - (y % 92 ? 80 : 0), 14, 7), ctx.fill();
    bigText(e.o.date || '25 MAI 1827', 0, 250, 44, YEL, 460, 8);
    const k = clamp((a - (e.o.sealAt ?? .8)) / .25, 0, 1); if (k > 0) { ctx.save(); ctx.translate(170, 300); ctx.scale(lerp(2, 1, k), lerp(2, 1, k)); ctx.globalAlpha *= k; circ(0, 0, 70); stroke8('#c9463d', 6); bigText('★', 0, 4, 60, YEL, 100, 6); ctx.restore(); }
  },
  pixsfoara(e, a, t) {
    rr(-320, -40, 640, 60, 10); stroke8('#c9b08a', 7); drawTag('GHIȘEU', -150, -110, 40, 'albastru', -.03);
    ctx.strokeStyle = '#8a7a5a'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(200, -10); ctx.quadraticCurveTo(140 + Math.sin(t * 3) * 20, 120, 60, 40); ctx.stroke();
    ctx.save(); ctx.translate(60, 40); ctx.rotate(-1.1 + Math.sin(t * 3) * .1); rr(-14, -150, 28, 150, 10); stroke8('#3d8bfd', 5); ctx.beginPath(); ctx.moveTo(-10, 0); ctx.lineTo(10, 0); ctx.lineTo(0, 26); ctx.closePath(); stroke8('#ddd', 3); ctx.restore();
    if (e.o.fail && a > .8) { bigText('NU SCRIE!', 120, -230, 64, RED, 500, 12); }
  },
});

/* --- „Onoda” --- */
function leaf(x, y, r, len, col) { ctx.save(); ctx.translate(x, y); ctx.rotate(r); ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(len * .45, -len * .28, len, 0); ctx.quadraticCurveTo(len * .45, len * .28, 0, 0); ctx.closePath(); ctx.fillStyle = col; ctx.fill(); ctx.strokeStyle = 'rgba(20,40,20,.6)'; ctx.lineWidth = 4; ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(len * .9, 0); ctx.stroke(); ctx.restore(); }
Object.assign(E, {
  jungle(e, a, t) {
    // fundal verde + frunze mari pe margini (se folosește cu z negativ, iar „frame” cu z mare)
    if (!e.o.frame) { const g = ctx.createLinearGradient(0, -1000, 0, 1200); g.addColorStop(0, '#1f5a3a'); g.addColorStop(1, '#0f3a24'); ctx.fillStyle = g; ctx.fillRect(-900, -1300, 1800, 2700); ctx.fillStyle = 'rgba(255,240,170,.08)'; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(-300 + i * 180, -1200); ctx.lineTo(-200 + i * 180, -1200); ctx.lineTo(100 + i * 220, 1000); ctx.lineTo(-60 + i * 220, 1000); ctx.closePath(); ctx.fill(); } }
    const r = seeded(e.o.seed || 8), C = ['#2e7d4a', '#3f9b5a', '#1f6a3e', '#56b06e'];
    for (let i = 0; i < (e.o.n || 26); i++) { const side = i % 4, sw = Math.sin(t * 1.5 + i) * .05; let x, y, rot; if (side === 0) { x = -620; y = -900 + r() * 1800; rot = (r() - .5) * 1.2 + sw; } else if (side === 1) { x = 620; y = -900 + r() * 1800; rot = Math.PI + (r() - .5) * 1.2 + sw; } else if (side === 2) { x = -600 + r() * 1200; y = -1000; rot = Math.PI / 2 + (r() - .5) * 1.2 + sw; } else { x = -600 + r() * 1200; y = 1000; rot = -Math.PI / 2 + (r() - .5) * 1 + sw; } leaf(x, y, rot, 260 + r() * 260, C[i % 4]); }
  },
  rain(e, a, t) { ctx.strokeStyle = 'rgba(200,220,255,.45)'; ctx.lineWidth = 4; const r = seeded(3); for (let i = 0; i < 90; i++) { const x = r() * 1400 - 700, sp = 1400 + r() * 600, y = ((r() * 2400 + t * sp) % 2400) - 1200; seg(x, y, x - 14, y + 50); } },
  leaflets(e, a, t) {
    const r = seeded(e.o.seed || 6);
    for (let i = 0; i < (e.o.n || 14); i++) { const d = r() * 1.2, x0 = (r() - .5) * 900, sp = 260 + r() * 160, y = -900 + (a - d) * sp; if (a < d) continue; const x = x0 + Math.sin((a - d) * 2.5 + i) * 70; ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin((a - d) * 3 + i) * .6); ctx.scale(1, .6 + .4 * Math.abs(Math.cos((a - d) * 4 + i))); rr(-60, -40, 120, 80, 4); stroke8('#fbf6e6', 4); ctx.fillStyle = 'rgba(59,38,32,.5)'; for (let k = -20; k <= 20; k += 13) ctx.fillRect(-42, k - 3, 84, 6); ctx.restore(); }
  },
  island(e, a, t) {
    rr(-460, -260, 920, 520, 40); stroke8('#5fb8e8', 9);
    ctx.save(); rr(-460, -260, 920, 520, 40); ctx.clip(); ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 5; for (let y = -220; y < 260; y += 60) { ctx.beginPath(); for (let x = -460; x <= 460; x += 20) { const yy = y + Math.sin(x / 40 + t * 2 + y) * 6; x === -460 ? ctx.moveTo(x, yy) : ctx.lineTo(x, yy); } ctx.stroke(); } ctx.restore();
    landBlob(-20, 10, .85, '#7cc576'); for (const [x, y] of [[-70, -40], [40, 20], [-10, 60]]) { ctx.save(); ctx.translate(x, y); ctx.strokeStyle = '#8a5a35'; ctx.lineWidth = 9; seg(0, 0, 6, -70); for (let k = 0; k < 5; k++) leaf(6, -70, -Math.PI / 2 + (k - 2) * .7, 60, '#2e7d4a'); ctx.restore(); }
    if (e.o.label) drawTag(e.o.label, 0, 200, 40, 'verde', 0);
  },
  yeti(e, a, t) {
    ctx.translate(0, Math.sin(t * 2) * 6);
    ctx.beginPath(); for (let i = 0; i <= 40; i++) { const g = i / 40 * TAU, r = (i % 2 ? 190 : 215); ctx.lineTo(Math.cos(g) * r * .8, Math.sin(g) * r - 200); } ctx.closePath(); stroke8('#f1f5fb', 8);
    ell(0, -260, 90, 80); stroke8('#9ab8d6', 6); ctx.fillStyle = OUT; circ(-30, -280, 10); ctx.fill(); circ(30, -280, 10); ctx.fill(); ell(0, -225, 30, 14); ctx.fill();
    for (const s of [-1, 1]) { rr(s * 120 - 30, -200, 60, 180, 30); stroke8('#f1f5fb', 7); }
  },
  sword(e, a, t) { ctx.rotate(-.5); rr(-10, -420, 20, 380, 6); stroke8('#dfe4ea', 5); rr(-46, -48, 92, 22, 8); stroke8('#e0b13a', 5); rr(-14, -30, 28, 130, 10); stroke8('#2b2b2b', 5); ctx.strokeStyle = '#e0b13a'; ctx.lineWidth = 3; for (let y = -20; y < 90; y += 18) seg(-12, y, 12, y + 10); },
});


/* =========================================================
   FORMATUL „v2” (clipuri scurte, ritm de TikTok): titlu-hook pe ecran din primul cadru,
   bară de progres, tranziție cu whoosh la fiecare replică, lovitură sonoră pe cuvintele-cheie,
   întrebare pentru comentarii la final. Se activează cu fmt: 'v2' în episod.
   ========================================================= */
const curEP = () => { const ep = S.ep || S.preview; return ep && EPISODES[ep.scene]; };
const isV2 = () => { const E2 = curEP(); return !!(E2 && E2.fmt === 'v2'); };
Object.assign(SFX, {
  thump: t => { tone('sine', 140, 55, t, .14, .32); noiseHit(t, .03, .06, 'highpass', 5000); },
  swish: t => { const d = Math.random() < .5 ? 1 : -1; noiseHit(t, .22, .22, 'bandpass', 500, 1.2, 5200, panner(t, -.7 * d, .7 * d, .25), .06); tone('sine', 220, 90, t + .12, .18, .12); },
});
window.onKeyword = () => { if (isV2() && PB && actx) SFX.thump(aNow()); };
// tranziție la fiecare replică
const _runBeat2 = runBeat;
runBeat = function (i, t) {
  _runBeat2(i, t);
  if (!isV2() || !PB) return;
  SCENE.trans = { t, k: i };
  if (i > 0) { S.bump = Math.max(S.bump, 2.6); if (actx) SFX.swish(aNow()); }
  else if (actx) { SFX.impact(aNow()); S.shake = Math.max(S.shake, .5); }
};
const _offStart3 = window.offlineStart;
window.offlineStart = cfg => { const n = _offStart3(cfg); SCENE.total = cfg.total; SCENE.trans = null; return n; };
function drawTransition(t) {
  const T = SCENE.trans; if (!T || T.k === 0) return; const a = (t - T.t) / .26; if (a < 0 || a > 1) return;
  const cols = ['#ffc927', '#f6a5b8', '#3d8bfd', '#e5484d'], c = cols[T.k % 4];
  ctx.save(); ctx.fillStyle = c; ctx.globalAlpha = .92;
  const x = lerp(-1500, 1500, easeInOut(a)) * (T.k % 2 ? 1 : -1);
  ctx.translate(540 + x, 960); ctx.rotate(-.35); ctx.fillRect(-260, -1600, 520, 3200); ctx.fillStyle = INK; ctx.fillRect(-290, -1600, 30, 3200); ctx.fillRect(260, -1600, 30, 3200);
  ctx.restore();
}
function drawHookTitle(t) {
  const E2 = curEP(); if (!E2 || !E2.hook) return; const dur = E2.hookDur || 2.4; if (t > dur + .3) return;
  const out = clamp((t - dur) / .3, 0, 1); let y = E2.hookY || 330;
  E2.hook.forEach(([text, col, size, rot], i) => {
    const a = clamp((t - .05 - i * .18) / .22, 0, 1); if (a <= 0) return;
    const T = up(text), sz = fitFont(T, `$px ${CAP}`, size, 980), k = lerp(2.2, 1, easeOut(a)) * (1 - out * .3);
    ctx.save(); ctx.globalAlpha = a * (1 - out); ctx.translate(540, y + sz * .5); ctx.rotate(rot || 0); ctx.scale(k, k);
    ctx.font = `${sz}px ${CAP}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillText(T, 8, 12);
    ctx.lineWidth = sz * .26; ctx.strokeStyle = INK; ctx.strokeText(T, 0, 0);
    ctx.fillStyle = col; ctx.fillText(T, 0, 0); ctx.restore();
    y += sz * 1.02;
  });
}
function drawCTA(t) {
  const E2 = curEP(); if (!E2 || !E2.cta || !SCENE.total) return; const t0 = SCENE.total - (E2.ctaDur || 2.6); if (t < t0) return;
  const a = clamp((t - t0) / .3, 0, 1);
  ctx.save(); ctx.fillStyle = `rgba(29,18,32,${.55 * a})`; ctx.fillRect(-300, -300, 1700, 2600); ctx.restore();
  ctx.save(); ctx.translate(540, 520); const k = easeOutBack(a); ctx.scale(k, k);
  rr(-470, -190, 940, 380, 40); stroke8('#fff', 10);
  ctx.beginPath(); ctx.moveTo(300, 180); ctx.lineTo(420, 300); ctx.lineTo(220, 186); ctx.closePath(); stroke8('#fff', 10); ctx.fillStyle = '#fff'; ctx.fillRect(210, 170, 110, 22);
  drawTag('💬 SCRIE ÎN COMENTARII', 0, -120, 46, 'roz', -.02, 'center', 820);
  const L = fitWrap(up(E2.cta), `$px ${CAP}`, 74, 860, 3, 40);
  L.lines.forEach((ln, i) => bigText(ln, 0, 0 + (i - (L.lines.length - 1) / 2) * L.size * 1.1 + 30, L.size, RED, 860, 12));
  ctx.restore();
  // săgeată spre butonul de comentarii (dreapta)
  const b = Math.sin(t * 9) * 16; ctx.save(); ctx.translate(900 + b, 1180); ctx.globalAlpha = a; ctx.rotate(.5);
  ctx.beginPath(); ctx.moveTo(-90, -30); ctx.lineTo(30, -30); ctx.lineTo(30, -70); ctx.lineTo(110, 0); ctx.lineTo(30, 70); ctx.lineTo(30, 30); ctx.lineTo(-90, 30); ctx.closePath(); stroke8(YEL, 8); ctx.restore();
}
const _dpl2 = drawPropLayer;
drawPropLayer = function (t) { _dpl2(t); if (isV2()) { drawHookTitle(t); drawTransition(t); } };
const _dc2 = drawCaption;
drawCaption = function (t) { const E2 = curEP(); if (isV2() && E2.cta && SCENE.total && OFF && OFF.t > SCENE.total - (E2.ctaDur || 2.6)) return; _dc2(t); };
const _dh2 = drawHeader;
drawHeader = function () {
  _dh2();
  if (!isV2() || !SCENE.total || !OFF) return;
  const k = clamp(OFF.t / SCENE.total, 0, 1);
  ctx.fillStyle = 'rgba(29,18,32,.35)'; ctx.fillRect(0, 0, 1080, 12); ctx.fillStyle = YEL; ctx.fillRect(0, 0, 1080 * k, 12);
  drawCTA(OFF.t);
};

/* --- „Epidemia de dans” --- */
const PERSON_MED = {
  troffea: { coat: '#b5523b', pants: '#b5523b', hat: 'scarf', hair: '#7a4a2a', dress: 1 },
  med1: { coat: '#5a7a3a', pants: '#5a7a3a', hat: 'scarf', hair: '#5a3a24', dress: 1 },
  med2: { coat: '#3d5a8a', pants: '#4a4a4a', hat: 'cap', hair: '#6b4226', beard: 1 },
  med3: { coat: '#8a6a3a', pants: '#3a3a3a', hat: 'none', hair: '#a0612e', must: 'small' },
  doctor: { coat: '#1d1d1d', pants: '#1d1d1d', hat: 'top', hair: '#9a9a9a', beard: 2, glasses: 1 },
};
Object.assign(PERSON, PERSON_MED);
const _drawPerson0 = drawPerson;
drawPerson = function (o, t) {
  const P = PERSON[o.kind] || {};
  if (o.dance) {
    const ph = t * 7 + (o.seed || 0), poses = ['wave', 'shrug', 'point', 'hips'];
    o = { ...o, pose: poses[Math.floor(ph / 3) % 4], mood: o.mood || 'shock', talk: false };
    ctx.translate(Math.sin(ph) * 24, -Math.abs(Math.sin(ph)) * 34); ctx.rotate(Math.sin(ph * .5) * .14);
  }
  _drawPerson0(o, t);
  if (P.hat === 'scarf') { const hy = -362; ctx.beginPath(); ctx.moveTo(-80, hy + 10); ctx.quadraticCurveTo(-90, hy - 100, 0, hy - 96); ctx.quadraticCurveTo(90, hy - 100, 80, hy + 10); ctx.lineTo(70, hy + 40); ctx.quadraticCurveTo(40, hy - 50, 0, hy - 52); ctx.quadraticCurveTo(-40, hy - 50, -70, hy + 40); ctx.closePath(); stroke8('#f2efe9', 6); }
};
Object.assign(E, {
  dancers(e, a, t) {
    const n = e.o.n || 5, r = seeded(e.o.seed || 9), K = ['med1', 'med2', 'med3', 'troffea', 'med2', 'med1', 'med3'];
    const P = [...Array(n)].map((_, i) => ({ x: (r() - .5) * (e.o.w || 800), y: (r() - .5) * (e.o.h || 120), s: .68 + r() * .2, k: K[i % K.length], d: i * .12, sd: r() * 9 }));
    P.sort((p, q) => p.y - q.y);
    for (const p of P) { const k = easeOutBack(clamp((a - p.d) / .3, 0, 1)); if (k <= 0) continue; ctx.save(); ctx.translate(p.x, p.y); ctx.scale(p.s * k, p.s * k); drawPerson({ kind: p.k, dance: 1, seed: p.sd, x: p.x }, t); ctx.restore(); }
  },
  town(e, a, t) {
    const H = [[-480, 300, '#e9d8b4'], [-280, 360, '#f2c9a0'], [-80, 280, '#e8e0cc'], [120, 340, '#f0d0b0'], [320, 300, '#e9d8b4']];
    // catedrala
    rr(-60, -760, 120, 520, 6); stroke8('#c98a7a', 7); ctx.beginPath(); ctx.moveTo(-60, -760); ctx.lineTo(0, -980); ctx.lineTo(60, -760); ctx.closePath(); stroke8('#b5705f', 7);
    for (const [x, h, c] of H) { rr(x, -h, 180, h, 4); stroke8(c, 7); ctx.beginPath(); ctx.moveTo(x - 14, -h); ctx.lineTo(x + 90, -h - 120); ctx.lineTo(x + 194, -h); ctx.closePath(); stroke8('#9a4a3a', 7); ctx.strokeStyle = '#6b4a35'; ctx.lineWidth = 7; seg(x, -h * .55, x + 180, -h * .55); seg(x + 90, -h, x + 90, 0); seg(x, -h, x + 90, -h * .55); seg(x + 180, -h, x + 90, -h * .55); for (const wx of [x + 30, x + 120]) { rr(wx, -h + 30, 34, 44, 6); ctx.fillStyle = '#4a3a4a'; ctx.fill(); } }
    rr(-560, 0, 1120, 40, 8); stroke8('#b9b0a2', 6);
  },
  stage(e, a, t) { rr(-420, -80, 840, 80, 8); stroke8('#b07a45', 8); ctx.strokeStyle = '#7a4f2a'; ctx.lineWidth = 5; for (let x = -380; x < 420; x += 70) seg(x, -80, x, 0); for (const x of [-380, 380]) { rr(x - 14, 0, 28, 120, 6); stroke8('#7a4f2a', 5); } },
  party(e, a, t) {
    const C = ['rgba(255,80,160,.2)', 'rgba(80,200,255,.2)', 'rgba(255,220,60,.2)', 'rgba(140,255,120,.18)'];
    for (let i = 0; i < 4; i++) { const g = Math.sin(t * (1.6 + i * .3) + i * 2) * .7; ctx.save(); ctx.rotate(g); ctx.fillStyle = C[i]; ctx.beginPath(); ctx.moveTo(-30, -700); ctx.lineTo(30, -700); ctx.lineTo(260, 700); ctx.lineTo(-260, 700); ctx.closePath(); ctx.fill(); ctx.restore(); }
    ctx.save(); ctx.translate(0, -640); ctx.strokeStyle = OUT; ctx.lineWidth = 6; seg(0, -200, 0, -80); circ(0, 0, 80); stroke8('#cfd6e0', 6); ctx.fillStyle = 'rgba(255,255,255,.8)'; for (let i = 0; i < 12; i++) { const g = i / 12 * TAU + t * 2; ctx.fillRect(Math.cos(g) * 50 - 8, Math.sin(g) * 50 - 8, 16, 16); } ctx.restore();
  },
});
function medievalBed(t0, total, dest) {
  // jig medieval: tobă + tamburină + fluier, 6/8
  const N = [293.66, 329.63, 349.23, 392, 440, 523.25, 587.33], st = 60 / 138 / 3;
  const MEL = [0, 2, 4, 5, 4, 2, 4, 6, 5, 4, 2, 1, 0, 2, 4, 2, 1, 0];
  for (let k = 0, t = t0 + .3; t < t0 + total - .4; k++, t += st) {
    const b = k % 6;
    if (b === 0) { tone('sine', 120, 50, t, .2, .45, dest); }
    if (b === 3) noiseHit(t, .1, .1, 'bandpass', 900, 1, 0, dest);
    noiseHit(t, .04, b % 3 === 0 ? .05 : .025, 'highpass', 7000, 1, 0, dest);
    if (k % 2 === 0) tone('triangle', N[MEL[(k / 2) % MEL.length]] * 2, 0, t, st * 1.8, .05, dest, .01);
    if (b === 0) tone('triangle', N[MEL[(k / 2) % MEL.length] % 3] / 2, 0, t, st * 5, .08, dest, .01);
  }
}
const _offStart4 = window.offlineStart;
window.offlineStart = cfg => {
  const n = _offStart4(cfg), E2 = S.ep && EPISODES[S.ep.scene];
  if (E2 && E2.music === 'medieval') {
    const lvl = E2.musicLevel || .3, g = actx.createGain(); g.gain.value = lvl; g.connect(fxBus);
    medievalBed(.05, cfg.total + .5, g);
    cfg.env.forEach((e, f) => { if (f % 2 === 0) g.gain.setTargetAtTime(lvl * (1 - .5 * Math.min(1, e * 1.5)), f / cfg.fps, .08); });
    g.gain.setTargetAtTime(.0001, cfg.total - .3, .3);
  }
  return n;
};


/* =========================================================
   SINCRONIZARE PE CUVINTE + KARAOKE + BUCLĂ + TĂCERE ÎNAINTEA CULMINAȚIEI (v2)
   ========================================================= */
window.SFX_LOG = [];
for (const k of Object.keys(SFX)) { const f = SFX[k]; SFX[k] = t => { if (OFF) window.SFX_LOG.push({ sfx: k, t: +(t - .01).toFixed(2) }); return f(t); }; }
const _addSfx = Object.assign; // (SFX adăugate după acest punct nu se înregistrează în foaie)
const _offStart5 = window.offlineStart;
window.offlineStart = cfg => {
  window.SFX_LOG = [];
  const n = _offStart5(cfg);
  SCENE.capWords = cfg.capWords || null; SCENE.lineStart = cfg.lineStart || []; SCENE.snap0 = null;
  const E2 = S.ep && EPISODES[S.ep.scene];
  if (E2 && E2.music === 'story') {
    const lvl = E2.musicLevel || .3, g = actx.createGain(); g.gain.value = lvl; g.connect(fxBus);
    const T = k => (SCENE.lineStart[k] ?? 0);
    const plan = (E2.musicPlan || [{ line: 0, mood: 'light' }]).map((p, i, A) => ({ mood: p.mood, a: T(p.line), b: i + 1 < A.length ? T(A[i + 1].line) : cfg.total + .5 }));
    for (const p of plan) storyBed(p.a + .05, p.b - p.a, g, p.mood);
    // ducking sub voce (~65%)
    cfg.env.forEach((e, f) => { if (f % 2 === 0) g.gain.setTargetAtTime(lvl * (1 - .65 * Math.min(1, e * 1.5)), f / cfg.fps, .08); });
    // tăcere înaintea culminației
    if (E2.silence && SCENE.capWords) { const w = (SCENE.capWords[E2.silence.line] || [])[E2.silence.word || 0]; if (w) { const h = w.t, a0 = h - (E2.silence.before || 1.3); g.gain.cancelScheduledValues(a0 - .2); g.gain.setTargetAtTime(.0001, a0, .05); g.gain.setTargetAtTime(lvl, h + .05, .05); cfg.env.forEach((e, f) => { const tt = f / cfg.fps; if (f % 2 === 0 && tt > h + .3) g.gain.setTargetAtTime(lvl * (1 - .65 * Math.min(1, e * 1.5)), tt, .08); }); } }
    g.gain.setTargetAtTime(.0001, cfg.total - .4, .25);
  }
  return n;
};
function storyBed(t0, dur, dest, mood) {
  const M = {
    light: { ch: [[261.63, 329.63, 392], [293.66, 349.23, 440], [329.63, 392, 493.88], [349.23, 440, 523.25]], bpm: 118, lead: 'triangle', bass: 1 },
    tension: { ch: [[220, 261.63, 329.63], [220, 261.63, 349.23], [207.65, 246.94, 329.63], [220, 261.63, 329.63]], bpm: 100, lead: 'sawtooth', bass: 1, pulse: 1 },
    bright: { ch: [[293.66, 369.99, 440], [329.63, 415.3, 493.88], [369.99, 440, 554.37], [440, 554.37, 659.25]], bpm: 126, lead: 'square', bass: 1 },
  }[mood] || {};
  const st = 60 / (M.bpm || 110) / 2;
  for (let k = 0, t = t0; t < t0 + dur - .05; k++, t += st) {
    const c = M.ch[Math.floor(k / 8) % 4], b = k % 8;
    if (b === 0 || b === 4) tone('sine', c[0] / 2, 0, t, st * 1.6, .16, dest, .01);
    if (M.pulse) tone('sine', 55, 40, t, .12, b % 2 ? .05 : .12, dest);
    else if (b === 0 || b === 4) tone('sine', 110, 45, t, .14, .25, dest);
    if (b === 2 || b === 6) noiseHit(t, .06, .05, 'bandpass', 1800, 1, 0, dest);
    noiseHit(t, .02, .015, 'highpass', 7000, 1, 0, dest);
    tone(M.lead, c[[0, 1, 2, 1, 2, 1, 0, 2][b]] * 2, 0, t, st * .9, M.lead === 'triangle' ? .05 : .018, dest, .004);
  }
}
const _runBeat3 = runBeat;
runBeat = function (i, t) { SCENE.curLine = i; SCENE.beatT = t; _runBeat3(i, t); };
// întârzierea (în secunde, de la începutul replicii) la care se rostește cuvântul k din replica curentă
sc.w = (k, def = 0) => { const L = SCENE.capWords && SCENE.capWords[SCENE.curLine]; if (!L || !L[k]) return def; return Math.max(0, L[k].t - (SCENE.lineStart[SCENE.curLine] ?? L[0].t)); };
Object.assign(SFX, {
  bighit: t => { tone('sine', 70, 24, t, 1.4, 1); noiseHit(t, .6, .6, 'lowpass', 900); noiseHit(t, .08, .4, 'highpass', 2500); tone('square', 110, 55, t, .3, .08); },
  stampbig: t => { tone('sine', 85, 38, t, .35, 1); noiseHit(t, .1, .55, 'bandpass', 1100, 1.2); noiseHit(t + .01, .25, .12, 'highpass', 5000); },
  blip: t => { tone('square', 1320, 1760, t, .05, .05); },
  jetwhoosh: t => { noiseHit(t, 1.4, .3, 'bandpass', 400, 1, 3000, panner(t, -.9, .9, 1.4), .3); tone('sawtooth', 90, 160, t, 1.3, .05, fxBus, .3); },
});
for (const k of ['bighit', 'stampbig', 'blip', 'jetwhoosh']) { const f = SFX[k]; SFX[k] = t => { if (OFF) window.SFX_LOG.push({ sfx: k, t: +(t - .01).toFixed(2) }); return f(t); }; }
const _fv2 = fireVisual;
fireVisual = function (name) { if (name === 'bighit') { S.flash = 1; S.shake = Math.max(S.shake, 1.1); S.bump = Math.max(S.bump, 3); return; } if (name === 'stampbig') { S.shake = Math.max(S.shake, .6); S.bump = Math.max(S.bump, 2); return; } _fv2(name); };
const _fire3 = fire;
fire = function (name) { if (name === 'bighit' || name === 'stampbig') { if (actx && SFX[name]) SFX[name](aNow()); fireVisual(name); return; } _fire3(name); };

// subtitrări karaoke: max. 4 cuvinte, cuvântul rostit galben + mărit, cuvintele-cheie verzi
const _dc3 = drawCaption;
drawCaption = function (t) {
  const E2 = curEP();
  if (!(E2 && E2.karaoke && SCENE.capWords && OFF)) return _dc3(t);
  const now = OFF.t; let li = -1;
  SCENE.capWords.forEach((L, i) => { if (L && L.length && L[0].t - .05 <= now) li = i; });
  if (li < 0) return; const L = SCENE.capWords[li], last = L[L.length - 1];
  const nextStart = SCENE.capWords[li + 1] && SCENE.capWords[li + 1][0] ? SCENE.capWords[li + 1][0].t : 1e9;
  if (now > last.t + 1.6 && now < nextStart) return;
  // grupuri de max. 4 cuvinte (fără grup de un singur cuvânt la final)
  const G = []; for (let k = 0; k < L.length; k += 4) G.push([k, Math.min(L.length, k + 4)]);
  if (G.length > 1 && G[G.length - 1][1] - G[G.length - 1][0] === 1) { G[G.length - 2][1]--; G[G.length - 1][0]--; }
  let cur = 0; L.forEach((w, k) => { if (w.t <= now) cur = k; });
  const g = G.find(([a, b]) => cur >= a && cur < b) || G[0];
  const words = L.slice(g[0], g[1]).map(w => ({ ...w, W: up(w.w) }));
  let size = 96; ctx.font = `${size}px ${CAP}`;
  const sp = () => size * .3; let wid = words.reduce((a, w) => a + ctx.measureText(w.W).width, 0) + sp() * (words.length - 1);
  if (wid > 960) { size = Math.max(60, Math.floor(size * 960 / wid)); ctx.font = `${size}px ${CAP}`; wid = words.reduce((a, w) => a + ctx.measureText(w.W).width, 0) + sp() * (words.length - 1); }
  const yc = E2.capY || 985, gk = clamp((now - L[g[0]].t) * 8, 0, 1);
  ctx.save(); ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  let x = 540 - wid / 2;
  words.forEach((w, j) => {
    const ww = ctx.measureText(w.W).width, k = g[0] + j, spoken = w.t <= now, isCur = k === cur && spoken;
    const pop = isCur ? 1 + .18 * Math.exp(-(now - w.t) * 9) : 1, a = spoken ? 1 : .9;
    ctx.save(); ctx.globalAlpha = a * (.4 + .6 * gk); ctx.translate(x + ww / 2, yc); ctx.scale(pop, pop);
    ctx.lineWidth = size * .2; ctx.strokeStyle = INK; ctx.strokeText(w.W, -ww / 2, 0);
    ctx.fillStyle = isCur ? '#FFD23F' : (w.hl ? '#1FA34A' : '#fff'); ctx.fillText(w.W, -ww / 2, 0);
    ctx.restore(); x += ww + sp();
  });
  ctx.restore();
  // cuvânt-cheie: punch zoom + sunet scurt
  if (L[cur].hl && SCENE.lastHl !== li + ':' + cur && now - L[cur].t < .1) { SCENE.lastHl = li + ':' + cur; S.bump = Math.max(S.bump, 2.7); if (actx && E2.fmt === 'v2') SFX.thump(aNow()); }
};
// fără antet în primele secunde (cadrul 0 curat); zoom lent mai puternic în v2
const _dh3 = drawHeader;
drawHeader = function () { const E2 = curEP(); if (E2 && E2.cleanStart && OFF && OFF.t < (E2.hookDur || 2.4) + .3) { const k = clamp(OFF.t / SCENE.total, 0, 1); ctx.fillStyle = 'rgba(29,18,32,.35)'; ctx.fillRect(0, 0, 1080, 12); ctx.fillStyle = YEL; ctx.fillRect(0, 0, 1080 * k, 12); return; } _dh3(); };
// buclă: ultimele 0,35 s se topesc în cadrul 0
const _offFrame = window.offlineFrame;
window.offlineFrame = (i, q = .92) => {
  const E2 = curEP(), t = i / OFF.fps;
  if (!(E2 && E2.loop)) return _offFrame(i, q);
  OFF.t = t; OFF.frame = i; update(t, 1 / OFF.fps); render(t);
  if (i === 0) { const c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height; c.getContext('2d').drawImage(cv, 0, 0); SCENE.snap0 = c; }
  else if (SCENE.snap0 && t > SCENE.total - .35) { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = clamp((t - (SCENE.total - .35)) / .35, 0, 1); ctx.drawImage(SCENE.snap0, 0, 0); ctx.restore(); }
  return cv.toDataURL('image/jpeg', q);
};
// titlul-hook vizibil din cadrul 0 (fără animație de intrare pe prima linie)
const _hook0 = drawHookTitle;
drawHookTitle = function (t) { const E2 = curEP(); if (E2 && E2.hookFrame0) return _hook0(t + .75); return _hook0(t); };

/* --- „Coandă și primul avion cu reacție” --- */
function drawCoandaPlane(t, o) {
  ctx.save();
  if (o.crash) { const k = clamp(((t - (o._c ?? (o._c = t))) - (o.crashAt || 0)) / .9, 0, 1); ctx.translate(k * 160, k * k * 260); ctx.rotate(k * .55); }
  else if (o.fly) { ctx.translate(0, Math.sin(t * 3) * 14); ctx.rotate(Math.sin(t * 2) * .03); }
  // aripi și montanți
  ctx.strokeStyle = OUT; ctx.lineWidth = 7; for (const x of [-60, 80]) seg(x, -150, x, -60);
  rr(-200, -175, 420, 30, 12); stroke8('#e9d3a8', 7);
  rr(-140, 10, 300, 24, 10); stroke8('#e9d3a8', 6);
  // fuselaj
  ctx.beginPath(); ctx.moveTo(250, -95); ctx.quadraticCurveTo(80, -125, -300, -55); ctx.lineTo(-310, -30); ctx.quadraticCurveTo(80, 10, 250, -5); ctx.closePath(); stroke8('#c98a52', 8);
  ctx.strokeStyle = 'rgba(59,38,32,.35)'; ctx.lineWidth = 4; for (let x = -240; x < 220; x += 60) seg(x, -90 + (x + 240) * .03, x, -12);
  // coadă
  ctx.beginPath(); ctx.moveTo(-270, -55); ctx.lineTo(-330, -150); ctx.lineTo(-300, -45); ctx.closePath(); stroke8('#e9d3a8', 6); rr(-345, -48, 110, 18, 8); stroke8('#e9d3a8', 5);
  // turbina din față (ventilator în carenă)
  ell(262, -50, 34, 72); stroke8('#8a8f99', 8); ell(262, -50, 22, 56); ctx.fillStyle = '#2b2f3a'; ctx.fill();
  ctx.save(); ctx.beginPath(); ctx.ellipse(262, -50, 22, 56, 0, 0, TAU); ctx.clip(); ctx.strokeStyle = '#cfd6e0'; ctx.lineWidth = 6; for (let k = 0; k < 8; k++) { const g = k / 8 * TAU + t * (o.spin ?? 14); seg(262, -50, 262 + Math.cos(g) * 22, -50 + Math.sin(g) * 56); } ctx.restore();
  // roți
  ctx.strokeStyle = OUT; ctx.lineWidth = 6; seg(40, 30, 20, 80); seg(120, 30, 140, 80); wheel(20, 92, 22, t, o.fly ? 0 : 0); wheel(140, 92, 22, t, 0);
  if (o.fly) for (let i = 0; i < 5; i++) { const k = (t * 1.5 + i / 5) % 1; ctx.strokeStyle = `rgba(255,255,255,${.7 * (1 - k)})`; ctx.lineWidth = 8; seg(-360 - k * 400, -120 + i * 40, -300 - k * 400, -120 + i * 40); }
  if (o.fire || o.crash) drawFlames(t, -60, -110, 1.3);
  ctx.restore();
}
function drawFlames(t, x, y, s) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  for (let i = 0; i < 7; i++) { const fx = (i - 3) * 34, h = 90 + Math.sin(t * 13 + i * 1.7) * 30 + (i % 2) * 30; ctx.beginPath(); ctx.moveTo(fx - 26, 0); ctx.quadraticCurveTo(fx - 20, -h * .6, fx, -h); ctx.quadraticCurveTo(fx + 20, -h * .6, fx + 26, 0); ctx.closePath(); ctx.fillStyle = i % 2 ? '#ff8a3d' : '#ffd23f'; ctx.fill(); ctx.strokeStyle = '#e5322d'; ctx.lineWidth = 4; ctx.stroke(); }
  for (let i = 0; i < 4; i++) { const k = (t * .7 + i / 4) % 1; ctx.fillStyle = `rgba(60,60,60,${.45 * (1 - k)})`; circ(Math.sin(i * 2 + t) * 30, -120 - k * 260, 30 + k * 50); ctx.fill(); }
  ctx.restore();
}
Object.assign(E, {
  coandaplane(e, a, t) { if (e.o.flip) ctx.scale(-1, 1); drawCoandaPlane(t, e.o); },
  flames(e, a, t) { drawFlames(t, 0, 0, 1); },
  salon(e, a, t) {
    ctx.fillStyle = '#e9f1f7'; ctx.fillRect(-700, -1200, 1400, 1300);
    ctx.strokeStyle = '#7a8da0'; ctx.lineWidth = 10; ctx.beginPath(); ctx.arc(0, -300, 640, Math.PI, TAU); ctx.stroke();
    ctx.lineWidth = 5; for (let k = 1; k < 10; k++) { const g = Math.PI + k / 10 * Math.PI; seg(0, -300, Math.cos(g) * 640, -300 + Math.sin(g) * 640); } for (const r of [220, 430]) { ctx.beginPath(); ctx.arc(0, -300, r, Math.PI, TAU); ctx.stroke(); }
    for (const x of [-600, -300, 300, 600]) { rr(x - 16, -300, 32, 400, 6); stroke8('#5f7387', 5); }
    rr(-700, 90, 1400, 40, 6); stroke8('#c9b18a', 6);
    if (e.o.banner) drawTag(e.o.banner, 0, -860, 54, 'albastru', -.02, 'center', 800);
  },
  turbine(e, a, t) {
    circ(0, 0, 230); stroke8('#8a8f99', 10); circ(0, 0, 190); ctx.fillStyle = '#2b2f3a'; ctx.fill();
    ctx.save(); ctx.strokeStyle = '#cfd6e0'; ctx.lineWidth = 18; ctx.lineCap = 'round'; for (let k = 0; k < 10; k++) { const g = k / 10 * TAU + t * 9; ctx.beginPath(); ctx.moveTo(Math.cos(g) * 40, Math.sin(g) * 40); ctx.quadraticCurveTo(Math.cos(g + .4) * 120, Math.sin(g + .4) * 120, Math.cos(g + .25) * 180, Math.sin(g + .25) * 180); ctx.stroke(); } ctx.restore();
    circ(0, 0, 44); stroke8('#e0b13a', 6);
    if (e.o.motor) { rr(-150, 270, 300, 130, 16); stroke8('#5a6472', 7); bigText('MOTOR 50 CP', 0, 335, 40, '#fff', 270, 8); ctx.strokeStyle = OUT; ctx.lineWidth = 10; seg(0, 270, 0, 230); }
    if (e.o.air) for (let i = 0; i < 6; i++) { const k = (t * 1.6 + i / 6) % 1, y = -150 + i * 60; ctx.strokeStyle = `rgba(120,200,255,${.8 * Math.sin(k * Math.PI)})`; ctx.lineWidth = 10; seg(-420 + k * 200, y, -300 + k * 200, y); seg(260 + k * 200, y, 380 + k * 200, y); }
  },
  hairdryer(e, a, t) {
    ctx.rotate(-.15 + Math.sin(t * 10) * .02);
    rr(-210, -90, 330, 180, 90); stroke8('#f48fb1', 9); rr(80, -70, 130, 140, 30); stroke8('#e57399', 8); rr(-120, 60, 90, 230, 30); stroke8('#f48fb1', 8);
    ell(212, 0, 20, 64); ctx.fillStyle = '#2b2f3a'; ctx.fill();
    for (let i = 0; i < 5; i++) { const k = (t * 2 + i / 5) % 1; ctx.strokeStyle = `rgba(120,200,255,${.9 * (1 - k)})`; ctx.lineWidth = 10; seg(250 + k * 260, -60 + i * 30, 330 + k * 260, -60 + i * 30); }
  },
  papers(e, a, t) {
    for (let i = 0; i < 3; i++) { ctx.save(); ctx.translate(-220 + i * 220, i % 2 ? 30 : 0); ctx.rotate((i - 1) * .12); rr(-150, -210, 300, 420, 8); stroke8('#f4f0e6', 6); ctx.font = `700 30px Georgia, serif`; ctx.textAlign = 'center'; ctx.fillStyle = OUT; ctx.fillText(['LE FIGARO', 'LE MATIN', 'L\'AÉRO'][i], 0, -160); ctx.fillStyle = 'rgba(59,38,32,.45)'; for (let y = -120; y < 180; y += 26) ctx.fillRect(-120, y, y % 52 ? 240 : 160, 10); ctx.font = `600 22px Georgia, serif`; ctx.fillStyle = '#7a1f2a'; ctx.fillText('DÉC. 1910', 0, 190); ctx.restore(); }
    const sx = Math.sin(t * 1.8) * 260; ctx.save(); ctx.translate(sx, -40); ctx.strokeStyle = OUT; ctx.lineWidth = 16; seg(70, 70, 150, 150); circ(0, 0, 100); ctx.fillStyle = 'rgba(200,235,255,.35)'; ctx.fill(); ctx.lineWidth = 12; ctx.stroke(); ctx.restore();
  },
  jet39(e, a, t) {
    ctx.translate(0, Math.sin(t * 3) * 10);
    ctx.beginPath(); ctx.moveTo(300, -40); ctx.quadraticCurveTo(250, -100, 60, -100); ctx.lineTo(-300, -70); ctx.lineTo(-320, -40); ctx.lineTo(60, 0); ctx.quadraticCurveTo(250, 10, 300, -40); ctx.closePath(); stroke8('#9aa5b1', 8);
    ell(300, -40, 16, 34); ctx.fillStyle = '#2b2f3a'; ctx.fill(); ell(120, -95, 50, 22); stroke8('#cfe8f0', 5);
    ctx.beginPath(); ctx.moveTo(40, -100); ctx.lineTo(-80, -100); ctx.lineTo(-40, -150); ctx.lineTo(60, -150); ctx.closePath(); stroke8('#b8c2cc', 6);
    ctx.beginPath(); ctx.moveTo(-280, -70); ctx.lineTo(-330, -160); ctx.lineTo(-300, -70); ctx.closePath(); stroke8('#b8c2cc', 6);
    for (let i = 0; i < 4; i++) { const k = (t * 2 + i / 4) % 1; ctx.fillStyle = `rgba(255,170,60,${.7 * (1 - k)})`; circ(-330 - k * 180, -50, 18 + k * 20); ctx.fill(); }
    if (e.o.label) drawTag(e.o.label, 0, 90, 40, 'negru', 0);
  },
  mythstamp(e, a, t) {
    const k = e.inA === 'none' ? 1 : easeOutBack(clamp(a / .25, 0, 1)), j = Math.sin(t * 6) * .04;
    ctx.save(); ctx.scale(k, k); ctx.rotate(-.06 + j);
    drawTag('ADEVĂRAT', -170, -10, e.o.size || 74, 'verde', -.05, 'center', 600);
    bigText('SAU', 0, 80, 54, '#fff', 300, 10);
    drawTag('FALS?', 200, 150, e.o.size || 74, 'rosu', .06, 'center', 500);
    ctx.restore();
  },
  verdict(e, a, t) {
    const k = clamp(a / .16, 0, 1), sc = lerp(3, 1, easeOut(k));
    ctx.save(); ctx.scale(sc, sc); ctx.rotate(-.12); ctx.globalAlpha *= k;
    const col = e.o.good ? '#1FA34A' : '#E5322D'; ctx.strokeStyle = col; ctx.lineWidth = 22; rr(-330, -120, 660, 240, 26); ctx.stroke(); ctx.lineWidth = 8; rr(-300, -92, 600, 184, 16); ctx.stroke();
    ctx.font = `${e.o.size || 150}px ${CAP}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = col; ctx.fillText(up(e.o.text || 'FALS'), 0, 8);
    ctx.restore();
  },
  coandafx(e, a, t) {
    ctx.beginPath(); ctx.arc(0, 0, 200, Math.PI * .9, Math.PI * 2.1); ctx.lineWidth = 60; ctx.strokeStyle = OUT; ctx.stroke(); ctx.lineWidth = 46; ctx.strokeStyle = '#cfd6e0'; ctx.stroke();
    for (let i = 0; i < 4; i++) { const r = 245 + i * 34; ctx.setLineDash([30, 22]); ctx.lineDashOffset = -t * 160; ctx.strokeStyle = 'rgba(42,123,216,.85)'; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(-520, -r * .2); ctx.lineTo(-r * Math.cos(.35), -r * Math.sin(.35)); ctx.arc(0, 0, r, Math.PI + .35, Math.PI * 2.05); ctx.stroke(); }
    ctx.setLineDash([]); if (e.o.label) drawTag(e.o.label, 0, 330, 46, 'verde', 0);
  },
});
