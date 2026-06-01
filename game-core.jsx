/* global React */
// Lion Dance Beats — core: asset paths, audio, persistent state, shared HUD
const { useState, useEffect, useRef, useCallback } = React;

// ── Asset path helper ────────────────────────────────────────
// Files live in uploads/ (home, dailylogin, loading) and assets/ (the rest)
const UP = "uploads/";
const AS = "assets/";

const IMG = {
  // loading
  loadBg: UP + "loadinggame_background.png",
  loadBar0: UP + "loadinggame_loadingbar0_.png",
  loadBar50: UP + "loadinggame_loadingbar50_.png",
  loadBar100: UP + "loadinggame_loadingbar100_.png",
  // home
  homeBg: UP + "homepage_background2.png",
  homeLion: UP + "homepage_liondance.png",
  homeBeats: UP + "homepage_beats.png",
  homePlay: UP + "homepage_play.png",
  homePlayClick: UP + "homepage_playclick.png",
  // daily login
  dlBg: UP + "dailylogin_background.png",
  dlBar: UP + "dailylogin_dailyloginbar.png",
  dlCoin: UP + "dailylogin_coin.png",
  dlLife: UP + "dailylogin_life.png",
  dlCoinClaim: UP + "dailylogin_coinclaim.png",
  dlLifeClaim: UP + "dailylogin_lifeclaim.png",
  dlTick: UP + "dailylogin_tick.png",
  dlClaim: UP + "dailylogin_claimbutton.png",
  // main menu
  mmBg: AS + "mainmenu_background.png",
  mmRace: AS + "mainmenu_racemodebutton.png",
  mmRaceClick: AS + "mainmenu_racemodebuttonclick.png",
  mmTeam: AS + "mainmenu_teammodebutton.png",
  mmTeamClick: AS + "mainmenu_teammodebuttonclick.png",
  // levels
  lvBg: AS + "levelsline1_background.png",
  lvLine: AS + "levelsline_line.png",
  lvPlaying: AS + "levelsline_levelplaying_up.png",
  lvDone3: AS + "levelsline_levelplayed_3starsup.png",
  lvDone2: AS + "levelsline_levelplayed_2starsup.png",
  lvDone1: AS + "levelsline_levelplayed_1starup.png",
  lvLock: AS + "levelsline_lock_up.png",
  lvStar: AS + "levelsline_staricon.png",
  lvCoin: AS + "levelsline_coinicon.png",
  lvLife: AS + "levelsline_lifeicon.png",
  lvTrophy: AS + "levelsline_trophyicon.png",
  lvSetting: AS + "levelsline_settingicon.png",
  // start level
  slBg: AS + "startlevelwindow_background.png",
  slWindow: AS + "startlevel1window.png",
  slPlay: AS + "startlevelwindow_playbutton.png",
  slClose: AS + "startlevelwindow_closedbutton.png",
  slStar0: AS + "startlevelwindow_0stars.png",
  // gameplay drum
  gpBg: AS + "gameplay_racemodedrum_background2.png",
  noteYellow: AS + "gameplay_racemodedrum_yellowcentered.png",
  noteYellowPress: AS + "gameplay_racemodedrum_yellowcentered_press.png",
  noteYellowLeft: AS + "gameplay_racemodedrum_yellowleft.png",
  noteYellowLeftPress: AS + "gameplay_racemodedrum_yellowleft_press.png",
  notePurple: AS + "gameplay_racemodedrum_purplecentered.png",
  notePurplePress: AS + "gameplay_racemodedrum_purplecentered_press.png",
  notePurpleRight: AS + "gameplay_racemodedrum_purpleright.png",
  notePurpleRightPress: AS + "gameplay_racemodedrum_purpleright_press.png",
  gpScore0: AS + "gameplay_racemodedrum_scorebar_0stars.png",
  gpScore1: AS + "gameplay_racemodedrum_scorebar_1star.png",
  gpScore2: AS + "gameplay_racemodedrum_scorebar_2stars.png",
  gpScore3: AS + "gameplay_racemodedrum_scorebar_3stars.png",
  gpCoin: AS + "gameplay_racemodedrum_coinicon.png",
  gpLife: AS + "gameplay_racemodedrum_lifeicon.png",
  gpStars: AS + "gameplay_racemodedrum_starsicon.png",
  gpSettings: AS + "gameplay_racemodedrum_settingsicon.png",
  combo2: AS + "gameplay_combox2.png",
  combo3: AS + "gameplay_combox3.png",
  // victory
  vicWindow: AS + "victorywindow_window.png",
  vicBigStar: AS + "victorywindow_bigstar.png",
  vicBigStarFull: AS + "victorywindow_bigstarfull.png",
  vicSmallStar: AS + "victorywindow_smallstar.png",
  vicSmallStarFull: AS + "victorywindow_smallstarfull.png",
  vicCoin: AS + "victorywindow_coinicon.png",
  vicLife: AS + "victorywindow_lifeicon.png",
  vicNext: AS + "victorywindow_gonextbutton.png",
  vicReplay: AS + "victorywindow_replybutton.png",
  vicClose: AS + "victorywindow_closedbutton.png",
  // failed
  failWindow: AS + "failedwindow_window.png",
  failBigStar: AS + "failedwindow_bigstar.png",
  failSmallStar: AS + "failedwindow_smallstar.png",
  failReplay: AS + "failedwindow_replybutton.png",
  failClose: AS + "failedwindow_closedbutton.png",
  failCoin: AS + "failedwindow_coinicon.png",
  failLife: AS + "failedwindow_lifeicon.png",
};

