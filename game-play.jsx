/* global React, IMG, HudChip, drumHit, instrumentHit, uiSound, getACtx, getBgAudio */
const { useState: upS, useEffect: upE, useRef: upR, useCallback: upC } = React;

// ── Lane geometry (1480×720 field) — tuned to the drum art ──
// center = dom (deep skin hit), left/right = duk (sharp corner taps)
const VP = { x: 740, y: 80 };                 // vanishing point (top)
const TARGET = {
  left:   { x: 475, y: 520 },
  center: { x: 745, y: 565 },
  right:  { x: 1010, y: 520 },
};
const LANES = ["left", "center", "right"];
const SOUND_OF = { left: "duk", center: "dom", right: "duk" };
const TRAVEL_MS = 1900;
const NOTE_W = 232;                            // width at full (target) scale
const SPAWN_SCALE = 0.24;
const HIT_OK = 340;                            // ms hit window
const HIT_GOOD = 210;
const HIT_PERF = 110;

function lerp(a, b, t) { return a + (b - a) * t; }

// ══ GAMEPLAY ════════════════════════════════════════════════
function GameplayScreen({ level, levelData, instrument = "drum", label, onFinish, onQuit, save, travelMs = TRAVEL_MS, hitMul = 1, audioOffset = 0, onAudioOffset, round }) {
  const [frame, setFrame] = upS({ notes: [], flashes: [] });
  const [combo, setCombo] = upS(0);
  const [progress, setProgress] = upS(0);       // 0..1 of stars fill
  const [starsEarned, setStarsEarned] = upS(0);
  const [judge, setJudge] = upS(null);          // {text,color,lane,id}
  const [paused, setPaused] = upS(false);
  const [press, setPress] = upS({ left: false, right: false });
  const [countdown, setCountdown] = upS(3);
  const [offset, setOffset] = upS(audioOffset);
  const offsetRef = upR(audioOffset);

  const leadIn = (levelData && levelData.chart && levelData.chart.leadIn) || 1900;
  const rawNotes = (levelData && levelData.chart && levelData.chart.notes) || [];
  // Convert stored time (= audioMs + leadIn) into in-game hit time for the
  // chosen travel speed: hitT = audioMs + travelMs.  audioMs = t - leadIn.
  const notesRef = upR(rawNotes.map((n, i) => ({
    lane: n.lane, m: n.t - leadIn, t: (n.t - leadIn) + travelMs,
    id: i, hit: false, missed: false,
  })));
  const audioRef = upR(null);        // shared HTMLAudioElement (media channel)
  const audioStartedRef = upR(false);
  const startRef = upR(0);
  const rafRef = upR(0);
  const flashRef = upR([]);
  const statsRef = upR({ hits: 0, misses: 0, combo: 0, maxCombo: 0, perfect: 0 });
  const pausedRef = upR(false);
  const finishedRef = upR(false);
  const pauseAtRef = upR(0);
  const lastNoteT = notesRef.current.length ? notesRef.current[notesRef.current.length - 1].t : 0;
  const audioDur = (levelData && levelData.chart && levelData.chart.duration) || (lastNoteT + 800);
  const okWin = HIT_OK * hitMul, goodWin = HIT_GOOD * hitMul, perfWin = HIT_PERF * hitMul;

  // current song time (ms). Once the track is playing, slave the clock to the
  // audio element so notes stay locked to what you hear.
  const songClock = () => {
    const a = audioRef.current;
    if (audioStartedRef.current && a) return a.currentTime * 1000 + travelMs;
    return performance.now() - startRef.current;
  };

  // point the shared media element at this level's track
  upE(() => {
    const a = getBgAudio();
    audioRef.current = a;
    try {
      a.pause();
      a.loop = false;
      if (levelData && levelData.audio) { a.src = levelData.audio; a.load(); }
      else { try { a.removeAttribute("src"); a.load(); } catch (e2) {} }
    } catch (e) {}
    return () => { try { a.pause(); } catch (e) {} };
  }, []);

  // countdown then start
  upE(() => {
    let c = 3;
    setCountdown(3);
    const id = setInterval(() => {
      c -= 1;
      setCountdown(c);
      if (c <= 0) { clearInterval(id); startRef.current = performance.now(); loop(); }
    }, 750);
    return () => { clearInterval(id); cancelAnimationFrame(rafRef.current); };
  }, []);

  const finish = (failed) => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    cancelAnimationFrame(rafRef.current);
    if (audioRef.current) { try { audioRef.current.pause(); } catch (e) {} }
    const s = statsRef.current;
    const totalNotes = notesRef.current.length;
    const acc = totalNotes ? s.hits / totalNotes : 0;
    let stars = 0;
    if (acc >= 0.9) stars = 3; else if (acc >= 0.7) stars = 2; else if (acc >= 0.45) stars = 1;
    const win = stars >= 1 && !failed;
    uiSound(win ? "win" : "fail");
    onFinish({
      level, win, stars,
      hits: s.hits, misses: s.misses, maxCombo: s.maxCombo, total: totalNotes,
      accuracy: Math.round(acc * 100),
      coins: win ? (level ? level * 15 : 30) + stars * 10 : 0,
    });
  };

  const loop = () => {
    rafRef.current = requestAnimationFrame(loop);
    if (pausedRef.current) return;
    const rawT = songClock();
    // kick off the backing track once the lead-in runway has elapsed.
    if (!audioStartedRef.current && rawT >= travelMs && audioRef.current && levelData && levelData.audio) {
      const a = audioRef.current;
      audioStartedRef.current = true;
      try { a.currentTime = 0; const pr = a.play(); if (pr && pr.catch) pr.catch(() => {}); } catch (e) {}
    }
    // note clock: shifted by the audio-sync offset so notes line up with the
    // sound the player actually hears (compensates output latency).
    const songT = rawT - offsetRef.current;
    const active = [];
    for (const n of notesRef.current) {
      if (n.hit) continue;
      const appear = n.t - travelMs;
      if (songT < appear) continue;
      const p = (songT - appear) / travelMs;     // 0..1+ at/after target
      if (!n.missed && songT > n.t + okWin) {
        n.missed = true;
        statsRef.current.misses += 1;
        statsRef.current.combo = 0;
        setCombo(0);
      }
      if (p > 1.18) continue;                       // off the bottom
      const tgt = TARGET[n.lane];
      const x = lerp(VP.x, tgt.x, p);
      const y = lerp(VP.y, tgt.y, p);
      const scale = lerp(SPAWN_SCALE, 1, p);
      active.push({ id: n.id, lane: n.lane, x, y, scale, missed: n.missed, opacity: n.missed ? Math.max(0, 1 - (p - 1) * 3) : 1 });
    }
    // prune flashes
    flashRef.current = flashRef.current.filter(f => performance.now() - f.born < 360);
    setFrame({ notes: active, flashes: [...flashRef.current] });

    const a = audioRef.current;
    const audioDone = audioStartedRef.current && a && (a.ended || a.currentTime * 1000 >= audioDur - 60);
    if (audioDone || songT > lastNoteT + 1600) finish(false);
  };

  const registerHit = (lane) => {
    if (pausedRef.current || finishedRef.current || countdown > 0) return;
    drumHit && instrumentHit(instrument, lane);
    setPress(p => ({ ...p, [lane]: true }));
    setTimeout(() => setPress(p => ({ ...p, [lane]: false })), 110);
    const songT = songClock() - offsetRef.current;
    // find nearest hittable note in lane
    let best = null, bestDelta = Infinity;
    for (const n of notesRef.current) {
      if (n.hit || n.missed || n.lane !== lane) continue;
      const d = Math.abs(songT - n.t);
      if (d < bestDelta) { bestDelta = d; best = n; }
    }
    flashRef.current.push({ lane, born: performance.now(), id: Math.random() });
    if (best && bestDelta <= okWin) {
      best.hit = true;
      const s = statsRef.current;
      s.hits += 1; s.combo += 1; s.maxCombo = Math.max(s.maxCombo, s.combo);
      let text = "GOOD", color = "#7fd0d8";
      if (bestDelta <= perfWin) { text = "PERFECT!"; color = "#ffd84a"; s.perfect += 1; }
      else if (bestDelta <= goodWin) { text = "GREAT"; color = "#ff7be0"; }
      setCombo(s.combo);
      setJudge({ text, color, lane, id: Math.random() });
      // progress toward stars
      const total = notesRef.current.length;
      const frac = s.hits / total;
      setProgress(Math.min(1, frac));
      setStarsEarned(frac >= 0.9 ? 3 : frac >= 0.7 ? 2 : frac >= 0.45 ? 1 : 0);
    } else {
      // empty tap — small penalty to combo only if very off
      setJudge({ text: "", color: "#fff", lane, id: Math.random() });
    }
  };

  // keyboard
  upE(() => {
    const kd = (e) => {
      if (e.repeat) return;
      if (e.key === "a" || e.key === "A" || e.key === "ArrowLeft") registerHit("left");
      if (e.key === " " || e.key === "s" || e.key === "S" || e.key === "ArrowDown" || e.key === "ArrowUp") registerHit("center");
      if (e.key === "l" || e.key === "L" || e.key === "ArrowRight") registerHit("right");
      if (e.key === "Escape") togglePause();
    };
    window.addEventListener("keydown", kd);
    return () => window.removeEventListener("keydown", kd);
  }, [countdown]);

  const changeOffset = (delta) => {
    const v = Math.max(-300, Math.min(400, (offsetRef.current || 0) + delta));
    offsetRef.current = v;
    setOffset(v);
    if (onAudioOffset) onAudioOffset(v);
  };

  const togglePause = () => {
    if (finishedRef.current) return;
    const np = !pausedRef.current;
    pausedRef.current = np;
    setPaused(np);
    const a = audioRef.current;
    if (np) {
      pauseAtRef.current = performance.now();
      if (a && audioStartedRef.current) { try { a.pause(); } catch (e) {} }
    } else {
      startRef.current += performance.now() - pauseAtRef.current;
      if (a && audioStartedRef.current) { try { const pr = a.play(); if (pr && pr.catch) pr.catch(() => {}); } catch (e) {} }
    }
  };

  const noteImg = (lane, pressed) => {
    if (lane === "center") return pressed ? IMG.noteYellowPress : IMG.noteYellow;
    if (lane === "left") return pressed ? IMG.noteYellowLeftPress : IMG.noteYellowLeft;
    return pressed ? IMG.notePurpleRightPress : IMG.notePurpleRight;
  };

  return (
    <div className="gscreen" style={{ backgroundImage: `url(${IMG.gpBg})` }}>
      {/* ── Falling notes ── */}
      {frame.notes.map((n) => (
        <div key={n.id} className="note" style={{
          left: n.x, top: n.y, width: NOTE_W, height: NOTE_W * 0.49,
          transform: `translate(-50%,-50%) scale(${n.scale})`,
          opacity: n.opacity,
          filter: n.missed ? "grayscale(0.7)" : "drop-shadow(0 4px 8px rgba(0,0,0,0.4))",
        }}>
          <img src={noteImg(n.lane, false)} alt="" />
        </div>
      ))}

      {/* ── Target / impact zones ── */}
      {LANES.map((lane) => (
        <div key={lane} style={{
          position: "absolute", left: TARGET[lane].x, top: TARGET[lane].y,
          width: NOTE_W, height: NOTE_W * 0.49, transform: "translate(-50%,-50%)",
          opacity: press[lane] ? 1 : 0.32, transition: "opacity 0.08s",
          pointerEvents: "none",
          filter: press[lane] ? "drop-shadow(0 0 20px rgba(255,255,255,0.7))" : "none",
        }}>
          <img src={noteImg(lane, true)} alt="" style={{ width: "100%" }} />
        </div>
      ))}

      {/* ── Hit flashes ── */}
      {frame.flashes.map((f) => (
        <div key={f.id} className="hitflash" style={{
          position: "absolute", left: TARGET[f.lane].x, top: TARGET[f.lane].y,
          width: 200, height: 200, transform: "translate(-50%,-50%)",
          borderRadius: "50%",
          background: f.lane === "center" ? "radial-gradient(circle, rgba(255,220,120,0.85), transparent 70%)" : "radial-gradient(circle, rgba(170,120,235,0.8), transparent 70%)",
          pointerEvents: "none",
        }} />
      ))}

      {/* ── Judgement text ── */}
      {judge && judge.text && (
        <div key={judge.id} className="judge" style={{
          left: TARGET[judge.lane].x, top: TARGET[judge.lane].y - 60,
          transform: "translateX(-50%)", color: judge.color,
        }}>{judge.text}</div>
      )}

      {/* ── Tap zones ── */}
      <div className="tapzone" onPointerDown={(e) => { e.preventDefault(); registerHit("left"); }}
        style={{ left: 0, width: 420 }} />
      <div className="tapzone" onPointerDown={(e) => { e.preventDefault(); registerHit("center"); }}
        style={{ left: 420, width: 640 }} />
      <div className="tapzone" onPointerDown={(e) => { e.preventDefault(); registerHit("right"); }}
        style={{ right: 0, width: 420 }} />

      {/* ── Top HUD: score bar + lives/coins ── */}
      <div style={{ position: "absolute", top: 16, left: 22, width: 560 }}>
        <ScoreBar progress={progress} stars={starsEarned} />
      </div>
      <div style={{ position: "absolute", top: 18, right: 22, display: "flex", gap: 12, alignItems: "center" }}>
        <HudChip icon={IMG.gpLife} value={save.lives} />
        <HudChip icon={IMG.gpCoin} value={save.coins} />
        <button className="imgbtn" onClick={togglePause} style={{ width: 56 }}>
          <img src={IMG.gpSettings} alt="Pause" />
        </button>
      </div>

      {/* ── Combo ── */}
      {combo >= 3 && (
        <div key={combo} className="combo-pop" style={{
          position: "absolute", left: "50%", top: 150, transform: "translateX(-50%)",
          textAlign: "center", pointerEvents: "none",
        }}>
          <div className="title-shadow" style={{ color: "#ffd84a", fontWeight: 800, fontSize: 58, lineHeight: 1 }}>{combo}</div>
          <div style={{ color: "var(--cream)", fontWeight: 700, fontSize: 22, letterSpacing: 2 }}>COMBO</div>
        </div>
      )}

      {/* ── Lane hint labels ── */}
      {/* ── Lane hint labels (instrument-aware) ── */}
      {(() => {
        const side = instrument === "cymbal" ? "鈸 CYMBAL" : instrument === "gong" ? "" : "DUK · 角";
        const mid = instrument === "gong" ? "鑼 GONG" : instrument === "cymbal" ? "" : "DOM · 中";
        return (<>
          <div style={{ position: "absolute", bottom: 16, left: 0, width: 420, textAlign: "center", color: "rgba(246,234,208,0.55)", fontWeight: 800, fontSize: 18, letterSpacing: 1, pointerEvents: "none" }}>{side}</div>
          <div style={{ position: "absolute", bottom: 16, left: 420, width: 640, textAlign: "center", color: "rgba(255,216,74,0.85)", fontWeight: 800, fontSize: 20, letterSpacing: 1, pointerEvents: "none" }}>{mid}</div>
          <div style={{ position: "absolute", bottom: 16, right: 0, width: 420, textAlign: "center", color: "rgba(246,234,208,0.55)", fontWeight: 800, fontSize: 18, letterSpacing: 1, pointerEvents: "none" }}>{side}</div>
        </>);
      })()}
      {/* round / instrument banner */}
      {label && (
        <div style={{ position: "absolute", top: 64, left: "50%", transform: "translateX(-50%)", color: "var(--cream)", fontWeight: 800, fontSize: 22, letterSpacing: 1, pointerEvents: "none", textShadow: "0 2px 6px rgba(0,0,0,0.6)" }}>{label}</div>
      )}

      {/* ── Countdown ── */}
      {countdown > 0 && (
        <div className="backdrop" style={{ background: "rgba(10,4,20,0.5)" }}>
          <div key={countdown} className="combo-pop" style={{ color: "#ffd84a", fontWeight: 800, fontSize: 160, textShadow: "0 6px 0 rgba(0,0,0,0.3)" }}>
            {countdown}
          </div>
        </div>
      )}

      {/* ── Pause overlay ── */}
      {paused && countdown <= 0 && (
        <div className="backdrop">
          <div className="pop" style={{
            width: 460, padding: "44px 40px", borderRadius: 28, textAlign: "center",
            background: "linear-gradient(180deg, #f6ead0, #e7d3a8)",
            border: "6px solid var(--gold-deep)", boxShadow: "0 20px 50px rgba(0,0,0,0.5)",
          }}>
            <div style={{ color: "var(--ink)", fontWeight: 800, fontSize: 44, marginBottom: 20 }}>Paused</div>
            {/* Audio-sync calibration — nudge until the drum sound matches the note hitting the line */}
            <div style={{ background: "rgba(0,0,0,0.06)", borderRadius: 16, padding: "14px 16px", marginBottom: 16 }}>
              <div style={{ color: "var(--ink)", fontWeight: 700, fontSize: 18 }}>Audio sync</div>
              <div style={{ color: "rgba(58,42,20,0.7)", fontSize: 13, marginBottom: 10, fontWeight: 600 }}>
                If the sound lands after the note, raise it. If before, lower it.
              </div>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 14 }}>
                <button onClick={() => changeOffset(-20)} style={syncBtn}>−</button>
                <div style={{ minWidth: 96, textAlign: "center", fontWeight: 800, fontSize: 24, color: "var(--ink)", fontVariantNumeric: "tabular-nums" }}>
                  {offset > 0 ? "+" : ""}{offset} ms
                </div>
                <button onClick={() => changeOffset(20)} style={syncBtn}>+</button>
              </div>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <button onClick={togglePause} style={pauseBtn(true)}>Resume</button>
              <button onClick={onQuit} style={pauseBtn(false)}>Quit to map</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const pauseBtn = (primary) => ({
  border: "0", borderRadius: 100, padding: "16px 28px", cursor: "pointer",
  fontFamily: "var(--font)", fontWeight: 800, fontSize: 24,
  color: primary ? "#fff" : "var(--ink)",
  background: primary ? "linear-gradient(180deg,#ff5bd0,var(--magenta))" : "linear-gradient(180deg,#f3dfb0,#d8b86a)",
  boxShadow: "0 5px 0 rgba(0,0,0,0.18), inset 0 1px 0 rgba(255,255,255,0.4)",
});

const syncBtn = {
  width: 52, height: 52, borderRadius: 14, border: "0", cursor: "pointer",
  fontFamily: "var(--font)", fontWeight: 800, fontSize: 30, color: "#fff",
  background: "linear-gradient(180deg,#7fd0d8,#3a9aa6)",
  boxShadow: "0 4px 0 rgba(0,0,0,0.18), inset 0 1px 0 rgba(255,255,255,0.4)",
};

// ── Custom score bar (gold frame, magenta fill, 3 stars) ──
function ScoreBar({ progress, stars }) {
  return (
    <div style={{ position: "relative", display: "flex", alignItems: "center", gap: 10 }}>
      <img src={stars >= 1 ? IMG.vicBigStarFull : IMG.vicBigStar} alt="" style={{ width: 64, filter: "drop-shadow(0 3px 5px rgba(0,0,0,0.4))" }} />
      <div style={{ position: "relative", flex: 1, height: 36 }}>
        <div style={{
          position: "absolute", inset: 0, borderRadius: 100,
          background: "rgba(42,18,85,0.7)", border: "3px solid var(--gold)",
          boxShadow: "inset 0 2px 5px rgba(0,0,0,0.5)", overflow: "hidden",
        }}>
          <div style={{
            position: "absolute", left: 3, top: 3, bottom: 3,
            width: `calc(${progress * 100}% - 6px)`,
            background: "linear-gradient(180deg,#ff5bd0,var(--magenta) 70%)",
            borderRadius: 100, transition: "width 0.25s ease",
            boxShadow: "inset 0 1px 2px rgba(255,255,255,0.4)",
          }} />
        </div>
        {/* star markers */}
        {[0.45, 0.7, 0.9].map((m, i) => (
          <img key={i} src={i < stars ? IMG.vicSmallStarFull : IMG.vicSmallStar} alt=""
            style={{ position: "absolute", left: `calc(${m * 100}% - 18px)`, top: -16, width: 40, filter: "drop-shadow(0 2px 3px rgba(0,0,0,0.4))" }} />
        ))}
      </div>
    </div>
  );
}

// ══ RESULT WINDOWS (Victory / Failed) ═══════════════════════
function ResultScreen({ result, onNext, onReplay, onClose }) {
  const win = result.win;
  const bg = win ? IMG.vicWindow : IMG.failWindow;
  const [show, setShow] = upS(0);
  upE(() => {
    // stagger star reveal
    let i = 0;
    const id = setInterval(() => { i += 1; setShow(i); if (i >= 3) clearInterval(id); }, 350);
    return () => clearInterval(id);
  }, []);
  return (
    <div className="gscreen" style={{ backgroundImage: `url(${win ? IMG.gpBg : IMG.gpBg})`, backgroundColor: "#1a0b33" }}>
      <div className="backdrop">
        <div className="pop" style={{ position: "relative", width: 540 }}>
          <img src={bg} alt="" style={{ width: "100%", display: "block", filter: "drop-shadow(0 18px 36px rgba(0,0,0,0.55))" }} />

          {/* Stars */}
          <div style={{ position: "absolute", top: "40%", left: "50%", transform: "translateX(-50%)", display: "flex", gap: 8, alignItems: "flex-start" }}>
            {[0, 1, 2].map((i) => {
              const filled = win && i < result.stars && show > i;
              const big = i === 1;
              const fullImg = win ? IMG.vicBigStarFull : IMG.failBigStar;
              const fullSm = win ? IMG.vicSmallStarFull : IMG.failSmallStar;
              const emptyBig = win ? IMG.vicBigStar : IMG.failBigStar;
              const emptySm = win ? IMG.vicSmallStar : IMG.failSmallStar;
              return (
                <img key={i}
                  src={filled ? (big ? fullImg : fullSm) : (big ? emptyBig : emptySm)}
                  alt=""
                  className={filled ? "combo-pop" : ""}
                  style={{ width: big ? 130 : 100, marginTop: big ? -18 : 14, filter: "drop-shadow(0 4px 8px rgba(0,0,0,0.4))" }}
                />
              );
            })}
          </div>

          {/* Stats */}
          <div style={{ position: "absolute", top: "62%", left: "50%", transform: "translateX(-50%)", width: "76%", textAlign: "center" }}>
            <div style={{ color: "var(--ink)", fontWeight: 800, fontSize: 30 }}>
              {result.accuracy}% accuracy
            </div>
            <div style={{ display: "flex", justifyContent: "center", gap: 30, marginTop: 8, color: "var(--gold-deep)", fontWeight: 700, fontSize: 22 }}>
              <span>Combo ×{result.maxCombo}</span>
              <span>{result.hits} hits</span>
            </div>
            {win && (
              <div style={{ display: "flex", justifyContent: "center", alignItems: "center", gap: 8, marginTop: 16, color: "var(--ink)", fontWeight: 800, fontSize: 28 }}>
                <img src={IMG.vicCoin} alt="" style={{ width: 42 }} /> +{result.coins}
              </div>
            )}
            {!win && (
              <div style={{ marginTop: 12, color: "var(--red)", fontWeight: 700, fontSize: 22 }}>
                Don't give up — try again! <img src={IMG.failLife} alt="" style={{ width: 30, verticalAlign: "middle" }} /> −1 life
              </div>
            )}
          </div>
        </div>

        {/* Buttons */}
        <div style={{ position: "absolute", bottom: 56, left: "50%", transform: "translateX(-50%)", display: "flex", gap: 26, alignItems: "center" }}>
          <button className="imgbtn" onClick={onClose} style={{ width: 80 }}>
            <img src={win ? IMG.vicClose : IMG.failClose} alt="Map" />
          </button>
          <button className="imgbtn pulse" onClick={onReplay} style={{ width: 92 }}>
            <img src={win ? IMG.vicReplay : IMG.failReplay} alt="Replay" />
          </button>
          {win && (
            <button className="imgbtn pulse" onClick={onNext} style={{ width: 92 }}>
              <img src={IMG.vicNext} alt="Next" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

window.GameplayScreen = GameplayScreen;
window.ResultScreen = ResultScreen;

// ══ TEAM PLAY (call & response: plays each segment in sequence) ══
function TeamPlayScreen({ segments, label, save, travelMs, hitMul, audioOffset, onAudioOffset, onQuit, onFinish }) {
  const [segIdx, setSegIdx] = upS(0);
  const aggRef = upR({ hits: 0, total: 0, misses: 0, maxCombo: 0 });
  const seg = segments[segIdx];
  const names = { cymbal: "鈸 Cymbals", gong: "鑼 Gong", drum: "鼓 Drum" };

  const onSegFinish = (res) => {
    const a = aggRef.current;
    a.hits += res.hits; a.total += res.total; a.misses += res.misses;
    a.maxCombo = Math.max(a.maxCombo, res.maxCombo);
    if (segIdx < segments.length - 1) {
      setSegIdx(segIdx + 1);
    } else {
      const acc = a.total ? a.hits / a.total : 0;
      let stars = 0;
      if (acc >= 0.9) stars = 3; else if (acc >= 0.7) stars = 2; else if (acc >= 0.45) stars = 1;
      const win = stars >= 1;
      onFinish({
        win, stars, hits: a.hits, misses: a.misses, maxCombo: a.maxCombo,
        accuracy: Math.round(acc * 100), coins: win ? 40 + stars * 15 : 0,
      });
    }
  };

  return (
    <GameplayScreen
      key={segIdx}
      levelData={{ audio: seg.audio, resourceKey: seg.resourceKey, chart: seg.chart }}
      instrument={seg.instrument}
      label={`${label} — ${names[seg.instrument] || ""} (${segIdx + 1}/${segments.length})`}
      save={save} travelMs={travelMs} hitMul={hitMul}
      audioOffset={audioOffset} onAudioOffset={onAudioOffset}
      onQuit={onQuit} onFinish={onSegFinish}
    />
  );
}
window.TeamPlayScreen = TeamPlayScreen;
