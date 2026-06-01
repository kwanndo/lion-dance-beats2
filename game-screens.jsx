/* global React, IMG, HudChip, uiSound */
const { useState: uS, useEffect: uE, useRef: uR } = React;

// ══ LOADING ═════════════════════════════════════════════════
function LoadingScreen({ onDone }) {
  const [pct, setPct] = uS(0);
  uE(() => {
    let p = 0;
    const id = setInterval(() => {
      p += 4 + Math.random() * 8;
      if (p >= 100) { p = 100; clearInterval(id); setTimeout(onDone, 500); }
      setPct(p);
    }, 110);
    return () => clearInterval(id);
  }, []);
  const bar = pct < 33 ? IMG.loadBar0 : pct < 80 ? IMG.loadBar50 : IMG.loadBar100;
  return (
    <div className="gscreen" style={{ backgroundImage: `url(${IMG.loadBg})` }}>
      <div style={{ position: "absolute", left: "50%", bottom: 90, transform: "translateX(-50%)", width: 760, textAlign: "center" }}>
        <div style={{
          position: "relative", width: "100%", height: 52,
          background: "rgba(20,8,40,0.55)", borderRadius: 30,
          border: "3px solid var(--gold)", overflow: "hidden",
          boxShadow: "inset 0 2px 8px rgba(0,0,0,0.5)",
        }}>
          <div style={{
            position: "absolute", inset: 4, width: `calc(${pct}% - 8px)`,
            background: "linear-gradient(180deg, #ff5bd0, var(--magenta) 60%, #8e1a6a)",
            borderRadius: 24, transition: "width 0.12s linear",
            boxShadow: "inset 0 2px 4px rgba(255,255,255,0.4)",
          }} />
        </div>
        <div style={{ color: "var(--cream)", fontWeight: 700, fontSize: 26, marginTop: 14, letterSpacing: 1 }} className="title-shadow">
          Loading… {Math.round(pct)}%
        </div>
      </div>
    </div>
  );
}

// ══ HOME ════════════════════════════════════════════════════
function HomeScreen({ onPlay, save }) {
  const [press, setPress] = uS(false);
  return (
    <div className="gscreen" style={{ backgroundImage: `url(${IMG.homeBg})` }}>
      {/* HUD top-right */}
      <div style={{ position: "absolute", top: 22, right: 26, display: "flex", gap: 14 }}>
        <HudChip icon={IMG.lvCoin} value={save.coins} />
        <HudChip icon={IMG.lvLife} value={save.lives} />
      </div>

      {/* Title + lion + drum are baked into the background art */}

      {/* Play button (gem on ingot) */}
      <button
        className="imgbtn pulse"
        onMouseDown={() => setPress(true)}
        onMouseUp={() => setPress(false)}
        onMouseLeave={() => setPress(false)}
        onClick={() => { uiSound("tap"); onPlay(); }}
        style={{ position: "absolute", left: "50%", bottom: 40, transform: "translateX(-50%)", width: 240 }}
      >
        <img src={press ? IMG.homePlayClick : IMG.homePlay} alt="Play" />
      </button>
    </div>
  );
}

