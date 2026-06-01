/* global React, ReactDOM, IMG, loadSave, persist, defaultSave, setSoundOn, WORLDS, TEAM_LEVELS,
   LoadingScreen, HomeScreen, DailyLoginScreen, MainMenuScreen, WorldSelectScreen, LevelsScreen, StartLevelScreen, TeamListScreen,
   GameplayScreen, TeamPlayScreen, ResultScreen, TweaksPanel, useTweaks, TweakSection, TweakToggle, TweakRadio, TweakSlider */
const { useState: uaS, useEffect: uaE, useRef: uaR } = React;

const WORLDS_ = (typeof window !== "undefined" && window.WORLDS) || [];
const TEAM_ = (typeof window !== "undefined" && window.TEAM_LEVELS) || [];

const TWK_DEFAULTS = /*EDITMODE-BEGIN*/{
  "noteSpeed": 100,
  "guideSound": true,
  "showDailyLogin": true,
  "autoForgiving": "normal"
}/*EDITMODE-END*/;

function useStageScale() {
  uaE(() => {
    const el = document.getElementById("game");
    const fit = () => {
      const vw = (window.visualViewport && window.visualViewport.width) || window.innerWidth;
      const vh = (window.visualViewport && window.visualViewport.height) || window.innerHeight;
      const s = Math.min(vw / 1480, vh / 720);
      el.style.transform = `translate(-50%, -50%) scale(${s})`;
    };
    fit();
    window.addEventListener("resize", fit);
    window.addEventListener("orientationchange", fit);
    if (window.visualViewport) window.visualViewport.addEventListener("resize", fit);
    const t1 = setTimeout(fit, 300);
    const t2 = setTimeout(fit, 800);
    return () => {
      window.removeEventListener("resize", fit);
      window.removeEventListener("orientationchange", fit);
      if (window.visualViewport) window.visualViewport.removeEventListener("resize", fit);
      clearTimeout(t1); clearTimeout(t2);
    };
  }, []);
}