// When bundled to standalone HTML, the bundler exposes inlined blob URLs on
// window.__resources keyed by data-resource-id (which match these IMG keys).
// In dev (served from the project) __resources is absent → keep the paths.
if (typeof window !== "undefined" && window.__resources) {
  Object.keys(IMG).forEach((k) => {
    if (window.__resources[k]) IMG[k] = window.__resources[k];
  });
}

// ── Persistent player state ─────────────────────────────────
const SAVE_KEY = "ldb_save_v2";
const defaultSave = {
  coins: 120,
  lives: 5,
  totalStars: 0,
  worldStars: {},    // {worldId: {levelId: stars}}
  worldUnlocked: {}, // {worldId: # unlocked levels}
  teamStars: {},     // {teamId: stars}
  teamUnlocked: 1,
  dailyClaimedDay: 0,
  audioOffset: 50,
};

function loadSave() {
  try {
    const s = JSON.parse(localStorage.getItem(SAVE_KEY));
    if (s && typeof s === "object") return { ...defaultSave, ...s };
  } catch (e) {}
  return { ...defaultSave };
}
function persist(save) {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) {}
}

// ── Audio engine (Web Audio synth — user can swap real beats later) ──
let actx = null;
const getACtx = () => {
  if (!actx) { try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} }
  if (actx && actx.state === "suspended") actx.resume();
  return actx;
};
let SOUND_ON = true;
const setSoundOn = (v) => { SOUND_ON = v; };

// ── iOS audio unlock + media-channel backing track ──
// The backing track plays through an HTMLAudioElement (the "media" channel),
// which — unlike Web Audio — keeps playing even when the iPhone ring/silent
// switch is on, just like a video. We keep ONE shared element, bless it on the
// first user gesture, then swap its src per level.
let __audioUnlocked = false;
let __bgAudio = null;
function __silentWavURL() {
  const sr = 8000, samples = 800, bytes = 44 + samples;
  const b = new Uint8Array(bytes), dv = new DataView(b.buffer);
  const ws = (o, s) => { for (let i = 0; i < s.length; i++) b[o + i] = s.charCodeAt(i); };
  ws(0, "RIFF"); dv.setUint32(4, 36 + samples, true); ws(8, "WAVE"); ws(12, "fmt ");
  dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, 1, true);
  dv.setUint32(24, sr, true); dv.setUint32(28, sr, true); dv.setUint16(32, 1, true); dv.setUint16(34, 8, true);
  ws(36, "data"); dv.setUint32(40, samples, true);
  for (let i = 0; i < samples; i++) b[44 + i] = 128;
  let bin = ""; for (let i = 0; i < bytes; i++) bin += String.fromCharCode(b[i]);
  return "data:audio/wav;base64," + btoa(bin);
}
function getBgAudio() {
  if (!__bgAudio) {
    __bgAudio = new Audio();
    __bgAudio.preload = "auto";
    __bgAudio.playsInline = true;
    __bgAudio.setAttribute("playsinline", "");
    __bgAudio.setAttribute("webkit-playsinline", "");
  }
  return __bgAudio;
}
function unlockAudio() {
  const ctx = getACtx();
  if (ctx && ctx.state === "suspended") ctx.resume();
  const a = getBgAudio();
  if (!a.__blessed) {
    try {
      if (!a.src) a.src = __silentWavURL();
      const p = a.play();
      if (p && p.then) p.then(() => { try { a.pause(); a.currentTime = 0; } catch (e) {} }).catch(() => {});
      else { try { a.pause(); a.currentTime = 0; } catch (e) {} }
      a.__blessed = true;
    } catch (e) {}
  }
  if (!__audioUnlocked && ctx) {
    try {
      const b = ctx.createBuffer(1, 1, 22050);
      const s = ctx.createBufferSource();
      s.buffer = b; s.connect(ctx.destination); s.start(0);
      __audioUnlocked = true;
    } catch (e) {}
  }
}
// Resume/unlock on the first user gestures (covers iOS Safari autoplay policy)
if (typeof window !== "undefined") {
  ["touchstart", "touchend", "pointerdown", "mousedown", "keydown"].forEach((ev) =>
    window.addEventListener(ev, unlockAudio, { passive: true })
  );
}