// ══ DAILY LOGIN ═════════════════════════════════════════════
function DailyLoginScreen({ onClaim, save }) {
  const days = [
    { d: 1, type: "coin", amt: 20 }, { d: 2, type: "coin", amt: 30 },
    { d: 3, type: "life", amt: 1 }, { d: 4, type: "coin", amt: 50 },
    { d: 5, type: "life", amt: 2 }, { d: 6, type: "coin", amt: 80 },
    { d: 7, type: "life", amt: 3 },
  ];
  const claimDay = (save.dailyClaimedDay || 0) + 1;
  return (
    <div className="gscreen" style={{ backgroundImage: `url(${IMG.dlBg})` }}>
      <div className="backdrop" style={{ background: "rgba(10,4,20,0.4)" }}>
        <div className="pop" style={{ position: "relative", width: 1180 }}>
          <img src={IMG.dlBar} alt="" style={{ width: "100%", display: "block", filter: "drop-shadow(0 12px 24px rgba(0,0,0,0.5))" }} />
          {/* day cells overlay */}
          <div style={{ position: "absolute", top: "34%", left: "3.5%", width: "74%", height: "46%", display: "grid", gridTemplateColumns: "repeat(7,1fr)", gap: "1.1%" }}>
            {days.map((day) => {
              const claimed = day.d <= (save.dailyClaimedDay || 0);
              const isNext = day.d === claimDay;
              return (
                <div key={day.d} style={{
                  position: "relative", display: "flex", flexDirection: "column",
                  alignItems: "center", justifyContent: "center", gap: 2,
                  borderRadius: 14,
                  border: isNext ? "3px solid var(--magenta)" : "none",
                  background: isNext ? "rgba(214,31,158,0.12)" : "transparent",
                  boxShadow: isNext ? "0 0 18px rgba(214,31,158,0.5)" : "none",
                }}>
                  <img src={day.type === "coin" ? IMG.dlCoin : IMG.dlLife} alt="" style={{ width: "54%", opacity: claimed ? 0.4 : 1 }} />
                  <span style={{ color: "var(--ink)", fontWeight: 800, fontSize: 22 }}>×{day.amt}</span>
                  {claimed && <img src={IMG.dlTick} alt="" style={{ position: "absolute", top: 6, right: 6, width: "30%" }} />}
                </div>
              );
            })}
          </div>
        </div>
        {/* claim button */}
        <button className="imgbtn pulse" onClick={() => { uiSound("tap"); onClaim(days[Math.min(claimDay, 7) - 1]); }}
          style={{ position: "absolute", bottom: 70, left: "50%", transform: "translateX(-50%)", width: 260 }}>
          <img src={IMG.dlClaim} alt="Claim" />
        </button>
      </div>
    </div>
  );
}

// ══ MAIN MENU ═══════════════════════════════════════════════
function MainMenuScreen({ onRace, onTeam, onBack, save }) {
  const [hover, setHover] = uS(null);
  return (
    <div className="gscreen" style={{ backgroundImage: `url(${IMG.mmBg})` }}>
      <div style={{ position: "absolute", top: 22, right: 26, display: "flex", gap: 14 }}>
        <HudChip icon={IMG.lvCoin} value={save.coins} />
        <HudChip icon={IMG.lvLife} value={save.lives} />
      </div>
      <button className="imgbtn" onClick={onBack} style={{ position: "absolute", top: 24, left: 26, width: 70 }}>
        <img src={IMG.slClose} alt="Back" />
      </button>

      <div style={{ position: "absolute", top: 54, left: "50%", transform: "translateX(-50%)", textAlign: "center" }}>
        <div className="title-shadow" style={{ color: "var(--cream)", fontWeight: 800, fontSize: 50, letterSpacing: 1 }}>Choose a Mode</div>
        <div style={{ color: "rgba(246,234,208,0.8)", fontSize: 22, fontWeight: 600, marginTop: 2 }}>How do you want to drum today?</div>
      </div>

      <div style={{ position: "absolute", top: "50%", left: "50%", transform: "translate(-50%,-42%)", display: "flex", gap: 70 }}>
        <div style={{ textAlign: "center" }}>
          <button className="imgbtn" onMouseEnter={() => setHover("race")} onMouseLeave={() => setHover(null)}
            onClick={() => { uiSound("tap"); onRace(); }} style={{ width: 340 }}>
            <img src={hover === "race" ? IMG.mmRaceClick : IMG.mmRace} alt="Race Mode" />
          </button>
          <div style={{ color: "var(--cream)", fontWeight: 700, fontSize: 22, marginTop: 14, maxWidth: 320 }}>
            <b style={{ fontSize: 28 }}>Race Mode</b><br />
            <span style={{ opacity: 0.8, fontSize: 18 }}>Solo — master one drum</span>
          </div>
        </div>
        <div style={{ textAlign: "center" }}>
          <button className="imgbtn" onMouseEnter={() => setHover("team")} onMouseLeave={() => setHover(null)}
            onClick={() => { uiSound("tap"); onTeam(); }} style={{ width: 340 }}>
            <img src={hover === "team" ? IMG.mmTeamClick : IMG.mmTeam} alt="Team Mode" />
          </button>
          <div style={{ color: "var(--cream)", fontWeight: 700, fontSize: 22, marginTop: 14, maxWidth: 320 }}>
            <b style={{ fontSize: 28 }}>Team Mode</b><br />
            <span style={{ opacity: 0.8, fontSize: 18 }}>Drum · cymbals · gong</span>
          </div>
        </div>
      </div>
    </div>
  );
}

window.LoadingScreen = LoadingScreen;
window.HomeScreen = HomeScreen;
window.DailyLoginScreen = DailyLoginScreen;
window.MainMenuScreen = MainMenuScreen;
