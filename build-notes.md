# Lion Dance Beats — build notes (internal)

## Audio/MIDI source inventory (in local "v1 Midi + Audio")
- **Level 1 – Cymbal**: 1.1–1.12 — mp3 + wav + mid. Single pitch **43** (one cymbal sound).
- **Level 2 – Gong**: 2.1–2.12 (+2.5v2, 2.6v2) — **MID ONLY, no mp3/wav** → gong has NO recorded audio. Pitch **49**.
- **Level 3 – Drum**: 3.1–3.10 — mp3. Mostly dom only (38/45), rare 48. (beginner, few duks)
- **Level 4 – Drum**: 4.1–4.10 — mp3. dom (38/45) + duk (46). Balanced.
- **Level 5 – Drum**: 5.1–5.9 — mp3. dom + duk (46).
- **Level 6 – Drum**: 6.1, 6.2, "6.3 Finish", "6.3 Lettuce", "6.8 Shop R1 Out going IN" — mp3. Heavy/long; 6.10/4.10 mix ensemble pitches (43 cymbal, 49 gong, 51).

## Chart build recipe (proven)
1. Parse MIDI (fmt0, 96 ticks/quarter, channel 0, vel 128, no tempo meta).
2. Real tempo = **120 BPM** (secPerTick = 60/120/96). Anchor to **first detected audio onset** (~0.035s) so notes line up with the recording.
   - onset detect: 5ms hop / 20ms RMS window; firstOnset = first frame > 12% of max env.
   - audioMs(note) = (firstOnset + (tick - firstTick)*secPerTick) * 1000
   - store note.t = audioMs + leadIn(1900).
3. **Lane mapping (drum):** pitch 38 & 45 → `center` (dom); pitch 46 & 48 → `left`/`right` alternating (duk). center is the majority.
4. **Cymbal:** single pitch 43 → likely all one lane (center) or 2-lane choreo TBD.
5. **Gong:** pitch 49, no audio → must synthesize or get audio.
6. Output: window.LEVEL_DATA[n] = {id, audio, resourceKey:"audio_<id>", chart:{notes,duration,bpm:120,leadIn:1900}}.
   - resolver in game-charts.js swaps audio→window.__resources[resourceKey] when bundled standalone.
   - add `<meta name="ext-resource-dependency" content="assets/audio/<id>.mp3" data-resource-id="audio_<id>">` per track in HTML head.

## Engine facts
- Backing track = shared HTMLAudioElement (window.getBgAudio) → plays through iOS media channel (ignores mute switch). Unlocked on first gesture (silent wav bless).
- Tap sounds = Web Audio synth (drumHit 'dom'/'duk').
- songClock slaved to audio.currentTime once playing; note clock = songClock - audioOffset (in-game "Audio sync" calibration, saved in save.audioOffset, default 50ms, adjustable in pause menu).
- Stage scales 1480x720, centered via translate(-50%,-50%) scale().
- Current 10 race levels: 3.2,3.1,4.1,4.3,4.2,4.5,4.7,4.8,4.4,4.9.

## Files
game.css, game-core.jsx, game-screens.jsx (loading/home/daily/menu), game-levels.jsx (levels line/start), game-play.jsx (gameplay/result), game-app.jsx (router+tweaks), game-charts.js (LEVEL_DATA). Standalone = "Lion Dance Beats (standalone).html".
