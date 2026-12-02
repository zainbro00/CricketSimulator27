import { useEffect } from 'react';
import { initWorldClash } from './game/engine';

export default function App() {
  useEffect(() => {
    const cleanup = initWorldClash();
    return cleanup;
  }, []);

  return (
    <>
      <div id="toast" />
      <div id="popLayer" />
      <div id="splash">
        <h1>
          WORLD <em>CLASH</em>
          <br />
          2026
        </h1>
        <p>TAP TO START</p>
      </div>

      <div id="app">
        <header>
          <div className="brand">
            <span className="brand-badge">INTL 2026</span>
            <span>TEXT BROADCAST</span>
          </div>
          <button className="icon-pill" id="btn-back">
            ◀ MENU
          </button>
          <div id="hdr-title" />
          <nav className="nav-tabs">
            <button className="nav-btn active" data-view="home" data-action="switch-view">
              🏠 HOME
            </button>
            <button
              className="nav-btn"
              id="nav-match"
              data-view="match"
              data-action="switch-view"
              style={{ display: 'none' }}
            >
              🔴 LIVE
            </button>
            <button className="nav-btn" data-view="leaders" data-action="switch-view">
              📊 LEADERS
            </button>
            <button className="nav-btn" data-view="squads" data-action="switch-view">
              👕 SQUADS
            </button>
            <button className="nav-btn" data-view="pvp" data-action="switch-view">
              🔒 PRIVATE ROOM
            </button>
          </nav>
          <div className="hdr-actions">
            <button className="icon-pill" data-action="open-save">
              💾 SAVE
            </button>
            <button className="icon-pill" id="btn-sfx" data-action="toggle-sfx">
              🔊 SFX ON
            </button>
            <button className="icon-pill" id="btn-fs" title="Full screen">
              ⛶
            </button>
          </div>
        </header>

        <div className="stage">
          {/* 0. MAIN MENU VIEW */}
          <section id="view-menu" className="view active">
            <div className="menu-wrap">
              <div className="menu-hero">
                <h1>
                  WORLD <em>CLASH</em>
                </h1>
                <div className="yr">2026</div>
                <div id="menu-stats" />
              </div>
              <div className="menu-grid">
                <button
                  className="menu-tile resume"
                  id="tile-resume"
                  data-go="match"
                  style={{ display: 'none' }}
                >
                  <i>▶</i>
                  <b>RESUME MATCH</b>
                  <small id="tile-resume-sub" />
                </button>
                <button className="menu-tile t-play" data-go="home">
                  <i>🏏</i>
                  <b>PLAY</b>
                  <small>QUICK MATCH</small>
                </button>
                <button className="menu-tile t-quick" data-go="quick">
                  <i>🌐</i>
                  <b>ONLINE</b>
                  <small>FIND A PLAYER</small>
                </button>
                <button className="menu-tile t-pvp" data-go="pvp">
                  <i>🔒</i>
                  <b>PRIVATE ROOM</b>
                  <small>1V1 + VOICE</small>
                </button>
                <button className="menu-tile t-cup" data-go="cup">
                  <i>🏆</i>
                  <b>TOURNAMENTS</b>
                  <small>T20 WORLD CUP &amp; TEST CHAMPIONSHIP</small>
                </button>
                <button className="menu-tile" data-go="squads">
                  <i>👕</i>
                  <b>SQUADS</b>
                  <small>T20 &amp; TEST XI</small>
                </button>
                <button className="menu-tile" data-go="leaders">
                  <i>📊</i>
                  <b>LEADERS</b>
                  <small>ALL-TIME STATS</small>
                </button>
                <button className="menu-tile" data-go="save">
                  <i>💾</i>
                  <b>SAVE</b>
                  <small>PROGRESS &amp; JSON</small>
                </button>
              </div>
            </div>
          </section>

          {/* 1. QUICK MATCH SETUP VIEW */}
          <section id="view-home" className="view">
            <div className="home-top">
              <div className="team-card" data-action="open-picker" data-slot="p1">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span className="badge b-mid">YOUR TEAM (P1)</span>
                  <span style={{ fontSize: '10px', color: '#38bdf8', fontWeight: 800 }}>🔄 CHANGE</span>
                </div>
                <div id="home-p1-body" style={{ display: 'flex', alignItems: 'center', gap: '10px' }} />
                <div id="home-p1-meta" style={{ display: 'flex', gap: '5px' }} />
              </div>

              <div className="home-center">
                <div style={{ fontWeight: 900, fontSize: '10.5px', color: '#94a3b8', letterSpacing: '0.6px' }}>
                  MATCH OVERS
                </div>
                <div className="seg-pills">
                  <button className="seg-btn" data-fmt="OV5" data-action="set-format">
                    5 OV
                  </button>
                  <button className="seg-btn" data-fmt="OV10" data-action="set-format">
                    10 OV
                  </button>
                  <button className="seg-btn active" data-fmt="OV20" data-action="set-format">
                    20 OV
                  </button>
                  <button className="seg-btn" data-fmt="TEST" data-action="set-format">
                    TEST
                  </button>
                </div>
                <button
                  className="btn btn-green"
                  style={{ width: '100%', padding: '8px', fontSize: '12px' }}
                  data-action="play-match"
                >
                  ▶ PLAY MATCH
                </button>
                <button className="btn btn-blue" style={{ width: '100%' }} data-action="watch-ai-sim">
                  📺 WATCH AI SIM
                </button>
                <button className="btn btn-dark btn-sm" style={{ width: '100%' }} data-action="swap-teams">
                  ⇄ SWAP TEAMS
                </button>
              </div>

              <div className="team-card" data-action="open-picker" data-slot="p2">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span className="badge b-stk">OPPOSITION (P2 / AI)</span>
                  <span style={{ fontSize: '10px', color: '#38bdf8', fontWeight: 800 }}>🔄 CHANGE</span>
                </div>
                <div id="home-p2-body" style={{ display: 'flex', alignItems: 'center', gap: '10px' }} />
                <div id="home-p2-meta" style={{ display: 'flex', gap: '5px' }} />
              </div>
            </div>

            <div className="panel home-bottom">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontWeight: 900, fontSize: '10.5px', color: '#94a3b8' }}>
                  📋 RECENT RESULTS &amp; SCORECARDS
                </span>
                <span style={{ fontSize: '10px', color: '#64748b', fontWeight: 800 }} id="lbl-match-count">
                  0 Played
                </span>
              </div>
              <div className="scroll-x" id="recent-strip" style={{ flex: 1 }} />
            </div>
          </section>

          {/* 2. LIVE TEXT BROADCAST MATCH VIEW */}
          <section id="view-match" className="view">
            <div className="match-hdr">
              <div id="m-hdr-bat" className="mh-bat" />
              <div id="m-hdr-ctx" className="mh-ctx" />
              <div id="m-hdr-over">
                <div className="ho-info">
                  <span id="m-over-num">OVER 1 OF 20</span>
                  <span id="m-over-runs">0 RUNS</span>
                </div>
                <div className="tiles-6grid" id="m-ball-tiles" />
              </div>
              <div id="m-hdr-bowl" className="mh-bowl" />
            </div>

            <div className="match-body-3col">
              <div className="col-left">
                <div className="panel sb-crease-panel">
                  <div className="sb-sec-hdr">
                    <span className="sb-sec-title">🏏 AT THE CREASE</span>
                    <span className="sb-pship-pill" id="m-pship">
                      P&apos;SHIP 0 (0)
                    </span>
                  </div>
                  <div className="batter-card striker" id="m-striker" />
                  <div className="batter-card" id="m-nonstriker" />
                </div>

                <div id="m-last-info">
                  <div>
                    <span>LAST OVER</span>
                    <b id="m-prev-over">--</b>
                  </div>
                  <div>
                    <span>LAST WKT</span>
                    <b id="m-last-wkt">None</b>
                  </div>
                </div>

                <div className="bowler-card" id="m-bowler" />
              </div>

              <div className="col-center" style={{ position: 'relative' }}>
                <div className="hero-banner" id="m-hero-box">
                  <div id="m-hero-title">READY FOR 1ST BALL</div>
                  <div id="m-hero-sub">Choose a shot on the right</div>
                </div>

                <div id="m-last-shot" />

                <div id="m-guess-box" role="status">
                  <div className="gs-slots">
                    <div className="gs-slot gs-bowl" id="gs-bowl">
                      <small>🎳 BOWLER</small>
                      <b />
                    </div>
                    <div className="gs-vs" id="gs-roll" />
                    <div className="gs-slot gs-bat" id="gs-bat">
                      <small>🏏 BATTER</small>
                      <b />
                    </div>
                  </div>
                  <div id="gs-verdict" />
                  <div id="gs-ranges" />
                  <div id="m-pick-row">
                    <button className="btn" id="m-pick-go" data-action="pick-go" />
                    <button className="btn btn-dark btn-sm" id="m-sim-toggle" data-action="toggle-sim-view" />
                  </div>
                </div>
              </div>

              <div className="col-right">
                <div className="shots-grid" id="m-shots-grid" />
                <div id="m-wait">🏏 OPPONENT IS BATTING…</div>

                <div className="ai-sim-box" id="m-ai-box">
                  <div className="ai-sim-hdr">
                    <div style={{ minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <span className="badge b-stk">LIVE SIM</span>
                        <span className="ai-sim-title" id="m-ai-title">
                          BOWLING IN PROGRESS
                        </span>
                      </div>
                      <div className="ai-sim-proj" id="m-ai-proj">
                        Projected: --
                      </div>
                    </div>
                  </div>

                  <div className="ai-comm-feed" id="m-ai-comm">
                    <div className="ai-comm-empty">Press 1 BALL, SIM OVER, or choose AUTOPLAY speed to watch live.</div>
                  </div>

                  <div className="ai-sim-actions">
                    <button className="btn btn-dark btn-sm" data-action="sim-ai-ball">
                      ▶ 1 BALL
                    </button>
                    <button className="btn btn-blue btn-sm" data-action="sim-ai-over">
                      ⏩ 1 OVER
                    </button>
                    <button className="btn btn-purple btn-sm" id="m-ai-5ov" data-action="sim-ai-5overs">
                      ⏭️ 5 OV
                    </button>
                    <button className="btn btn-amber btn-sm" data-action="sim-ai-innings">
                      ⚡ INNINGS
                    </button>
                  </div>

                  <div className="ai-sim-spd-row">
                    <span className="ai-spd-lbl">AUTO</span>
                    <div className="seg-pills">
                      <button className="seg-btn active" data-spd="0" data-action="set-auto-speed">
                        PAUSE
                      </button>
                      <button className="seg-btn" data-spd="500" data-action="set-auto-speed">
                        1X
                      </button>
                      <button className="seg-btn" data-spd="180" data-action="set-auto-speed">
                        3X
                      </button>
                      <button className="seg-btn" data-spd="55" data-action="set-auto-speed">
                        MAX
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* 3. TOURNAMENTS VIEW (T20 WORLD CUP & TEST CHAMPIONSHIP) */}
          <section id="view-cup" className="view">
            <div className="cup-wrap">
              <div className="cup-head">
                <div className="cup-head-left">
                  <div className="cup-mode-switch" id="cup-mode-switch">
                    <button className="tb-mode on-t20" data-cup-mode="T20">
                      🏆 T20 WORLD CUP
                    </button>
                    <button className="tb-mode" data-cup-mode="WTC">
                      🧢 TEST CHAMPIONSHIP
                    </button>
                  </div>
                  <h2 id="cup-title">🏆 T20 WORLD CUP 2026</h2>
                </div>
                <div className="cup-tabs" id="cup-tabs" />
                <div className="cup-btns" id="cup-btns" />
              </div>
              <div id="cup-body" className="cup-body" />
            </div>
            <div id="cup-modal" className="cup-modal" />
          </section>

          {/* 4. LEADERBOARDS VIEW */}
          <section id="view-leaders" className="view">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontWeight: 900, fontSize: '12px' }}>
                📊 WORLD CLASH 2026 ALL-TIME LEADERBOARDS
              </span>
            </div>
            <div className="leaders-3col">
              <div className="panel" style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <div style={{ fontWeight: 900, color: '#f59e0b', fontSize: '11px' }}>🧢 GOLDEN BAT CAP (RUNS)</div>
                <table className="tbl">
                  <tbody id="lb-bat" />
                </table>
              </div>
              <div className="panel" style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <div style={{ fontWeight: 900, color: '#a855f7', fontSize: '11px' }}>🎯 GOLDEN BALL CAP (WICKETS)</div>
                <table className="tbl">
                  <tbody id="lb-bowl" />
                </table>
              </div>
              <div className="panel" style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <div style={{ fontWeight: 900, color: '#10b981', fontSize: '11px' }}>⭐ MVP POINTS INDEX</div>
                <table className="tbl">
                  <tbody id="lb-mvp" />
                </table>
              </div>
            </div>
          </section>

          {/* 5. SQUADS VIEW (SEPARATE T20 & TEST PLAYING XI) */}
          <section id="view-squads" className="view">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
              <div className="scroll-x" id="squads-tabs" />
              <div style={{ display: 'flex', alignItems: 'center', gap: '5px', flexWrap: 'wrap' }}>
                <div className="sq-fmt-pill" id="squads-fmt-pill">
                  <button className="sq-fmt-btn on-t20" data-action="squad-fmt" data-sqfmt="T20">
                    🏏 T20 XI
                  </button>
                  <button className="sq-fmt-btn" data-action="squad-fmt" data-sqfmt="TEST">
                    🧢 TEST XI
                  </button>
                </div>
                <button className="btn btn-blue btn-sm" data-action="auto-order-squad">
                  ✨ ORDER XI
                </button>
                <button className="btn btn-amber btn-sm" data-action="auto-best-xi">
                  ⚡ BEST XI
                </button>
                <button className="btn btn-dark btn-sm" data-action="reset-team-roster">
                  ↺ RESET
                </button>
              </div>
            </div>
            <div id="squads-swap-bar" />
            <div className="squad-tiers-wrap" id="squads-grid" />
          </section>

          {/* 6. QUICK ONLINE MATCHMAKING VIEW */}
          <section id="view-quick" className="view">
            <div className="lobby">
              <div className="lobby-card">
                <div className="lobby-title">
                  ONLINE <em>MATCH</em>
                </div>
                <div id="qm-team-card" className="ol-team-box" data-action="open-picker" data-slot="online" />
                <div className="seg-pills" id="qm-fmt-pills">
                  <button className="seg-btn" data-fmt="OV5" data-action="set-format">
                    5 OV
                  </button>
                  <button className="seg-btn" data-fmt="OV10" data-action="set-format">
                    10 OV
                  </button>
                  <button className="seg-btn active" data-fmt="OV20" data-action="set-format">
                    20 OV
                  </button>
                  <button className="seg-btn" data-fmt="TEST" data-action="set-format">
                    TEST
                  </button>
                </div>
                <label
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px',
                    fontSize: '11px',
                    fontWeight: 900,
                    color: '#94a3b8',
                    cursor: 'pointer'
                  }}
                >
                  <input type="checkbox" className="chk-involved" /> INVOLVED (BOWLER GUESSES)
                </label>
                <div id="qm-status" className="ol-status" aria-live="polite">
                  Pick your international team and find an opponent online.
                </div>
                <div className="voice-row" id="qm-voice-row" style={{ display: 'none' }}>
                  <button className="btn btn-purple voice-join-btn" id="qm-mic" data-action="toggle-voice">
                    🎤 JOIN VOICE
                  </button>
                  <button
                    className="btn btn-dark voice-mute-btn"
                    id="qm-mute"
                    data-action="toggle-mute"
                    style={{ display: 'none' }}
                  >
                    🔇 MUTE
                  </button>
                </div>
                <div className="lobby-actions">
                  <button className="btn btn-green big" id="qm-find">
                    🌐 FIND OPPONENT
                  </button>
                  <button className="btn btn-dark big" id="qm-cancel" style={{ display: 'none' }}>
                    ✖ CANCEL SEARCH
                  </button>
                </div>
                <div className="lobby-note">
                  Tap your team card above to switch nations before searching. If both players pick the same team, the
                  joining player gets an alternate nation.
                </div>
              </div>
            </div>
          </section>

          {/* 7. PRIVATE ROOM VIEW */}
          <section id="view-pvp" className="view">
            <div className="lobby">
              <div className="lobby-card">
                <div className="lobby-title">
                  PRIVATE <em>ROOM</em>
                </div>
                <div id="pvp-matchup-preview" className="pvp-dual-teams" />
                <div className="seg-pills" id="pvp-fmt-pills">
                  <button className="seg-btn" data-fmt="OV5" data-action="set-format">
                    5 OV
                  </button>
                  <button className="seg-btn" data-fmt="OV10" data-action="set-format">
                    10 OV
                  </button>
                  <button className="seg-btn active" data-fmt="OV20" data-action="set-format">
                    20 OV
                  </button>
                  <button className="seg-btn" data-fmt="TEST" data-action="set-format">
                    TEST
                  </button>
                </div>
                <label
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px',
                    fontSize: '11px',
                    fontWeight: 900,
                    color: '#94a3b8',
                    cursor: 'pointer'
                  }}
                >
                  <input type="checkbox" className="chk-involved" /> INVOLVED (BOWLER GUESSES)
                </label>
                <div id="ol-idle" className="lobby-actions">
                  <button className="btn btn-green big" id="ol-create">
                    ＋ CREATE ROOM
                  </button>
                  <div className="join-row">
                    <input id="ol-code" maxLength={6} placeholder="CODE" autoComplete="off" />
                    <button className="btn btn-blue big" id="ol-join">
                      JOIN
                    </button>
                  </div>
                  <button className="btn btn-dark btn-sm" data-action="start-pvp">
                    Local pass &amp; play instead
                  </button>
                </div>
                <div id="ol-room" className="lobby-actions" style={{ display: 'none' }}>
                  <div className="room-code-bar">
                    <span>ROOM CODE</span>
                    <b id="ol-room-code">----</b>
                    <button className="btn btn-dark btn-sm" data-action="copy-room-code">
                      📋 COPY
                    </button>
                  </div>
                  <div id="ol-status" className="ol-status">
                    Waiting for opponent…
                  </div>
                  <div className="voice-row" id="ol-voice-row">
                    <button className="btn btn-purple voice-join-btn" id="ol-mic" data-action="toggle-voice">
                      🎤 JOIN VOICE
                    </button>
                    <button
                      className="btn btn-dark voice-mute-btn"
                      id="ol-mute"
                      data-action="toggle-mute"
                      style={{ display: 'none' }}
                    >
                      🔇 MUTE
                    </button>
                  </div>
                  <button className="btn btn-amber big" id="ol-start" style={{ display: 'none' }}>
                    🏏 START MATCH
                  </button>
                  <button className="btn btn-dark btn-sm" id="ol-leave">
                    Leave room
                  </button>
                </div>
                <div className="lobby-note" id="pvp-note">
                  Host picks P1 team &amp; overs. Guest picks P2 team once connected. Both players can use live voice chat.
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>

      {/* MODAL: VISUAL INTERNATIONAL TEAM PICKER */}
      <div className="modal-mask" id="modal-picker">
        <div className="modal-win">
          <div className="modal-top">
            <span id="picker-title">SELECT INTERNATIONAL TEAM</span>
            <button className="btn btn-dark btn-sm" data-action="close-modal" data-modal="modal-picker">
              ✖ CLOSE
            </button>
          </div>
          <div className="modal-content">
            <div className="picker-grid-8" id="picker-grid" />
          </div>
        </div>
      </div>

      {/* MODAL: PRE-MATCH SQUAD TACTICS (BEFORE MATCH ONLY) */}
      <div className="modal-mask" id="modal-tactics">
        <div className="modal-win tac-modal-win">
          <div className="modal-top tac-modal-top">
            <span id="tac-hdr">🎯 PRE-MATCH SQUAD TACTICS</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
              <button className="btn btn-amber btn-sm" data-action="tac-best-xi">
                ⚡ BEST FIT XI
              </button>
              <button className="btn btn-blue btn-sm" data-action="tac-order-xi">
                ✨ ORDER XI
              </button>
              <button className="btn btn-dark btn-sm" data-action="tac-reset-xi">
                ↺ DEFAULT
              </button>
              <button className="btn btn-dark btn-sm" data-action="close-modal" data-modal="modal-tactics">
                ✖ CANCEL
              </button>
            </div>
          </div>
          <div className="modal-content tac-modal-content">
            <div id="tac-swap-bar" />
            <div className="tac-body-2col">
              <div className="panel tac-left-panel">
                <div className="tac-panel-hdr">
                  <span id="tac-xi-title">🏏 PLAYING XI (#1–#11) &amp; BENCH (#12–#15)</span>
                  <span id="tac-xi-note" className="tac-sub-note">
                    Tap two players to reorder batting or swap Bench
                  </span>
                </div>
                <div className="tac-xi-scroll" id="tac-xi-grid" />
              </div>
              <div className="tac-right-col">
                <div className="panel tac-strat-panel">
                  <div className="tac-panel-hdr">
                    <span>📊 MATCHUP PREVIEW</span>
                    <span id="tac-fmt-tag" className="tac-sub-note" />
                  </div>
                  <div id="tac-matchup-box" />
                </div>
                <div className="panel tac-strat-panel">
                  <div className="tac-panel-hdr">
                    <span>📋 XI BALANCE &amp; ORDER</span>
                  </div>
                  <div id="tac-summary-box" />
                </div>
                <div id="tac-warn" />
                <button className="btn btn-green big tac-proceed-btn" id="tac-proceed-btn" data-action="tac-proceed">
                  🪙 PROCEED TO COIN TOSS ▶
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* MODAL: COIN TOSS */}
      <div className="modal-mask" id="modal-toss">
        <div className="modal-win" style={{ maxWidth: '430px' }}>
          <div className="modal-top">
            <span>🪙 MATCH COIN TOSS</span>
            <button className="btn btn-dark btn-sm" data-action="close-modal" data-modal="modal-toss">
              ✖
            </button>
          </div>
          <div className="modal-content" style={{ alignItems: 'center', textAlign: 'center', gap: '10px', padding: '14px' }}>
            <div
              id="toss-banner"
              style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center', gap: '12px', fontWeight: 900 }}
            />
            <div id="toss-msg" style={{ fontSize: '12px', color: '#cbd5e1', fontWeight: 700 }}>
              Call Heads or Tails!
            </div>
            <div id="toss-call-row" style={{ display: 'flex', gap: '10px' }}>
              <button className="btn btn-amber" data-action="toss-call" data-call="HEADS">
                🪙 HEADS
              </button>
              <button className="btn btn-blue" data-action="toss-call" data-call="TAILS">
                🪙 TAILS
              </button>
            </div>
            <div id="toss-choice-row" style={{ display: 'none', gap: '10px' }}>
              <button className="btn btn-green" data-action="toss-choice" data-choice="BAT">
                🏏 BAT FIRST
              </button>
              <button className="btn btn-purple" data-action="toss-choice" data-choice="BOWL">
                ⚡ BOWL FIRST
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* MODAL: CRICKET BROADCAST SCORECARD (COMPACT 1-SCREEN LANDSCAPE) */}
      <div className="modal-mask" id="modal-scorecard">
        <div className="modal-win sc-modal-win">
          <div className="modal-top sc-modal-top">
            <div className="sc-top-left">
              <span id="sc-hdr">📊 SCORECARD</span>
              <div className="sc-inn-bar" id="sc-inn-bar">
                <button className="sc-inn-pill on" id="sc-btn-0" data-action="sc-inn" data-inn="0">
                  1ST INN
                </button>
                <button className="sc-inn-pill" id="sc-btn-1" data-action="sc-inn" data-inn="1">
                  2ND INN
                </button>
                <button className="sc-inn-pill" id="sc-btn-2" data-action="sc-inn" data-inn="2" style={{ display: 'none' }}>
                  3RD INN
                </button>
                <button className="sc-inn-pill" id="sc-btn-3" data-action="sc-inn" data-inn="3" style={{ display: 'none' }}>
                  4TH INN
                </button>
              </div>
            </div>
            <div id="sc-footer-actions" style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
              <button className="btn btn-dark btn-sm" data-action="close-modal" data-modal="modal-scorecard">
                ✖ CLOSE
              </button>
            </div>
          </div>
          <div className="modal-content sc-modal-content">
            <div id="sc-win-banner" className="sc-status-bar st-neutral" />
            <div id="sc-summary-strip" style={{ display: 'none' }} />
            <div className="sc-2col">
              <div className="panel sc-card-panel">
                <div className="sc-card-hdr" id="sc-bat-hdr">
                  <span>🏏 BATTING</span>
                  <span id="sc-bat-tot" />
                </div>
                <div className="sc-tbl-wrap">
                  <table className="sc-tbl">
                    <thead>
                      <tr>
                        <th>BATTER</th>
                        <th>HOW OUT</th>
                        <th className="num">R</th>
                        <th className="num">B</th>
                        <th className="num">4s</th>
                        <th className="num">6s</th>
                        <th className="num">SR</th>
                      </tr>
                    </thead>
                    <tbody id="sc-bat" />
                  </table>
                  <div className="sc-yet-row" id="sc-yet-bat" />
                </div>
                <div className="sc-card-foot" id="sc-bat-foot" />
              </div>
              <div className="sc-right-col">
                <div className="panel sc-card-panel sc-bowl-panel">
                  <div className="sc-card-hdr" id="sc-bowl-hdr">
                    <span>🎳 BOWLING</span>
                    <span id="sc-bowl-tot" />
                  </div>
                  <div className="sc-tbl-wrap">
                    <table className="sc-tbl">
                      <thead>
                        <tr>
                          <th>BOWLER</th>
                          <th className="num">O</th>
                          <th className="num">M</th>
                          <th className="num">R</th>
                          <th className="num">W</th>
                          <th className="num">0s</th>
                          <th className="num">ECON</th>
                        </tr>
                      </thead>
                      <tbody id="sc-bowl" />
                    </table>
                  </div>
                </div>
                <div className="panel sc-fow-panel" id="sc-potm" />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* MODAL: SAVE MANAGER */}
      <div className="modal-mask" id="modal-save">
        <div className="modal-win" style={{ maxWidth: '520px' }}>
          <div className="modal-top">
            <span>💾 OFFLINE SAVE MANAGER &amp; STATS</span>
            <button className="btn btn-dark btn-sm" data-action="close-modal" data-modal="modal-save">
              ✖ CLOSE
            </button>
          </div>
          <div className="modal-content" style={{ gap: '8px' }}>
            <div
              id="save-summary"
              style={{ background: '#162033', padding: '8px 10px', borderRadius: '8px', fontSize: '11.5px', lineHeight: 1.5 }}
            />
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
              <button className="btn btn-green" data-action="manual-save">
                💾 SAVE IN BROWSER
              </button>
              <button className="btn btn-purple" data-action="export-html">
                📄 SAVE AS NEW .HTML
              </button>
              <button className="btn btn-blue" data-action="export-json">
                📤 EXPORT .JSON
              </button>
              <button className="btn btn-amber" data-action="import-json">
                📥 IMPORT .JSON
              </button>
            </div>
            <div
              style={{
                background: '#0b1222',
                border: '1px solid #26334d',
                borderRadius: '8px',
                padding: '7px 9px',
                display: 'flex',
                flexDirection: 'column',
                gap: '5px'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '10px', fontWeight: 900, color: '#94a3b8' }}>
                  📋 BACKUP SAVE CODE (WORKS EVEN IF FILE DOWNLOAD IS BLOCKED)
                </span>
                <button className="btn btn-dark btn-sm" data-action="copy-save-code">
                  📋 COPY CODE
                </button>
              </div>
              <div style={{ display: 'flex', gap: '6px' }}>
                <input
                  id="save-code-input"
                  placeholder="Paste backup code here to restore..."
                  style={{
                    flex: 1,
                    minWidth: 0,
                    background: '#162033',
                    color: '#f8fafc',
                    border: '1px solid #334155',
                    borderRadius: '6px',
                    padding: '5px 8px',
                    fontSize: '11px',
                    userSelect: 'text'
                  }}
                />
                <button className="btn btn-green btn-sm" data-action="load-save-code">
                  ✔ LOAD
                </button>
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button className="btn btn-red btn-sm" data-action="reset-all">
                🗑️ RESET PROGRESS
              </button>
            </div>
            <input
              type="file"
              id="file-import"
              accept=".json,.txt"
              style={{ display: 'none' }}
              onChange={(e) => (window as unknown as { handleImportJson?: (ev: unknown) => void }).handleImportJson?.(e)}
            />
          </div>
        </div>
      </div>

      {/* MODAL: IN-APP CONFIRMATION */}
      <div className="modal-mask" id="modal-confirm">
        <div className="modal-win" style={{ maxWidth: '380px' }}>
          <div className="modal-top">
            <span id="cfm-title">CONFIRM</span>
          </div>
          <div className="modal-content" style={{ gap: '10px', padding: '12px' }}>
            <div id="cfm-msg" style={{ fontSize: '12px', color: '#cbd5e1', fontWeight: 700 }} />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '7px' }}>
              <button className="btn btn-dark" data-action="close-modal" data-modal="modal-confirm">
                CANCEL
              </button>
              <button className="btn btn-red" id="cfm-yes">
                CONFIRM
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