function drumHit(kind) {
  // kind: 'dom' (center skin — deep boom) | 'duk' (rim/corner — sharp tap)
  if (!SOUND_ON) return;
  const ctx = getACtx();
  if (!ctx) return;
  const now = ctx.currentTime;

  if (kind === "duk") {
    // sharp, high, very short rim tap
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = "triangle";
    o.frequency.setValueAtTime(440, now);
    o.frequency.exponentialRampToValueAtTime(230, now + 0.07);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(0.6, now + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
    o.connect(g).connect(ctx.destination);
    o.start(now); o.stop(now + 0.14);
    const nb = ctx.createBuffer(1, ctx.sampleRate * 0.05, ctx.sampleRate);
    const nd = nb.getChannelData(0);
    for (let i = 0; i < nd.length; i++) nd[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.004));
    const nn = ctx.createBufferSource(); nn.buffer = nb;
    const nng = ctx.createGain(); nng.gain.value = 0.35;
    const nf = ctx.createBiquadFilter(); nf.type = "highpass"; nf.frequency.value = 1900;
    nn.connect(nf).connect(nng).connect(ctx.destination);
    nn.start(now);
    return;
  }

  // dom — deep center boom
  const baseF = 94;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(baseF * 1.6, now);
  osc.frequency.exponentialRampToValueAtTime(baseF * 0.5, now + 0.36);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.95, now + 0.005);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);
  osc.connect(gain).connect(ctx.destination);
  osc.start(now); osc.stop(now + 0.6);
  // attack noise
  const buf = ctx.createBuffer(1, ctx.sampleRate * 0.1, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.02));
  const noise = ctx.createBufferSource(); noise.buffer = buf;
  const ng = ctx.createGain(); ng.gain.value = 0.4;
  const filt = ctx.createBiquadFilter(); filt.type = "lowpass"; filt.frequency.value = 700;
  noise.connect(filt).connect(ng).connect(ctx.destination);
  noise.start(now);
}

// cymbal — bright metallic clash (filtered noise burst)
function cymbalHit() {
  if (!SOUND_ON) return;
  const ctx = getACtx(); if (!ctx) return;
  const now = ctx.currentTime;
  const dur = 0.45;
  const nb = ctx.createBuffer(1, ctx.sampleRate * dur, ctx.sampleRate);
  const nd = nb.getChannelData(0);
  for (let i = 0; i < nd.length; i++) nd[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.12));
  const src = ctx.createBufferSource(); src.buffer = nb;
  const hp = ctx.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 5000;
  const g = ctx.createGain(); g.gain.value = 0.5;
  src.connect(hp).connect(g).connect(ctx.destination);
  src.start(now);
}

