/* global React, IMG, HudChip, uiSound */
const { useState: ulS, useRef: ulR, useEffect: ulE } = React;

function TopBar({ save, onBack }) {
  return (
    <div style={{ position: "absolute", top: 18, left: 0, right: 0, display: "flex", justifyContent: "space-between", alignItems: "center", padding: "0 26px", zIndex: 5 }}>
      <button className="imgbtn" onClick={onBack} style={{ width: 64 }}><img src={IMG.slClose} alt="Back" /></button>
      <div style={{ display: "flex", gap: 14 }}>
        <HudChip icon={IMG.lvStar} value={save.totalStars} />
        <HudChip icon={IMG.lvCoin} value={save.coins} />
        <HudChip icon={IMG.lvLife} value={save.lives} />
      </div>
    </div>
  );
}

// ══ WORLD SELECT ════════════════════════════════════════════
function WorldSelectScreen({ worlds, save, starsOf, onPick, onBack }) {
  return (
    <div className="gscreen" style={{ backgroundImage: `url(${IMG.lvBg})` }}>
      <TopBar save={save} onBack={onBack} />
      <div style={{ position: "absolute", top: 80, left: "50%", transform: "translateX(-50%)", textAlign: "center" }}>
        <div className="title-shadow" style={{ color: "var(--cream)", fontWeight: 800, fontSize: 40 }}>Race Mode</div>
        <div style={{ color: "rgba(246,234,208,0.8)", fontSize: 20, fontWeight: 600 }}>Pick a world · 選擇</div>
      </div>
      <div style={{ position: "absolute", top: "50%", left: "50%", transform: "translate(-50%,-42%)", display: "flex", gap: 22, flexWrap: "wrap", justifyContent: "center", width: 1360 }}>
        {worlds.map((w, i) => {
          const earned = w.levels.reduce((a, l) => a + starsOf(w.id, l.id), 0);
          const total = w.levels.length * 3;
          const isCym = w.instrument === "cymbal";
          return (
            <button key={w.id} className="imgbtn floaty" onClick={() => { uiSound("tap"); onPick(i); }}
              style={{ width: 232, animationDelay: `${i * 0.1}s` }}>
              <div style={{
                width: 232, height: 250, borderRadius: 26, position: "relative", overflow: "hidden",
                background: isCym ? "linear-gradient(160deg,#3a2a6e,#1d1147)" : "linear-gradient(160deg,#5e1015,#2c0d10)",
                border: "4px solid var(--gold)", boxShadow: "0 10px 26px rgba(0,0,0,0.5), inset 0 2px 0 rgba(255,255,255,0.15)",
                display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 6,
              }}>
                <div className="cn-stamp" style={{ fontFamily: "var(--font)", fontWeight: 800, fontSize: 76, color: "var(--gold-bright)", lineHeight: 1, textShadow: "0 3px 0 rgba(0,0,0,0.3)" }}>{w.cn}</div>
                <div style={{ color: "var(--cream)", fontWeight: 800, fontSize: 26 }}>{w.name}</div>
                <div style={{ color: "rgba(246,234,208,0.7)", fontWeight: 700, fontSize: 15 }}>{w.levels.length} levels</div>
                <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 4 }}>
                  <img src={IMG.lvStar} alt="" style={{ width: 26 }} />
                  <span style={{ color: "var(--gold-bright)", fontWeight: 800, fontSize: 20 }}>{earned}/{total}</span>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ══ LEVELS LINE (per world) ═════════════════════════════════
function LevelsScreen({ world, onPick, onBack, save, starsOf, unlocked }) {
  const total = world.levels.length;
  const cols = Math.min(total, 6);
  const pts = world.levels.map((_, i) => {
    const col = i % cols, row = Math.floor(i / cols);
    const x = 180 + col * ((1480 - 360) / Math.max(1, cols - 1 || 1));
    const y = 250 + row * 180 + (col % 2 ? 40 : 0);
    return { x: cols === 1 ? 740 : x, y };
  });
  return (
    <div className="gscreen" style={{ backgroundImage: `url(${IMG.lvBg})` }}>
      <TopBar save={save} onBack={onBack} />
      <div style={{ position: "absolute", top: 80, left: "50%", transform: "translateX(-50%)", color: "var(--cream)", fontWeight: 800, fontSize: 34 }} className="title-shadow">
        {world.cn} · {world.name}
      </div>
      <svg viewBox="0 0 1480 720" style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}>
        <polyline points={pts.map(p => `${p.x},${p.y}`).join(" ")} fill="none" stroke="rgba(246,234,208,0.3)" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="2 24" />
      </svg>
      {world.levels.map((lv, i) => {
        const stars = starsOf(world.id, lv.id);
        const isUnlocked = (i + 1) <= unlocked;
        const img = !isUnlocked ? IMG.lvLock : stars >= 3 ? IMG.lvDone3 : stars === 2 ? IMG.lvDone2 : stars === 1 ? IMG.lvDone1 : IMG.lvPlaying;
        const p = pts[i];
        return (
          <button key={lv.id} className={isUnlocked ? "imgbtn floaty" : "imgbtn"}
            onClick={() => { if (isUnlocked) { uiSound("tap"); onPick(i); } }}
            style={{ position: "absolute", left: p.x, top: p.y, width: 96, transform: "translate(-50%,-50%)", cursor: isUnlocked ? "pointer" : "not-allowed", animationDelay: `${i * 0.12}s`, filter: isUnlocked ? "drop-shadow(0 6px 12px rgba(0,0,0,0.4))" : "grayscale(0.3) drop-shadow(0 6px 12px rgba(0,0,0,0.4))" }}>
            <img src={img} alt={`Level ${i + 1}`} />
            <span style={{ position: "absolute", top: isUnlocked ? "38%" : "46%", left: "50%", transform: "translate(-50%,-50%)", color: isUnlocked ? "var(--ink)" : "rgba(255,255,255,0.85)", fontWeight: 800, fontSize: 30, textShadow: isUnlocked ? "0 1px 0 rgba(255,255,255,0.4)" : "0 1px 3px rgba(0,0,0,0.6)", pointerEvents: "none" }}>{isUnlocked ? i + 1 : ""}</span>
          </button>
        );
      })}
    </div>
  );
}

// ══ START LEVEL WINDOW ══════════════════════════════════════
function StartLevelScreen({ world, levelIdx, stars, onPlay, onClose, save }) {
  const [press, setPress] = ulS(false);
  const num = levelIdx + 1;
  return (
    <div className="gscreen" style={{ backgroundImage: `url(${IMG.lvBg})` }}>
      <div className="backdrop">
        <div className="pop" style={{ position: "relative", width: 460 }}>
          <img src={IMG.slWindow} alt="" style={{ width: "100%", display: "block", filter: "drop-shadow(0 16px 30px rgba(0,0,0,0.5))" }} />
          <span style={{ position: "absolute", top: "7.5%", left: "50%", transform: "translateX(-50%)", color: "var(--cream)", fontWeight: 800, fontSize: 38, textShadow: "0 2px 0 rgba(0,0,0,0.35)", whiteSpace: "nowrap" }}>
            {world.name} · {num}
          </span>
          <div style={{ position: "absolute", top: "26%", left: "50%", transform: "translateX(-50%)", display: "flex", gap: 10 }}>
            {[1, 2, 3].map((s) => (<img key={s} src={s <= stars ? IMG.vicSmallStarFull : IMG.vicSmallStar} alt="" style={{ width: 46 }} />))}
          </div>
          <div style={{ position: "absolute", top: "62%", left: "50%", transform: "translateX(-50%)", display: "flex", gap: 18, alignItems: "center" }}>
            <span style={{ display: "flex", alignItems: "center", gap: 6, color: "var(--ink)", fontWeight: 800, fontSize: 24 }}>
              <img src={IMG.lvCoin} alt="" style={{ width: 36 }} /> +{num * 15}
            </span>
            <span style={{ color: "var(--gold-deep)", fontWeight: 700, fontSize: 20 }}>♩ 120 BPM</span>
          </div>
        </div>
        <button className="imgbtn pulse" onMouseDown={() => setPress(true)} onMouseUp={() => setPress(false)} onMouseLeave={() => setPress(false)}
          onClick={() => { uiSound("tap"); onPlay(); }} style={{ position: "absolute", bottom: 96, left: "50%", transform: "translateX(-50%)", width: 220 }}>
          <img src={IMG.slPlay} alt="Play" />
        </button>
        <button className="imgbtn" onClick={onClose} style={{ position: "absolute", top: 40, right: 60, width: 66 }}><img src={IMG.slClose} alt="Close" /></button>
      </div>
    </div>
  );
}

// ══ TEAM LIST ═══════════════════════════════════════════════
function TeamListScreen({ team, save, onPick, onBack, unlocked }) {
  return (
    <div className="gscreen" style={{ backgroundImage: `url(${IMG.lvBg})` }}>
      <TopBar save={save} onBack={onBack} />
      <div style={{ position: "absolute", top: 80, left: "50%", transform: "translateX(-50%)", textAlign: "center" }}>
        <div className="title-shadow" style={{ color: "var(--cream)", fontWeight: 800, fontSize: 40 }}>Team Mode · 合奏</div>
        <div style={{ color: "rgba(246,234,208,0.8)", fontSize: 19, fontWeight: 600 }}>Cymbals → Gong → Drum, call &amp; response</div>
      </div>
      <div style={{ position: "absolute", top: "52%", left: "50%", transform: "translate(-50%,-44%)", display: "flex", gap: 18, flexWrap: "wrap", justifyContent: "center", width: 1320 }}>
        {team.map((t, i) => {
          const stars = (save.teamStars || {})[t.id] || 0;
          const isUnlocked = (i + 1) <= unlocked;
          return (
            <button key={t.id} className={isUnlocked ? "imgbtn floaty" : "imgbtn"} onClick={() => { if (isUnlocked) { uiSound("tap"); onPick(i); } }}
              style={{ width: 150, animationDelay: `${i * 0.08}s`, cursor: isUnlocked ? "pointer" : "not-allowed" }}>
              <div style={{ width: 150, height: 168, borderRadius: 22, position: "relative", background: isUnlocked ? "linear-gradient(160deg,#3a2a6e,#1d1147)" : "#241a3a", border: `4px solid ${isUnlocked ? "var(--gold)" : "rgba(232,196,106,0.3)"}`, boxShadow: "0 8px 20px rgba(0,0,0,0.5)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 6, filter: isUnlocked ? "none" : "grayscale(0.5)" }}>
                <div style={{ fontWeight: 800, fontSize: 46, color: "var(--gold-bright)", lineHeight: 1 }}>{isUnlocked ? i + 1 : "🔒"}</div>
                <div style={{ color: "var(--cream)", fontWeight: 700, fontSize: 16 }}>Team {i + 1}</div>
                <div style={{ display: "flex", gap: 3 }}>
                  {[1, 2, 3].map((s) => (<img key={s} src={s <= stars ? IMG.vicSmallStarFull : IMG.vicSmallStar} alt="" style={{ width: 22 }} />))}
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

window.WorldSelectScreen = WorldSelectScreen;
window.LevelsScreen = LevelsScreen;
window.StartLevelScreen = StartLevelScreen;
window.TeamListScreen = TeamListScreen;