function App() {
  const [tweaks, setTweak] = useTweaks(TWK_DEFAULTS);
  const params = new URLSearchParams(location.search);
  const jump = params.get("s");
  const [screen, setScreen] = uaS(jump || "loading");
  const [save, setSave] = uaS(loadSave);
  const [worldIdx, setWorldIdx] = uaS(0);
  const [levelIdx, setLevelIdx] = uaS(0);
  const [teamIdx, setTeamIdx] = uaS(0);
  const [result, setResult] = uaS(null);
  useStageScale();

  uaE(() => { persist(save); }, [save]);
  uaE(() => { setSoundOn(tweaks.guideSound); }, [tweaks.guideSound]);

  const update = (patch) => setSave((s) => ({ ...s, ...patch }));
  const goHome = () => setScreen("home");

  // ── progress helpers (per-world) ──
  const worldStars = save.worldStars || {};
  const starsOf = (wid, lid) => (worldStars[wid] && worldStars[wid][lid]) || 0;
  const worldUnlocked = (wid) => (save.worldUnlocked && save.worldUnlocked[wid]) || 1; // # of unlocked levels

  const world = WORLDS_[worldIdx] || WORLDS_[0];
  const hitMul = tweaks.autoForgiving === "easy" ? 1.4 : tweaks.autoForgiving === "hard" ? 0.7 : 1;
  const travelMs = 1900 * (100 / tweaks.noteSpeed);
  const audioOffset = save.audioOffset != null ? save.audioOffset : 50;

  const startRace = (li) => {
    if (save.lives <= 0) { setScreen("worldselect"); return; }
    setLevelIdx(li); setScreen("play");
  };
  const startTeam = (ti) => {
    if (save.lives <= 0) { setScreen("teamlist"); return; }
    setTeamIdx(ti); setScreen("teamplay");
  };

  const finishRace = (res) => {
    setResult({ ...res, mode: "race" });
    setSave((s) => {
      const wid = world.id, lid = world.levels[levelIdx].id;
      const ws = { ...(s.worldStars || {}) };
      const wl = { ...(ws[wid] || {}) };
      const prev = wl[lid] || 0;
      const newStars = Math.max(prev, res.win ? res.stars : 0);
      wl[lid] = newStars; ws[wid] = wl;
      const wu = { ...(s.worldUnlocked || {}) };
      const curUnlocked = wu[wid] || 1;
      if (res.win) wu[wid] = Math.max(curUnlocked, Math.min(world.levels.length, levelIdx + 2));
      return {
        ...s,
        coins: s.coins + (res.coins || 0),
        lives: res.win ? s.lives : Math.max(0, s.lives - 1),
        worldStars: ws, worldUnlocked: wu,
        totalStars: s.totalStars + Math.max(0, newStars - prev),
      };
    });
    setScreen("result");
  };

  const finishTeam = (res) => {
    setResult({ ...res, mode: "team" });
    setSave((s) => {
      const tl = TEAM_[teamIdx];
      const ts = { ...(s.teamStars || {}) };
      const prev = ts[tl.id] || 0;
      const newStars = Math.max(prev, res.win ? res.stars : 0);
      ts[tl.id] = newStars;
      const tu = Math.max(s.teamUnlocked || 1, res.win ? Math.min(TEAM_.length, teamIdx + 2) : (s.teamUnlocked || 1));
      return {
        ...s,
        coins: s.coins + (res.coins || 0),
        lives: res.win ? s.lives : Math.max(0, s.lives - 1),
        teamStars: ts, teamUnlocked: tu,
        totalStars: s.totalStars + Math.max(0, newStars - prev),
      };
    });
    setScreen("result");
  };

  let body = null;
  if (screen === "loading") body = <LoadingScreen onDone={() => setScreen("home")} />;
  else if (screen === "home") body = <HomeScreen save={save} onPlay={() => setScreen(tweaks.showDailyLogin && (save.dailyClaimedDay || 0) < 7 ? "daily" : "menu")} />;
  else if (screen === "daily") body = (
    <DailyLoginScreen save={save} onClaim={(d) => {
      update({
        coins: save.coins + (d.type === "coin" ? d.amt : 0),
        lives: save.lives + (d.type === "life" ? d.amt : 0),
        dailyClaimedDay: Math.min(7, (save.dailyClaimedDay || 0) + 1),
      });
      setScreen("menu");
    }} />
  );
  else if (screen === "menu") body = <MainMenuScreen save={save} onRace={() => setScreen("worldselect")} onTeam={() => setScreen("teamlist")} onBack={goHome} />;
  else if (screen === "worldselect") body = (
    <WorldSelectScreen save={save} worlds={WORLDS_} starsOf={starsOf}
      onPick={(wi) => { setWorldIdx(wi); setScreen("levels"); }} onBack={() => setScreen("menu")} />
  );
  else if (screen === "levels") body = (
    <LevelsScreen save={save} world={world} starsOf={starsOf} unlocked={worldUnlocked(world.id)}
      onPick={(li) => { setLevelIdx(li); setScreen("start"); }} onBack={() => setScreen("worldselect")} />
  );
  else if (screen === "start") body = (
    <StartLevelScreen world={world} levelIdx={levelIdx} stars={starsOf(world.id, world.levels[levelIdx].id)}
      save={save} onPlay={() => startRace(levelIdx)} onClose={() => setScreen("levels")} />
  );
  else if (screen === "play") body = (
    <GameplayScreen key={world.id + levelIdx} levelData={world.levels[levelIdx]} instrument={world.instrument}
      label={world.name + " · " + (levelIdx + 1)} save={save}
      travelMs={travelMs} hitMul={hitMul} audioOffset={audioOffset}
      onAudioOffset={(v) => update({ audioOffset: v })}
      onQuit={() => setScreen("levels")} onFinish={finishRace} />
  );
  else if (screen === "teamlist") body = (
    <TeamListScreen save={save} team={TEAM_} unlocked={save.teamUnlocked || 1}
      onPick={(ti) => { setTeamIdx(ti); setScreen("teamplay"); }} onBack={() => setScreen("menu")} />
  );
  else if (screen === "teamplay") body = (
    <TeamPlayScreen key={"team" + teamIdx} segments={TEAM_[teamIdx].segments}
      label={"Team " + (teamIdx + 1)} save={save}
      travelMs={travelMs} hitMul={hitMul} audioOffset={audioOffset}
      onAudioOffset={(v) => update({ audioOffset: v })}
      onQuit={() => setScreen("teamlist")} onFinish={finishTeam} />
  );
  else if (screen === "result") body = (
    <ResultScreen result={result}
      onNext={() => {
        if (result.mode === "team") { const nt = Math.min(TEAM_.length - 1, teamIdx + 1); setTeamIdx(nt); startTeam(nt); }
        else { const nl = Math.min(world.levels.length - 1, levelIdx + 1); setLevelIdx(nl); startRace(nl); }
      }}
      onReplay={() => result.mode === "team" ? startTeam(teamIdx) : startRace(levelIdx)}
      onClose={() => setScreen(result.mode === "team" ? "teamlist" : "levels")} />
  );

  return (
    <>
      {body}
      <TweaksPanel title="Tweaks">
        <TweakSection title="Gameplay">
          <TweakSlider label="Note travel speed" value={tweaks.noteSpeed} min={60} max={140} step={5} unit="%"
            onChange={(v) => setTweak("noteSpeed", v)} />
          <TweakRadio label="Difficulty" value={tweaks.autoForgiving}
            options={[{ value: "easy", label: "Easy" }, { value: "normal", label: "Normal" }, { value: "hard", label: "Hard" }]}
            onChange={(v) => setTweak("autoForgiving", v)} />
        </TweakSection>
        <TweakSection title="Audio & flow">
          <TweakSlider label="Audio sync" value={audioOffset} min={-300} max={400} step={20} unit="ms"
            onChange={(v) => update({ audioOffset: v })} />
          <TweakToggle label="Tap sound" value={tweaks.guideSound} onChange={(v) => setTweak("guideSound", v)} />
          <TweakToggle label="Show daily login" value={tweaks.showDailyLogin} onChange={(v) => setTweak("showDailyLogin", v)} />
        </TweakSection>
        <TweakSection title="Save">
          <button onClick={() => { localStorage.removeItem("ldb_save_v2"); setSave({ ...defaultSave }); setScreen("home"); }}
            style={{ width: "100%", padding: "8px", borderRadius: 8, border: "1px solid rgba(0,0,0,0.15)", background: "rgba(255,255,255,0.6)", cursor: "pointer", fontWeight: 600 }}>
            Reset progress
          </button>
        </TweakSection>
      </TweaksPanel>
    </>
  );
}

ReactDOM.createRoot(document.getElementById("game")).render(<App />);