// gong — deep metallic shimmer (clustered detuned partials with long decay)
function gongHit() {
  if (!SOUND_ON) return;
  const ctx = getACtx(); if (!ctx) return;
  const now = ctx.currentTime;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, now);
  g.gain.exponentialRampToValueAtTime(0.5, now + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, now + 1.6);
  g.connect(ctx.destination);
  [78, 119, 161, 207, 263, 350].forEach((f, i) => {
    const o = ctx.createOscillator();
    o.type = "sine";
    o.frequency.setValueAtTime(f * (1 + (Math.random() - 0.5) * 0.02), now);
    o.frequency.exponentialRampToValueAtTime(f * 0.96, now + 1.4);
    const og = ctx.createGain(); og.gain.value = 1 / (i + 1.5);
    o.connect(og).connect(g);
    o.start(now); o.stop(now + 1.7);
  });
  // shimmer noise
  const nb = ctx.createBuffer(1, ctx.sampleRate * 0.3, ctx.sampleRate);
  const nd = nb.getChannelData(0);
  for (let i = 0; i < nd.length; i++) nd[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.05));
  const src = ctx.createBufferSource(); src.buffer = nb;
  const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 1200; bp.Q.value = 0.7;
  const ng = ctx.createGain(); ng.gain.value = 0.25;
  src.connect(bp).connect(ng).connect(ctx.destination);
  src.start(now);
}

// dispatch a hit by instrument + lane
function instrumentHit(instrument, lane) {
  if (instrument === "cymbal") cymbalHit();
  else if (instrument === "gong") gongHit();
  else drumHit(lane === "center" ? "dom" : "duk");
}
function uiSound(type) {
  if (!SOUND_ON) return;
  const ctx = getACtx(); if (!ctx) return;
  const now = ctx.currentTime;
  const o = ctx.createOscillator(); const g = ctx.createGain();
  o.type = "triangle";
  const f = type === "win" ? 660 : type === "fail" ? 180 : type === "miss" ? 140 : 520;
  o.frequency.setValueAtTime(f, now);
  if (type === "win") o.frequency.exponentialRampToValueAtTime(1320, now + 0.18);
  if (type === "fail") o.frequency.exponentialRampToValueAtTime(90, now + 0.3);
  g.gain.setValueAtTime(0.0001, now);
  g.gain.exponentialRampToValueAtTime(0.3, now + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, now + (type === "win" || type === "fail" ? 0.35 : 0.12));
  o.connect(g).connect(ctx.destination);
  o.start(now); o.stop(now + 0.4);
}

// ── Chart generation: build a note timeline for a level ──────
// Returns array of {t (ms), lane: 'left'|'center'|'right'} sorted by t.
// center = dom (deep), left/right corners = duk (sharp).
function buildChart(level) {
  // difficulty grows with level
  const bpm = 84 + Math.min(level, 10) * 6;        // 90..144
  const beat = 60000 / bpm;
  const bars = 16;                                  // ~ length
  const density = Math.min(0.4 + level * 0.06, 0.92);
  const notes = [];
  let seed = level * 9301 + 49297;
  const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
  let t = beat * 4; // lead-in
  const pickLane = () => {
    const r = rnd();
    // dom (center) is the backbone of the rhythm; duk corners accent it
    if (r < 0.5) return "center";
    return r < 0.75 ? "left" : "right";
  };
  for (let b = 0; b < bars; b++) {
    const steps = 4; // quarter notes
    for (let s = 0; s < steps; s++) {
      const at = t + (b * steps + s) * beat;
      if (s === 0 || rnd() < density) {
        // downbeats favor the dom
        const lane = s === 0 ? "center" : pickLane();
        // occasional dom + corner combo at higher levels
        if (level >= 4 && rnd() < 0.12 && lane !== "center") {
          notes.push({ t: at, lane: "center" });
          notes.push({ t: at, lane });
          continue;
        }
        notes.push({ t: at, lane });
      }
    }
  }
  return notes.sort((a, b) => a.t - b.t);
}

// ── Shared small HUD chip ───────────────────────────────────
function HudChip({ icon, value, style }) {
  return (
    <div className="hud-chip" style={style}>
      <img src={icon} alt="" />
      <span>{value}</span>
    </div>
  );
}

Object.assign(window, {
  IMG, loadSave, persist, defaultSave,
  drumHit, cymbalHit, gongHit, instrumentHit, uiSound, setSoundOn, getACtx,
  unlockAudio, getBgAudio,
  buildChart, HudChip,
});
