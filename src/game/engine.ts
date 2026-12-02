/* eslint-disable @typescript-eslint/no-explicit-any */
import { INTL_TEAMS, Player, PlayerRole } from '../data/intlTeams';

declare global {
  interface Window {
    __BAKED_SAVE__?: any;
    Peer?: any;
    NET_SQUADS?: boolean;
  }
}

const STORAGE_KEY = 'world_clash_2026_intl_v2';
const TEAMS = INTL_TEAMS;
const TEAM_IDS = Object.keys(TEAMS);

/* ==========================================================================
   SOUND FX
   ========================================================================== */
const SoundFX = {
  ctx: null as AudioContext | null,
  enabled: true,
  play(type: 'click' | 'bat' | 'boundary' | 'wicket') {
    if (!this.enabled) return;
    try {
      if (!this.ctx) {
        const AC = window.AudioContext || (window as any).webkitAudioContext;
        if (AC) this.ctx = new AC();
      }
      if (!this.ctx) return;
      if (this.ctx.state === 'suspended') this.ctx.resume();

      const now = this.ctx.currentTime;
      const master = this.ctx.createGain();
      master.gain.value = 0.22;
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 1100;
      master.connect(lp);
      lp.connect(this.ctx.destination);

      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.connect(g);
      g.connect(master);

      if (type === 'click') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(520, now);
        osc.frequency.exponentialRampToValueAtTime(320, now + 0.045);
        g.gain.setValueAtTime(0.25, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
        osc.start(now); osc.stop(now + 0.055);
      } else if (type === 'bat') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(220, now);
        osc.frequency.exponentialRampToValueAtTime(100, now + 0.075);
        g.gain.setValueAtTime(0.4, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
        osc.start(now); osc.stop(now + 0.085);
      } else if (type === 'boundary') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(440, now);
        osc.frequency.setValueAtTime(554, now + 0.07);
        osc.frequency.setValueAtTime(659, now + 0.14);
        g.gain.setValueAtTime(0.35, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.30);
        osc.start(now); osc.stop(now + 0.31);
      } else if (type === 'wicket') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(160, now);
        osc.frequency.exponentialRampToValueAtTime(58, now + 0.22);
        g.gain.setValueAtTime(0.4, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.23);
        osc.start(now); osc.stop(now + 0.24);
      }
    } catch { /* ignore audio context restriction */ }
  }
};

/* ==========================================================================
   PERSISTENT APPLICATION STATE & OFFLINE STORE
   ========================================================================== */
const ROSTER_VERSION = 5;

interface CupPlayerState {
  form: number;
  inj: number;
  injReason: string;
  batBoost: number;
  bowlBoost: number;
  pwrBoost: number;
  lastTxt: string;
}
interface AppStateType {
  p1Team: string;
  p2Team: string;
  onlineTeam: string;
  format: string;
  squadTab: string;
  rosterVersion?: number;
  formatRosters: Record<string, { T20?: Player[]; TEST?: Player[] }>;
  customRosters: Record<string, Player[]>;
  recentMatches: any[];
  allTimeStats: Record<string, { id: string; name: string; team: string; runs: number; wkts: number }>;
  lifetime: { matches: number; wins: number; losses: number; trophies: number };
  lastSaved: string | null;
}

let AppState: AppStateType = {
  p1Team: 'PAK',
  p2Team: 'AUS',
  onlineTeam: 'PAK',
  format: 'OV20',
  squadTab: 'PAK',
  rosterVersion: ROSTER_VERSION,
  formatRosters: {},
  customRosters: {},
  recentMatches: [],
  allTimeStats: {},
  lifetime: { matches: 0, wins: 0, losses: 0, trophies: 0 },
  lastSaved: null
};

let Match: any = null;
let OnlineInvolved = false;
let AutoTimer: any = null;
let LastAutoSpeed = 500;
let BrkAutoTimer: any = null;
let PickerSlot = 'p1';
let SquadSel: number | null = null;
let SquadFormatTab: 'T20' | 'TEST' = 'T20';
let SquadRoleFilter: 'ALL' | PlayerRole = 'ALL';
let ScRecord: any = null;
let ScInn = 0;
let TossCtx: { p1: string; p2: string; fmt: string; isCup: boolean; isPvp: boolean; cupMatch: any } = {
  p1: 'PAK', p2: 'AUS', fmt: 'OV20', isCup: false, isPvp: false, cupMatch: null
};
let TacCtx: {
  p1: string;
  p2: string;
  fmt: string;
  isCup: boolean;
  isPvp: boolean;
  cupMatch: any;
  selIdx: number | null;
} | null = null;

const OfflineStore = {
  dbPromise: null as Promise<IDBDatabase | null> | null,
  openDB() {
    if (this.dbPromise) return this.dbPromise;
    this.dbPromise = new Promise(resolve => {
      try {
        if (!window.indexedDB) return resolve(null);
        const req = indexedDB.open('WorldClash2026DB', 1);
        req.onupgradeneeded = (e: any) => {
          const db = e.target.result;
          if (!db.objectStoreNames.contains('kv')) db.createObjectStore('kv');
        };
        req.onsuccess = (e: any) => resolve(e.target.result);
        req.onerror = () => resolve(null);
      } catch { resolve(null); }
    });
    return this.dbPromise;
  },
  async putIDB(key: string, val: any) {
    try {
      const db = await this.openDB();
      if (!db) return;
      const tx = db.transaction('kv', 'readwrite');
      tx.objectStore('kv').put(val, key);
    } catch { /* ignore */ }
  },
  async getIDB(key: string): Promise<any> {
    try {
      const db = await this.openDB();
      if (!db) return null;
      return await new Promise(resolve => {
        const tx = db.transaction('kv', 'readonly');
        const req = tx.objectStore('kv').get(key);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => resolve(null);
      });
    } catch { return null; }
  },
  readWindowName() {
    try {
      if (window.name && window.name.startsWith('WC26:')) {
        return JSON.parse(window.name.slice(5));
      }
    } catch { /* ignore */ }
    return null;
  },
  writeWindowName(bundle: any) {
    try {
      window.name = 'WC26:' + JSON.stringify(bundle);
    } catch { /* ignore */ }
  }
};

function syncRosterListWithBase(savedList: Player[] | undefined, baseList: Player[]): Player[] {
  const byName = new Map(baseList.map(p => [p.name, p]));
  const out: Player[] = [];
  const seen = new Set<string>();
  if (Array.isArray(savedList)) {
    savedList.forEach(p => {
      const fresh = byName.get(p.name);
      if (fresh && !seen.has(fresh.name)) {
        out.push({ ...fresh });
        seen.add(fresh.name);
      }
    });
  }
  baseList.forEach(p => {
    if (!seen.has(p.name)) {
      out.push({ ...p });
      seen.add(p.name);
    }
  });
  return out;
}

function sanitizeTeams() {
  if (!TEAMS[AppState.p1Team]) AppState.p1Team = TEAM_IDS[0] || 'PAK';
  if (!TEAMS[AppState.p2Team] || AppState.p2Team === AppState.p1Team) {
    AppState.p2Team = TEAM_IDS.find(t => t !== AppState.p1Team) || 'AUS';
  }
  if (!TEAMS[AppState.onlineTeam]) AppState.onlineTeam = AppState.p1Team;
  if (!TEAMS[AppState.squadTab]) AppState.squadTab = AppState.p1Team;
  if (!AppState.formatRosters) AppState.formatRosters = {};

  const forceResetRosters = AppState.rosterVersion !== ROSTER_VERSION;

  TEAM_IDS.forEach(tid => {
    const t = TEAMS[tid];
    const legacyT20 = AppState.customRosters && AppState.customRosters[tid];
    if (!AppState.formatRosters[tid]) AppState.formatRosters[tid] = {};
    if (forceResetRosters) {
      AppState.formatRosters[tid].T20 = JSON.parse(JSON.stringify(t.players));
      AppState.formatRosters[tid].TEST = JSON.parse(JSON.stringify(t.testPlayers));
    } else {
      const curT20 = AppState.formatRosters[tid].T20 || legacyT20 || t.players;
      const curTEST = AppState.formatRosters[tid].TEST || t.testPlayers;
      AppState.formatRosters[tid].T20 = syncRosterListWithBase(curT20, t.players);
      AppState.formatRosters[tid].TEST = syncRosterListWithBase(curTEST, t.testPlayers);
    }
  });
  AppState.rosterVersion = ROSTER_VERSION;
}

function loadState() {
  try {
    let loaded = false;
    const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem('world_clash_2026_intl_v1');
    if (raw) {
      AppState = Object.assign(AppState, JSON.parse(raw));
      loaded = true;
    }
    if (!loaded) {
      const wn = OfflineStore.readWindowName();
      if (wn && wn.app) {
        AppState = Object.assign(AppState, wn.app);
        loaded = true;
      }
    }
    if (!loaded && window.__BAKED_SAVE__ && window.__BAKED_SAVE__.app) {
      AppState = Object.assign(AppState, window.__BAKED_SAVE__.app);
      loaded = true;
    }
    sanitizeTeams();
    OfflineStore.getIDB(STORAGE_KEY).then(idbData => {
      if (idbData && (!loaded || (idbData.lifetime && idbData.lifetime.matches > (AppState.lifetime.matches || 0)))) {
        AppState = Object.assign(AppState, idbData);
        sanitizeTeams();
        renderHome();
        renderQuickLobby();
        renderPvp();
        refreshMenu();
      }
    });
  } catch {
    sanitizeTeams();
  }
}

function saveState(silent = true) {
  try {
    AppState.lastSaved = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const jsonStr = JSON.stringify(AppState);
    try { localStorage.setItem(STORAGE_KEY, jsonStr); } catch { /* ignore */ }
    OfflineStore.putIDB(STORAGE_KEY, JSON.parse(jsonStr));
    OfflineStore.writeWindowName({
      app: AppState,
      cup: Cup.data.T20,
      wtc: Cup.data.WTC
    });
    if (!silent) showToast('💾 Progress Saved!');
  } catch { /* ignore */ }
}

function showToast(msg: string) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('show');
  setTimeout(() => el.classList.remove('show'), 2200);
}

/* ==========================================================================
   SVG SHIELD & VIEW NAVIGATION
   ========================================================================== */
function shieldSVG(tid: string, size = 34) {
  const t = TEAMS[tid] || TEAMS[TEAM_IDS[0]];
  return `<svg width="${size}" height="${size}" viewBox="0 0 48 48" style="flex-shrink:0;">
    <defs>
      <linearGradient id="sh_${t.id}_${size}" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${t.c1}"/>
        <stop offset="100%" stop-color="${t.c2}"/>
      </linearGradient>
    </defs>
    <path d="M24 3 L42 10 V24 C42 35 33 42 24 45 C15 42 6 35 6 24 V10 Z" fill="url(#sh_${t.id}_${size})" stroke="#f8fafc" stroke-width="2"/>
    <text x="24" y="28" text-anchor="middle" fill="#ffffff" font-family="system-ui,sans-serif" font-weight="900" font-size="11.5">${t.short}</text>
  </svg>`;
}

const VIEW_TITLE: Record<string, string> = {
  home: 'MATCH SETUP',
  match: 'LIVE MATCH',
  cup: 'TOURNAMENTS',
  leaders: 'LEADERS',
  squads: 'SQUADS',
  quick: 'ONLINE MATCH',
  pvp: 'PRIVATE ROOM'
};

function refreshMenu() {
  const L = AppState.lifetime || {};
  const statsEl = document.getElementById('menu-stats');
  if (statsEl) statsEl.textContent = `${L.matches || 0} PLAYED • ${L.wins || 0} W • ${L.losses || 0} L • ${L.trophies || 0} TROPHIES`;
  const live = !!(Match && !Match.done);
  const resTile = document.getElementById('tile-resume');
  if (resTile) resTile.style.display = live ? '' : 'none';
  if (live) {
    const i = Match.innings[Match.innIdx];
    const sub = document.getElementById('tile-resume-sub');
    if (sub) sub.textContent = `${TEAMS[i.batId].short} ${i.runs}/${i.wkts} (${fmtOv(i.balls)})`;
  }
}

function switchView(name: string) {
  SoundFX.play('click');
  const matchView = document.getElementById('view-match');
  if (matchView && matchView.classList.contains('active') && name !== 'match' && Match && !Match.done) {
    stopAutoSim();
  }
  document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
  document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
  const v = document.getElementById('view-' + name);
  if (v) v.classList.add('active');
  const nav = document.querySelector(`.nav-btn[data-view="${name}"]`);
  if (nav) nav.classList.add('active');

  if (name !== 'quick' && name !== 'match' && QM.state !== 'idle') {
    qmIdle('Search cancelled.');
  }

  document.body.classList.toggle('on-menu', name === 'menu');
  const hdrTitle = document.getElementById('hdr-title');
  if (hdrTitle) hdrTitle.textContent = VIEW_TITLE[name] || '';

  if (name === 'menu') refreshMenu();
  else if (name === 'home') renderHome();
  else if (name === 'quick') renderQuickLobby();
  else if (name === 'leaders') renderLeaders();
  else if (name === 'squads') renderSquads();
  else if (name === 'pvp') renderPvp();
  else if (name === 'cup') Cup.render();
}

function openModal(id: string) {
  SoundFX.play('click');
  const m = document.getElementById(id);
  if (m) m.classList.add('open');
}

function closeModal(id: string) {
  const m = document.getElementById(id);
  if (m) m.classList.remove('open');
}

function openConfirm(title: string, msg: string, onYes: () => void) {
  const t = document.getElementById('cfm-title');
  const m = document.getElementById('cfm-msg');
  const y = document.getElementById('cfm-yes');
  if (t) t.textContent = title;
  if (m) m.textContent = msg;
  if (y) {
    y.onclick = () => {
      closeModal('modal-confirm');
      onYes();
    };
  }
  openModal('modal-confirm');
}

/* ==========================================================================
   FORMAT-AWARE ROSTER HELPERS (SEPARATE T20 & TEST PLAYING XI)
   ========================================================================== */
function getRoster(tid: string, fmt?: string): Player[] {
  const key: 'T20' | 'TEST' = fmt === 'TEST' ? 'TEST' : 'T20';
  if (!window.NET_SQUADS && AppState.formatRosters?.[tid]?.[key]) {
    return JSON.parse(JSON.stringify(AppState.formatRosters[tid][key]));
  }
  const base = key === 'TEST' ? TEAMS[tid].testPlayers : TEAMS[tid].players;
  return JSON.parse(JSON.stringify(base));
}

function teamRatings(tid: string, fmt?: string) {
  const activeFmt: 'T20' | 'TEST' = (fmt === 'TEST' || (!fmt && AppState.format === 'TEST')) ? 'TEST' : 'T20';
  const xi = getRoster(tid, activeFmt).slice(0, 11);
  const bat = Math.round(xi.slice(0, 7).reduce((a, p) => a + p.bat, 0) / 7);
  const bwl = Math.round(xi.slice(5, 11).reduce((a, p) => a + p.bowl, 0) / 6);
  const pwr = Math.round(xi.slice(0, 7).reduce((a, p) => a + p.pwr, 0) / 7);
  return { bat, bwl, pwr };
}

function syncFormatPills() {
  document.querySelectorAll('.seg-btn[data-fmt]').forEach(b => {
    b.classList.toggle('active', (b as HTMLElement).dataset.fmt === AppState.format);
  });
}

/* ==========================================================================
   HOME VIEW, ONLINE LOBBIES & TEAM PICKER
   ========================================================================== */
function renderHome() {
  const fmtKey = AppState.format === 'TEST' ? 'TEST' : 'T20';
  (['p1', 'p2'] as const).forEach(slot => {
    const tid = slot === 'p1' ? AppState.p1Team : AppState.p2Team;
    const t = TEAMS[tid];
    const xi = getRoster(tid, fmtKey);
    const r = teamRatings(tid, fmtKey);
    const bodyEl = document.getElementById(`home-${slot}-body`);
    const metaEl = document.getElementById(`home-${slot}-meta`);
    if (bodyEl) {
      bodyEl.innerHTML = `
        ${shieldSVG(tid, 44)}
        <div>
          <div style="font-size:15px;font-weight:900;color:#fff;">${t.name}</div>
          <div style="font-size:10.5px;color:#94a3b8;font-weight:800;">${fmtKey === 'TEST' ? 'Test XI' : 'T20 XI'}: ${xi[0].name} • ${xi[10].name}</div>
        </div>
      `;
    }
    if (metaEl) {
      metaEl.innerHTML = `
        <span class="badge b-mid">BAT ${r.bat}</span>
        <span class="badge b-bwl">BWL ${r.bwl}</span>
        <span class="badge b-ar">PWR ${r.pwr}</span>
      `;
    }
  });

  syncFormatPills();

  const cntEl = document.getElementById('lbl-match-count');
  if (cntEl) cntEl.textContent = `${AppState.recentMatches.length} Played`;
  const strip = document.getElementById('recent-strip');
  if (!strip) return;
  if (!AppState.recentMatches.length) {
    strip.innerHTML = `<div style="color:#64748b;font-size:11px;font-weight:700;display:flex;align-items:center;padding:0 6px;">No matches completed yet. Play a match to see it here.</div>`;
  } else {
    strip.innerHTML = AppState.recentMatches.slice(0, 15).map((m, idx) => `
      <div class="res-card">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <span style="font-weight:900;font-size:11px;">${m.t1Short} vs ${m.t2Short}</span>
          <span class="badge b-opn">${m.format}</span>
        </div>
        <div style="font-size:10.5px;color:#10b981;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${m.resultText}</div>
        <button class="btn btn-dark btn-sm" style="padding:3px 7px;font-size:9.5px;" data-action="view-saved-card" data-idx="${idx}">📋 CARD</button>
      </div>
    `).join('');
  }
}

function syncInvolved() {
  const locked = QM.state !== 'idle' || (!!(ON.room || privPeer) && !ON.host);
  document.querySelectorAll('.chk-involved').forEach(el => {
    const chk = el as HTMLInputElement;
    chk.checked = OnlineInvolved;
    chk.disabled = locked;
  });
}

function renderQuickLobby() {
  const tid = AppState.onlineTeam || AppState.p1Team;
  const t = TEAMS[tid];
  const r = teamRatings(tid);
  const locked = QM.state !== 'idle';
  const card = document.getElementById('qm-team-card');
  if (card) {
    card.classList.toggle('locked', locked);
    card.dataset.action = locked ? '' : 'open-picker';
    card.innerHTML = `
      <div style="display:flex;align-items:center;gap:10px;min-width:0;">
        ${shieldSVG(tid, 38)}
        <div style="min-width:0;">
          <div style="font-size:9.5px;font-weight:900;color:#38bdf8;letter-spacing:0.6px;">YOUR ONLINE TEAM</div>
          <div style="font-family:var(--disp);font-size:18px;color:#fff;letter-spacing:0.6px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${t.name}</div>
          <div style="display:flex;gap:4px;margin-top:2px;">
            <span class="badge b-mid">BAT ${r.bat}</span>
            <span class="badge b-bwl">BWL ${r.bwl}</span>
            <span class="badge b-ar">PWR ${r.pwr}</span>
          </div>
        </div>
      </div>
      <span class="badge b-opn" style="padding:4px 8px;font-size:10px;">${locked ? '🔒 LOCKED' : '🔄 CHANGE TEAM'}</span>
    `;
  }
  syncFormatPills();
  syncInvolved();
  updateVoiceUI();
}

function renderPvp() {
  const t1 = TEAMS[AppState.p1Team], t2 = TEAMS[AppState.p2Team];
  const r1 = teamRatings(t1.id), r2 = teamRatings(t2.id);
  const inRoom = !!(ON.room || privPeer);
  const isGuest = inRoom && !ON.host;
  const isHost = inRoom && ON.host;

  const p1CanPick = !isGuest;
  const p2CanPick = !isHost;

  const p1Badge = isHost ? 'YOU (HOST)' : (isGuest ? 'HOST (P1)' : 'P1 (HOST)');
  const p2Badge = isGuest ? 'YOU (GUEST)' : (isHost ? (ON.room ? 'GUEST (P2)' : 'WAITING P2') : 'P2 (GUEST)');

  const el = document.getElementById('pvp-matchup-preview');
  if (el) {
    el.innerHTML = `
      <div class="pvp-mini-card ${p1CanPick ? 'mine-card' : 'locked'}" ${p1CanPick ? 'data-action="open-picker" data-slot="p1"' : ''}>
        <div style="display:flex;width:100%;justify-content:space-between;align-items:center;">
          <span class="badge b-mid">${p1Badge}</span>
          ${p1CanPick ? '<span style="font-size:9px;color:#38bdf8;font-weight:900;">🔄 PICK</span>' : '<span style="font-size:9px;color:#64748b;">🔒</span>'}
        </div>
        ${shieldSVG(t1.id, 34)}
        <b style="font-family:var(--disp);font-size:14px;color:#fff;letter-spacing:0.5px;">${t1.name}</b>
        <div style="display:flex;gap:3px;">
          <span class="badge b-mid">BAT ${r1.bat}</span>
          <span class="badge b-bwl">BWL ${r1.bwl}</span>
        </div>
      </div>

      <div style="font-family:var(--disp);font-size:20px;color:#64748b;">VS</div>

      <div class="pvp-mini-card ${p2CanPick ? 'mine-card' : 'locked'}" ${p2CanPick ? 'data-action="open-picker" data-slot="p2"' : ''}>
        <div style="display:flex;width:100%;justify-content:space-between;align-items:center;">
          <span class="badge b-stk">${p2Badge}</span>
          ${p2CanPick ? '<span style="font-size:9px;color:#38bdf8;font-weight:900;">🔄 PICK</span>' : '<span style="font-size:9px;color:#64748b;">🔒</span>'}
        </div>
        ${shieldSVG(t2.id, 34)}
        <b style="font-family:var(--disp);font-size:14px;color:#fff;letter-spacing:0.5px;">${t2.name}</b>
        <div style="display:flex;gap:3px;">
          <span class="badge b-mid">BAT ${r2.bat}</span>
          <span class="badge b-bwl">BWL ${r2.bwl}</span>
        </div>
      </div>
    `;
  }

  const fmtPills = document.getElementById('pvp-fmt-pills');
  if (fmtPills) {
    fmtPills.style.opacity = isGuest ? '0.6' : '1';
    fmtPills.style.pointerEvents = isGuest ? 'none' : 'auto';
  }
  syncFormatPills();
  syncInvolved();
  updateVoiceUI();
}

function openTeamPicker(slot: string) {
  if (slot === 'online' && QM.state !== 'idle') {
    return showToast('Cancel search first to change your nation');
  }
  PickerSlot = slot;
  const titles: Record<string, string> = {
    p1: 'SELECT P1 NATION',
    p2: 'SELECT P2 NATION',
    online: 'SELECT YOUR ONLINE TEAM'
  };
  const titleEl = document.getElementById('picker-title');
  if (titleEl) titleEl.textContent = titles[slot] || 'SELECT INTERNATIONAL TEAM';
  const curSelected = slot === 'online' ? AppState.onlineTeam : (slot === 'p1' ? AppState.p1Team : AppState.p2Team);

  const grid = document.getElementById('picker-grid');
  if (grid) {
    grid.innerHTML = TEAM_IDS.map(tid => {
      const t = TEAMS[tid];
      const r = teamRatings(tid);
      const isSel = tid === curSelected;
      return `
        <div class="picker-card" style="${isSel ? 'border-color:#22e5a0;background:#132b2a;' : ''}" data-action="pick-team" data-tid="${tid}">
          ${shieldSVG(tid, 36)}
          <div style="font-weight:900;font-size:11px;">${t.name}</div>
          <div style="display:flex;gap:4px;">
            <span class="badge b-mid">BAT ${r.bat}</span>
            <span class="badge b-bwl">BWL ${r.bwl}</span>
          </div>
        </div>
      `;
    }).join('');
  }
  openModal('modal-picker');
}

function pickTeam(tid: string) {
  SoundFX.play('click');
  if (PickerSlot === 'online') {
    AppState.onlineTeam = tid;
    AppState.p1Team = tid;
    saveState(true);
    closeModal('modal-picker');
    renderQuickLobby();
    renderHome();
    renderPvp();
    showToast(`Online Team: ${TEAMS[tid].name}`);
    return;
  }

  if (PickerSlot === 'p1') {
    if (AppState.p2Team === tid) AppState.p2Team = AppState.p1Team;
    AppState.p1Team = tid;
  } else {
    if (AppState.p1Team === tid) {
      if (ON.room && !ON.host) {
        closeModal('modal-picker');
        return showToast(`Host already picked ${TEAMS[tid].short}! Choose another team.`);
      }
      AppState.p1Team = AppState.p2Team;
    }
    AppState.p2Team = tid;
  }
  saveState(true);
  closeModal('modal-picker');
  renderHome();
  renderPvp();

  if (ON.room) {
    if (ON.host) {
      ON.room.emit('sync', { p1: AppState.p1Team, p2: AppState.p2Team, fmt: AppState.format, involved: OnlineInvolved }).catch(() => {});
    } else if (PickerSlot === 'p2') {
      ON.room.emit('team', { team: AppState.p2Team }).catch(() => {});
      showToast(`Selected ${TEAMS[tid].name} for P2`);
    }
  }
}

/* ==========================================================================
   TOSS, PRE-MATCH SQUAD TACTICS & MATCH LAUNCH (BEFORE MATCH ONLY)
   ========================================================================== */
function openPreMatchTactics(cfg: { p1: string; p2: string; fmt: string; isCup: boolean; isPvp: boolean; cupMatch?: any }) {
  const cMode: CupMode = cfg.cupMatch?.cupMode || (cfg.fmt === 'TEST' ? 'WTC' : 'T20');
  const S = cfg.isCup ? Cup.s(cMode) : null;
  if (S) Cup.ensureState(S);
  TacCtx = {
    p1: cfg.p1,
    p2: cfg.p2,
    fmt: cfg.fmt,
    isCup: cfg.isCup,
    isPvp: cfg.isPvp,
    cupMatch: cfg.cupMatch || null,
    selIdx: null
  };
  renderPreMatchTactics();
  openModal('modal-tactics');
}

function fmtStatDelta(label: string, val: number, delta: number) {
  const tag = delta > 0
    ? `<span class="boost-up">+${delta}</span>`
    : (delta < 0 ? `<span class="boost-dn">${delta}</span>` : '');
  return `<span class="stat-seg">${label} <b>${val}</b>${tag}</span>`;
}

function formTagHtml(form: number) {
  if (form >= 2) return `<span class="fm-tag hot">🔥 HOT +${form * 3}</span>`;
  if (form === 1) return `<span class="fm-tag good">↗ GOOD +3</span>`;
  if (form === -1) return `<span class="fm-tag dip">↘ DIP -3</span>`;
  if (form <= -2) return `<span class="fm-tag cold">❄ COLD ${form * 3}</span>`;
  return `<span class="fm-tag flat">• STEADY</span>`;
}

function renderPreMatchTactics() {
  if (!TacCtx) return;
  const ctx = TacCtx;
  const fmtKey: 'T20' | 'TEST' = ctx.fmt === 'TEST' ? 'TEST' : 'T20';
  const cMode: CupMode = ctx.cupMatch?.cupMode || (fmtKey === 'TEST' ? 'WTC' : 'T20');
  const S = ctx.isCup ? Cup.s(cMode) : null;
  if (S) Cup.ensureState(S);
  const roster = getRoster(ctx.p1, fmtKey);

  const hdr = document.getElementById('tac-hdr');
  if (hdr) hdr.textContent = `🎯 PRE-MATCH SQUAD TACTICS • ${TEAMS[ctx.p1].short} vs ${TEAMS[ctx.p2].short} • ${fmtKey}`;
  const fmtTag = document.getElementById('tac-fmt-tag');
  if (fmtTag) fmtTag.textContent = ctx.isCup ? 'TOURNAMENT (-25% BASE + FORM/BOOST)' : `${fmtKey} FULL STRENGTH`;

  const swapBar = document.getElementById('tac-swap-bar')!;
  if (ctx.selIdx !== null && roster[ctx.selIdx]) {
    const sp = roster[ctx.selIdx];
    swapBar.innerHTML = `
      <div class="swap-banner">
        <span>🔄 Selected <b>#${ctx.selIdx + 1} ${sp.name}</b> (${sp.role}) — Tap another slot to reorder or swap</span>
        <button class="btn btn-dark btn-sm" data-action="tac-cancel-swap">CANCEL</button>
      </div>
    `;
  } else {
    swapBar.innerHTML = '';
  }

  let injInXI = 0;
  let hotCount = 0;
  let coldCount = 0;
  const tileHtml = (p: Player, i: number) => {
    const isSel = ctx.selIdx === i;
    const rc = p.role === 'OPN' ? 'b-opn' : p.role === 'MID' ? 'b-mid' : p.role === 'AR' ? 'b-ar' : p.role === 'BWL' ? 'b-bwl' : 'b-stk';
    if (ctx.isCup && S) {
      const eff = Cup.getPlayerEffective(p, cMode, S);
      const isInj = eff.pst.inj > 0;
      if (i < 11) {
        if (isInj) injInXI++;
        if (eff.pst.form >= 1) hotCount++;
        if (eff.pst.form <= -1) coldCount++;
      }
      const slotLbl = i === 10 ? '#11🎳1' : (i === 9 ? '#10🎳2' : `#${i + 1}`);
      const dBat = eff.bat - eff.bat75;
      const dBowl = eff.bowl - eff.bowl75;
      const dPwr = eff.pwr - eff.pwr75;
      const net = dBat + dBowl + dPwr;
      const netCls = isInj ? 'inj' : (net > 0 ? 'up' : (net < 0 ? 'dn' : ''));
      return `
        <div class="tac-tile ${isSel ? 'sel' : ''} ${netCls}" data-action="tac-swap" data-pidx="${i}">
          <div style="min-width:0;flex:1;">
            <div style="display:flex;align-items:center;gap:4px;white-space:nowrap;overflow:hidden;">
              <span style="color:#fbbf24;font-weight:900;font-size:10px;">${slotLbl}</span>
              <b style="font-size:11px;color:#fff;overflow:hidden;text-overflow:ellipsis;">${p.name}</b>
              ${isInj ? `<span class="inj-tag">🏥 ${eff.pst.inj}M</span>` : formTagHtml(eff.pst.form)}
            </div>
            <div style="font-size:9px;color:#94a3b8;font-weight:800;font-variant-numeric:tabular-nums;display:flex;flex-wrap:wrap;gap:4px;">
              ${fmtStatDelta('BAT', eff.bat, dBat)}
              ${fmtStatDelta('BWL', eff.bowl, dBowl)}
              ${fmtStatDelta('PWR', eff.pwr, dPwr)}
            </div>
          </div>
          <span class="badge ${rc}">${p.role}</span>
        </div>
      `;
    }
    const slotLbl = i === 10 ? '#11🎳1' : (i === 9 ? '#10🎳2' : `#${i + 1}`);
    return `
      <div class="tac-tile ${isSel ? 'sel' : ''}" data-action="tac-swap" data-pidx="${i}">
        <div style="min-width:0;flex:1;">
          <div style="display:flex;align-items:center;gap:4px;white-space:nowrap;overflow:hidden;">
            <span style="color:#fbbf24;font-weight:900;font-size:10px;">${slotLbl}</span>
            <b style="font-size:11px;color:#fff;overflow:hidden;text-overflow:ellipsis;">${p.name}</b>
          </div>
          <div style="font-size:9px;color:#94a3b8;font-weight:800;font-variant-numeric:tabular-nums;">
            BAT ${p.bat} · BWL ${p.bowl} · PWR ${p.pwr}
          </div>
        </div>
        <span class="badge ${rc}">${p.role}</span>
      </div>
    `;
  };

  const gridEl = document.getElementById('tac-xi-grid')!;
  gridEl.innerHTML = `
    <div class="tac-sec-lbl">PLAYING XI (#1–#5 BATTERS · #6–#11 AR &amp; BOWLERS · #10/#11 OPEN BOWLING)</div>
    <div class="tac-grid-2">${roster.slice(0, 11).map((p, i) => tileHtml(p, i)).join('')}</div>
    <div class="tac-sec-lbl">BENCH &amp; RESERVES (#12–#${Math.min(18, roster.length)})</div>
    <div class="tac-grid-2">${roster.slice(11, 18).map((p, i) => tileHtml(p, 11 + i)).join('')}</div>
  `;

  // Compute Matchup Preview
  const myXI = roster.slice(0, 11).map(p => (ctx.isCup && S) ? Cup.getPlayerEffective(p, cMode, S) : { ...p });
  const oppXI = (ctx.isCup && S)
    ? Cup.getMatchXI(ctx.p2, cMode, true, S)
    : getRoster(ctx.p2, fmtKey).slice(0, 11).map(p => ({ ...p }));
  const avg = (arr: any[]) => ({
    bat: Math.round(arr.slice(0, 7).reduce((a, x) => a + x.bat, 0) / 7),
    bwl: Math.round(arr.slice(5, 11).reduce((a, x) => a + x.bowl, 0) / 6),
    pwr: Math.round(arr.slice(0, 7).reduce((a, x) => a + x.pwr, 0) / 7)
  });
  const mR = avg(myXI), oR = avg(oppXI);

  document.getElementById('tac-matchup-box')!.innerHTML = `
    <div class="tac-matchup">
      <div class="tac-m-side">
        <b>${TEAMS[ctx.p1].name}</b>
        <small>BAT ${mR.bat} · BWL ${mR.bwl} · PWR ${mR.pwr}</small>
      </div>
      <span style="font-family:var(--disp);font-size:18px;color:#fbbf24;">VS</span>
      <div class="tac-m-side">
        <b>${TEAMS[ctx.p2].name}</b>
        <small>BAT ${oR.bat} · BWL ${oR.bwl} · PWR ${oR.pwr}</small>
      </div>
    </div>
  `;

  const openers = roster.slice(0, 2).map(p => p.name).join(' & ');
  const bowlPair = [roster[10]?.name, roster[9]?.name].filter(Boolean).join(' & ');
  const sumEl = document.getElementById('tac-summary-box');
  if (sumEl) {
    sumEl.innerHTML = `
      <div class="tac-summary-list">
        <div class="tac-sum-row"><span>🏏 Openers (#1–#2)</span><b>${openers}</b></div>
        <div class="tac-sum-row"><span>🎳 Opening Bowlers (#11, #10)</span><b>${bowlPair}</b></div>
        ${ctx.isCup ? `<div class="tac-sum-row"><span>📈 XI Form Status</span><b>🔥 ${hotCount} Hot · ❄ ${coldCount} Cold</b></div>` : `<div class="tac-sum-row"><span>🔄 Lineup Tip</span><b>Swap any XI / Bench slot</b></div>`}
      </div>
    `;
  }

  const warnEl = document.getElementById('tac-warn')!;
  const proceedBtn = document.getElementById('tac-proceed-btn') as HTMLButtonElement;
  if (injInXI > 0) {
    warnEl.innerHTML = `
      <div class="tac-warn-box">
        <span>⚠️ ${injInXI} injured player${injInXI > 1 ? 's' : ''} in XI — swap with Bench before toss.</span>
        <button class="btn btn-amber btn-sm" data-action="tac-fix-inj">🏥 AUTO-SUB</button>
      </div>
    `;
    proceedBtn.disabled = true;
    proceedBtn.textContent = '🏥 REPLACE INJURED PLAYERS FIRST';
  } else {
    warnEl.innerHTML = '';
    proceedBtn.disabled = false;
    proceedBtn.textContent = '🪙 PROCEED TO COIN TOSS ▶';
  }
}

function autoSubInjuredInRoster(tid: string, mode: CupMode, S: any): string[] {
  const fmtKey: 'T20' | 'TEST' = mode === 'WTC' ? 'TEST' : 'T20';
  const roster = AppState.formatRosters[tid][fmtKey] || getRoster(tid, fmtKey);
  const subs: string[] = [];
  const roleCompat = (r: PlayerRole) => (r === 'OPN' || r === 'MID') ? ['OPN', 'MID', 'AR'] : (r === 'AR' ? ['AR', 'MID', 'BWL'] : ['BWL', 'STK', 'AR']);
  for (let i = 0; i < 11; i++) {
    const p = roster[i];
    if (Cup.getPState(S, p.id).inj <= 0) continue;
    const compat = roleCompat(p.role);
    let bestIdx = -1, bestScore = -999;
    for (let j = 11; j < roster.length; j++) {
      const cand = roster[j];
      const cp = Cup.getPState(S, cand.id);
      if (cp.inj > 0) continue;
      const eff = Cup.getPlayerEffective(cand, mode, S);
      const fitBonus = compat.includes(cand.role) ? 40 : 0;
      const score = fitBonus + (i < 5 ? eff.bat : eff.bowl);
      if (score > bestScore) { bestScore = score; bestIdx = j; }
    }
    if (bestIdx >= 0) {
      const subP = roster[bestIdx];
      roster[bestIdx] = roster[i];
      roster[i] = subP;
      subs.push(`${p.name} → ${subP.name}`);
    }
  }
  AppState.formatRosters[tid][fmtKey] = roster;
  return subs;
}

function openToss(p1: string, p2: string, fmt: string, isCup: boolean, isPvp: boolean, cupMatch: any = null) {
  TossCtx = { p1, p2, fmt, isCup, isPvp, cupMatch };
  const label = isCup
    ? (fmt === 'TEST' ? 'WORLD TEST CHAMPIONSHIP • 5 DAYS' : 'T20 WORLD CUP • 20 OVERS')
    : (fmt === 'TEST' ? 'TEST • 5 DAYS • 90 OVERS/DAY' : (fmt === 'OV5' ? '5 OVERS' : (fmt === 'OV10' ? '10 OVERS' : '20 OVERS')));
  const banner = document.getElementById('toss-banner');
  if (banner) {
    banner.innerHTML = `
      ${shieldSVG(p1, 38)} <span>${TEAMS[p1].short}</span>
      <span style="color:#64748b;">VS</span>
      <span>${TEAMS[p2].short}</span> ${shieldSVG(p2, 38)}
      <div style="width:100%;text-align:center;font-size:10px;font-weight:900;color:#fbbf24;margin-top:4px;">${label}</div>
    `;
  }
  const msg = document.getElementById('toss-msg');
  if (msg) msg.textContent = `${TEAMS[p1].name} Captain: Call Heads or Tails!`;
  const callRow = document.getElementById('toss-call-row');
  const choiceRow = document.getElementById('toss-choice-row');
  if (callRow) callRow.style.display = 'flex';
  if (choiceRow) choiceRow.style.display = 'none';
  openModal('modal-toss');
}

function handleTossCall(call: string) {
  SoundFX.play('click');
  const coin = Math.random() < 0.5 ? 'HEADS' : 'TAILS';
  const callRow = document.getElementById('toss-call-row');
  const choiceRow = document.getElementById('toss-choice-row');
  const msg = document.getElementById('toss-msg');
  if (callRow) callRow.style.display = 'none';
  if (call === coin) {
    if (msg) msg.textContent = `It's ${coin}! You won the toss. Choose Bat or Bowl:`;
    if (choiceRow) choiceRow.style.display = 'flex';
  } else {
    const aiBat = Math.random() < 0.55;
    const batFirst = aiBat ? TossCtx.p2 : TossCtx.p1;
    if (msg) msg.textContent = `It's ${coin}! ${TEAMS[TossCtx.p2].short} won and elected to ${aiBat ? 'BAT' : 'BOWL'}.`;
    setTimeout(() => {
      closeModal('modal-toss');
      startMatch(TossCtx.p1, TossCtx.p2, TossCtx.fmt, false, TossCtx.isCup, TossCtx.isPvp, batFirst, TossCtx.cupMatch);
    }, 750);
  }
}

function handleTossChoice(choice: string) {
  closeModal('modal-toss');
  const batFirst = choice === 'BAT' ? TossCtx.p1 : TossCtx.p2;
  startMatch(TossCtx.p1, TossCtx.p2, TossCtx.fmt, false, TossCtx.isCup, TossCtx.isPvp, batFirst, TossCtx.cupMatch);
}

/* ==========================================================================
   CALIBRATED NEUTRAL ENGINE & 3-COLUMN TEXT BROADCAST MATCH UI
   ========================================================================== */
interface ShotDef {
  key: string;
  icon: string;
  name: string;
  eye: number;
}
interface ShotModelDef {
  floor: number;
  bowlMax: number;
  batW: number;
  pwrW: number;
  riskScale: number;
  dist: Record<number, number>;
}

const LIMITED_SHOTS: Record<string, ShotDef> = {
  STOP:  { key: '1', icon: '🛡️', name: 'STOP',  eye: +8 },
  PUSH:  { key: '2', icon: '🏏', name: 'PUSH',  eye: +5 },
  SMASH: { key: '3', icon: '⚡', name: 'SMASH', eye: +2 },
  LOFT:  { key: '4', icon: '🚀', name: 'LOFT',  eye: -3 }
};

const LIMITED_SHOT_MODEL: Record<string, ShotModelDef> = {
  STOP:  { floor: 0.005, bowlMax: 0.003,  batW: 0.85, pwrW: 0.15, riskScale: 0.65, dist: { 0: 82, 1: 18 } },
  PUSH:  { floor: 0.018, bowlMax: 0.016,  batW: 0.72, pwrW: 0.28, riskScale: 0.90, dist: { 0: 24, 1: 42, 2: 24, 3: 3, 4: 7 } },
  SMASH: { floor: 0.068, bowlMax: 0.036,  batW: 0.42, pwrW: 0.58, riskScale: 1.20, dist: { 0: 12, 1: 24, 2: 22, 4: 38, 6: 4 } },
  LOFT:  { floor: 0.125, bowlMax: 0.062,  batW: 0.30, pwrW: 0.70, riskScale: 1.50, dist: { 0: 8, 1: 14, 2: 14, 4: 24, 6: 40 } }
};

const TEST_SHOTS: Record<string, ShotDef> = {
  STOP:    { key: '1', icon: '🛡️', name: 'STOP',    eye: +8 },
  PUSH:    { key: '2', icon: '🏏', name: 'PUSH',    eye: +5 },
  DRIVE:   { key: '3', icon: '⚡', name: 'DRIVE',   eye: +2 },
  ADVANCE: { key: '4', icon: '🚀', name: 'ADVANCE', eye: -3 }
};

const TEST_SHOT_MODEL: Record<string, ShotModelDef> = {
  STOP:    { floor: 0.004, bowlMax: 0.0025, batW: 0.88, pwrW: 0.12, riskScale: 0.60, dist: { 0: 84.5, 1: 15.5 } },
  PUSH:    { floor: 0.014, bowlMax: 0.013,  batW: 0.75, pwrW: 0.25, riskScale: 0.85, dist: { 0: 44.5, 1: 42.5, 2: 10, 3: 2, 4: 1 } },
  DRIVE:   { floor: 0.065, bowlMax: 0.022,  batW: 0.65, pwrW: 0.35, riskScale: 1.15, dist: { 0: 16.5, 1: 27, 2: 28, 3: 6, 4: 22.5 } },
  ADVANCE: { floor: 0.140, bowlMax: 0.034,  batW: 0.35, pwrW: 0.65, riskScale: 1.50, dist: { 0: 6.5, 1: 14.5, 2: 19, 3: 6, 4: 30, 6: 24 } }
};

let SHOTS = LIMITED_SHOTS;
let SHOT_MODEL = LIMITED_SHOT_MODEL;

function mulberry32(a: number) {
  return function() {
    let t = a += 0x6D2B79F5;
    t = Math.imul(t ^ t >>> 15, t | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
function RNG() {
  return (Match && Match.online && Match.rng) ? Match.rng() : Math.random();
}

function fmtOv(balls: number) {
  return `${Math.floor(balls / 6)}.${balls % 6}`;
}

function testLead(teamId: string) {
  return Match.innings.slice(0, Match.innIdx + 1).reduce((t: number, x: any) => t + (x.batId === teamId ? x.runs : -x.runs), 0);
}
function leadText(n: number) { return n > 0 ? `LEAD BY ${n}` : (n < 0 ? `TRAIL BY ${-n}` : 'SCORES LEVEL'); }
function chaseTarget() {
  const i = Match.innings;
  if (!Match.isTest) return i[0].runs + 1;
  const chaser = i[3] ? i[3].batId : i[2].bowlId;
  let opp = 0, own = 0;
  i.slice(0, 3).forEach((x: any) => { if (x.batId === chaser) own += x.runs; else opp += x.runs; });
  return opp - own + 1;
}

const TEST_DAYS = 5, DAY_BALLS = 540, TEST_TOTAL = TEST_DAYS * DAY_BALLS, FOLLOW_ON_LEAD = 200;
function testTotalBalls() { return Match.innings.reduce((t: number, x: any) => t + x.balls, 0); }
function testBallsLeft() { return Math.max(0, TEST_TOTAL - testTotalBalls()); }
function testDay() { return Math.min(TEST_DAYS, Math.floor(testTotalBalls() / DAY_BALLS) + 1); }
function testDayBalls() { return testTotalBalls() % DAY_BALLS; }
function humanControls(teamId: string) { return !Match.aiOnly && (Match.isPvp || teamId === Match.p1); }
function canDeclareNow() {
  if (!Match || Match.done || !Match.isTest || Match.online || Match.waitDecision) return false;
  const inn = Match.innings[Match.innIdx];
  if (Match.innIdx >= 3 || inn.closed || inn.wkts >= 10) return false;
  return humanControls(inn.batId) && (Match.isPvp || !isAiBatting());
}
const ORD = ['1ST', '2ND', '3RD', '4TH'];

function calcBatterPerformance(batter: any, isTest = false) {
  const runs = batter.runs ?? batter.r ?? 0;
  const balls = batter.balls ?? batter.b ?? 0;
  const fours = batter.fours ?? batter.f ?? 0;
  const sixes = batter.sixes ?? batter.s ?? 0;
  const eye = Math.max(0, Math.min(100, batter.eyeIn ?? batter.eye ?? 10));

  const eyeMod = ((eye - 25) / 75) * 6;
  let runMod = Math.min(7, runs * 0.11) + Math.min(4, (fours + sixes * 1.5) * 0.7);
  if (balls >= 6) {
    const sr = (runs / balls) * 100;
    const parSR = isTest ? 52 : 120;
    const srDiff = Math.max(-1, Math.min(1, (sr - parSR) / (isTest ? 35 : 55)));
    runMod += srDiff * 4;
  }
  const boggedPenalty = (balls >= 8 && runs <= 3) ? -4 : 0;
  return Math.max(-10, Math.min(14, eyeMod + runMod + boggedPenalty));
}

function calcShotProbs(type: string, batter: any, bowler: any) {
  const M = SHOT_MODEL[type];
  const isTest = SHOT_MODEL === TEST_SHOT_MODEL;
  const bowlPwr = Math.max(0, Math.min(100, bowler.bowl ?? 70)) / 100;

  const baseBat = Math.max(10, Math.min(100, batter.bat ?? 50));
  const basePwr = Math.max(10, Math.min(100, batter.pwr ?? 50));
  const perf = calcBatterPerformance(batter, isTest);

  // Real shot power for THIS specific shot driven by player skill, power & live performance
  const rawShotPower = baseBat * M.batW + basePwr * M.pwrW;
  const effShotPower = Math.max(8, Math.min(100, rawShotPower + perf));
  const shotPwrN = effShotPower / 100;

  const pOut = Math.min(
    0.95,
    Math.max(0.002, M.floor * (1 + M.riskScale * (1 - shotPwrN)) + M.bowlMax * bowlPwr * (1 + 0.35 * (1 - shotPwrN)))
  );

  const nrm = (v: number, base: number, range: number) => Math.max(-1, Math.min(1, (v - base) / range));
  const pwrForm = nrm(effShotPower, 68, 30);
  const cond: Record<number, number> = {};
  let tot = 0;
  [0, 1, 2, 3, 4, 6].forEach(k => {
    const baseW = M.dist[k] || 0;
    if (baseW <= 0) { cond[k] = 0; return; }
    const shift = k === 0 ? Math.exp(-0.45 * pwrForm) : Math.exp(0.18 * pwrForm * Math.pow(k, 0.94));
    const boundaryCap = (k >= 4 && effShotPower < 55) ? Math.max(0.26, effShotPower / 55) : 1;
    cond[k] = baseW * shift * boundaryCap;
    tot += cond[k];
  });
  [0, 1, 2, 3, 4, 6].forEach(k => { cond[k] = tot > 0 ? cond[k] / tot : 0; });

  const live = 1 - pOut;
  const pDot = cond[0] * live, pRun = (cond[1] + cond[2] + cond[3]) * live;
  const pFour = cond[4] * live, pSix = cond[6] * live;
  const rpb = (live * [1, 2, 3, 4, 6].reduce((t, k) => t + k * cond[k], 0)).toFixed(2);
  return { pOut, pDot, pRun, pFour, pSix, rpb, cond, floor: M.floor, shotPwr: Math.round(effShotPower) };
}

function makeInnings(
  batId: string,
  bowlId: string,
  fmt: string,
  isCup = false,
  cupMode?: CupMode
) {
  const rosterFmt = fmt === 'TEST' ? 'TEST' : 'T20';
  const cMode: CupMode = cupMode || Match?.cupMatch?.cupMode || (rosterFmt === 'TEST' ? 'WTC' : 'T20');
  const S = isCup ? Cup.s(cMode) : null;

  const rawBatXI = (isCup && S)
    ? Cup.getMatchXI(batId, cMode, true, S)
    : getRoster(batId, rosterFmt).slice(0, 11).map(p => ({ ...p }));
  const rawBowlXI = (isCup && S)
    ? Cup.getMatchXI(bowlId, cMode, true, S)
    : getRoster(bowlId, rosterFmt).slice(0, 11).map(p => ({ ...p }));

  const batting = rawBatXI.map((p: any) => ({ ...p, runs: 0, balls: 0, fours: 0, sixes: 0, out: false, status: 'yet to bat', eyeIn: 10 }));
  batting[0].status = 'not out';
  batting[1].status = 'not out';
  const bowlers = rawBowlXI.slice(5, 11).reverse().map((p: any) => ({ ...p, balls: 0, maidens: 0, runs: 0, wkts: 0, overRuns: 0, dots: [] as string[], dotBalls: 0 }));
  return {
    batId, bowlId, runs: 0, wkts: 0, balls: 0,
    striker: 0, nonStriker: 1, nextBat: 2,
    bowlers, curBowler: 0, batting,
    curOver: [] as string[], curShots: [] as string[], prevOver: '--', pshipR: 0, pshipB: 0, lastWkt: 'None', fow: [] as string[],
    closed: false, declared: false, followOn: false
  };
}

let _lastHero: string | null = null;
let _pHero: string | null = null;

function startMatch(
  p1: string,
  p2: string,
  fmt: string,
  aiOnly: boolean,
  isCup: boolean,
  isPvp: boolean,
  batFirst: string,
  cupMatch: any = null
) {
  stopAutoSim();
  window.NET_SQUADS = !!(ON.pending);
  const isTest = fmt === 'TEST';
  const rosterFmt = isTest ? 'TEST' : 'T20';
  const cMode: CupMode = cupMatch?.cupMode || (isTest ? 'WTC' : 'T20');
  SHOTS = isTest ? TEST_SHOTS : LIMITED_SHOTS;
  SHOT_MODEL = isTest ? TEST_SHOT_MODEL : LIMITED_SHOT_MODEL;
  const maxOvers = isTest ? 90 : (fmt === 'OV5' ? 5 : (fmt === 'OV10' ? 10 : 20));
  const bowlFirst = batFirst === p1 ? p2 : p1;
  Match = {
    p1, p2, fmt: isTest ? 'TEST' : `${maxOvers} OV`, isTest, maxOvers, aiOnly, isCup, isPvp, cupMatch,
    innIdx: 0,
    innings: isTest ? [makeInnings(batFirst, bowlFirst, rosterFmt, isCup, cMode)] : Array.from({ length: 2 }, (_, i) => i % 2 === 0
      ? makeInnings(batFirst, bowlFirst, rosterFmt, isCup, cMode)
      : makeInnings(bowlFirst, batFirst, rosterFmt, isCup, cMode)),
    brk: null, waitDecision: false,
    hero: { title: isTest ? 'DAY 1 • READY FOR 1ST BALL' : 'READY FOR 1ST BALL', sub: `${TEAMS[batFirst].short} batting first vs ${TEAMS[bowlFirst].short}`, cls: '' },
    done: false,
    guessOn: false,
    commLog: [] as { o: string; k: string; txt: string; sc: string }[]
  };
  window.NET_SQUADS = false;
  if (ON.pending) {
    Match.online = true;
    Match.guessOn = !!ON.pending.involved;
    Match.rng = mulberry32(ON.pending.seed);
    ON.seq = 0;
    ON.pending = null;
  }
  const navMatch = document.getElementById('nav-match');
  if (navMatch) navMatch.style.display = 'inline-block';
  switchView('match');
  renderMatch();
  if (Match.aiOnly) setAutoSpeed(500);
}

function isAiBatting() {
  if (!Match) return false;
  if (Match.aiOnly) return true;
  if (Match.isPvp) return false;
  return Match.innings[Match.innIdx].batId !== Match.p1;
}

function chooseTestAiShot(inn: any) {
  const idx = Match.innIdx, leftOv = testBallsLeft() / 6, r = Math.random();
  const st = inn.batting[inn.striker];
  const isTail = (st?.bat ?? 50) < 50;
  const settleBonus = Math.min(0.14, Math.max(0, ((st?.eyeIn ?? 10) - 10) * 0.002));
  // Lock AI in Test simulation to STOP and PUSH only (never DRIVE or ADVANCE)
  if (isTail && idx < 3) return r < 0.72 ? 'STOP' : 'PUSH';
  if (idx === 3) {
    const need = chaseTarget() - inn.runs, rrr = need / Math.max(1, leftOv);
    if (rrr > 4.2 || (inn.wkts >= 7 && rrr > 2.6)) return r < 0.68 ? 'STOP' : 'PUSH';
    if (rrr >= 2.6 && inn.wkts <= 6) return r < (isTail ? 0.45 : 0.74) ? 'PUSH' : 'STOP';
  } else if (idx === 2) {
    const lead = testLead(inn.batId);
    if (lead < 0 && leftOv < 230) return r < 0.66 ? 'STOP' : 'PUSH';
    if (lead >= 100 && aiWantsToDeclareSoon(lead, leftOv)) return r < (isTail ? 0.42 : 0.74) ? 'PUSH' : 'STOP';
  } else if (idx === 1 && Match.innings[0].runs - inn.runs > 120 && leftOv < 160) {
    return r < 0.68 ? 'STOP' : 'PUSH';
  }
  const paceRuns = (inn.balls + 6) * 66 / 180;
  let push = Math.max(0.24, Math.min(0.78, 0.48 + settleBonus + (paceRuns - inn.runs) * 0.025));
  if (inn.wkts > 1 + inn.balls / 540 * 5) push *= 0.65;
  return r < push ? 'PUSH' : 'STOP';
}
function testReqDeclLead(leftOv: number) {
  return Math.max(265, Math.min(410, Math.round(leftOv * 3.9 + 65)));
}
function aiWantsToDeclareSoon(lead: number, leftOv: number) {
  return lead >= 220 && leftOv <= 140 && lead >= testReqDeclLead(leftOv) - 45;
}

function aiShouldDeclare(inn: any) {
  const idx = Match.innIdx;
  if (idx >= 3 || inn.wkts >= 10) return false;
  const leftOv = testBallsLeft() / 6, lead = testLead(inn.batId);
  if (idx === 0) return inn.runs >= 475 || (inn.runs >= 425 && testDay() >= 2 && inn.wkts >= 7 && Math.random() < 0.25);
  if (leftOv < 35) return false;
  if (idx === 1) return lead >= 260 || (lead >= 220 && leftOv <= 190);
  const reqLead = testReqDeclLead(leftOv);
  return lead >= 420 || (leftOv <= 125 && lead >= reqLead);
}

function chooseAiShot(inn: any) {
  if (Match.isTest) return chooseTestAiShot(inn);
  const st = inn.batting[inn.striker];
  const isTail = (st?.bat ?? 50) < 48;
  const isChase = Match.innIdx === 1;
  const target = isChase ? Match.innings[0].runs + 1 : 0;
  const remB = Match.maxOvers * 6 - inn.balls;
  const req = isChase && remB > 0 ? ((target - inn.runs) / (remB / 6)) : 8.5;
  if (isTail && remB > 6 && req < 14) {
    const r = Math.random();
    return r < 0.58 ? 'PUSH' : (r < 0.85 ? 'STOP' : 'SMASH');
  }
  if (inn.wkts >= 8 && req < 9) return Math.random() < 0.6 ? 'PUSH' : 'STOP';
  if (req > 11.5 || Math.floor(inn.balls / 6) >= Match.maxOvers - 3) {
    const r = Math.random();
    return isTail
      ? (r < 0.35 ? 'LOFT' : (r < 0.72 ? 'SMASH' : 'PUSH'))
      : (r < 0.46 ? 'LOFT' : (r < 0.84 ? 'SMASH' : 'PUSH'));
  }
  const r = Math.random();
  return r < 0.45 ? 'PUSH' : (r < 0.72 ? 'SMASH' : (r < 0.90 ? 'LOFT' : 'STOP'));
}

const GUESS_BOOST = 2;

function currentPick() {
  const inn = Match.innings[Match.innIdx];
  const key = `${Match.innIdx}:${inn.balls}`;
  if (!Match.pick || Match.pick.key !== key) Match.pick = { key, guess: null, shot: null, bowled: false };
  return Match.pick;
}

function pickRole(): 'bat' | 'bowl' | null {
  if (Match.aiOnly) return null;
  if (!Match.guessOn) {
    if (Match.online) return Match.innings[Match.innIdx].batId === ON.me ? 'bat' : null;
    return isAiBatting() ? null : 'bat';
  }
  if (Match.online) return Match.innings[Match.innIdx].batId === ON.me ? 'bat' : 'bowl';
  if (Match.isPvp) return currentPick().bowled ? 'bat' : 'bowl';
  return isAiBatting() ? 'bowl' : 'bat';
}

function onShotSelect(shot: string) {
  if (!Match || Match.done || !SHOTS[shot]) return;
  const role = pickRole(), pk = currentPick();
  if (!role || (role === 'bowl' && (pk.bowled || Match.simView))) return;
  if (role === 'bowl') pk.guess = shot; else pk.shot = shot;
  SoundFX.play('click');
  if (role === 'bat' && !Match.guessOn && !Match.online) { onPickGo(); return; }
  renderMatch();
}

function onPickGo() {
  if (!Match || Match.done) return;
  const role = pickRole(), pk = currentPick();
  if (role === 'bowl') {
    if (!pk.guess || pk.bowled || Match.simView) return;
    if (Match.online) {
      if (!ON.room) return;
      pk.bowled = true;
      ON.room.emit('bowl', { guess: pk.guess, seq: ON.seq }).catch(() => {});
    } else if (Match.isPvp) {
      pk.bowled = true;
    } else {
      stopAutoSim();
      playBall(chooseAiShot(Match.innings[Match.innIdx]), pk.guess);
      return;
    }
    renderMatch();
  } else if (role === 'bat') {
    if (!pk.shot || (Match.guessOn && Match.online && !pk.bowled)) return;
    if (Match.guessOn && !Match.online && !Match.isPvp) {
      const keys = Object.keys(SHOTS);
      pk.guess = keys[Math.floor(Math.random() * keys.length)];
    }
    onShotClick(pk.shot);
  }
}

function onShotClick(shot: string) {
  if (!Match || Match.done || Match.waitDecision) return;
  if (Match.online) {
    if (!ON.room) return;
    const pk = currentPick();
    if (Match.guessOn) {
      if (!pk.bowled) return;
      const g = pk.guess;
      const seq = ON.seq++;
      ON.room.emit('shot', { shot, seq }).catch(() => {});
      playBall(shot, g);
    } else {
      const seq = ON.seq++;
      ON.room.emit('shot', { shot, seq }).catch(() => {});
      playBall(shot, null);
    }
    return;
  }
  const g = Match.guessOn ? currentPick().guess : null;
  playBall(shot, g);
}

function rollRanges(p: ReturnType<typeof calcShotProbs>) {
  let cum = p.pOut, from = Math.round(cum * 10000);
  const list: { k: 'W' | number; lo: number; hi: number }[] = [{ k: 'W', lo: 1, hi: from }];
  const runKeys = [0, 1, 2, 3, 4, 6].filter(k => p.cond[k] > 0);
  runKeys.forEach((k, i) => {
    cum += p.cond[k] * (1 - p.pOut);
    const to = i === runKeys.length - 1 ? 10000 : Math.round(cum * 10000);
    list.push({ k, lo: from + 1, hi: to });
    from = to;
  });
  return list;
}

function rangesHTML(ranges: { k: 'W' | number; lo: number; hi: number }[], landed?: 'W' | number) {
  const n = (v: number) => (v / 100).toFixed(2);
  const name = (k: 'W' | number) => k === 'W' ? 'OUT' : k === 0 ? 'DOT' : k === 1 ? '1 RUN' : k === 4 ? 'FOUR' : k === 6 ? 'SIX' : `${k} RUNS`;
  const list = ranges.filter(x => x.hi >= x.lo);
  return list.map(x =>
    `<span class="rg rg-${x.k}${x.k === landed ? ' hit' : ''}${landed !== undefined && x.k !== landed ? ' dim' : ''} of${list.length}"><b>${name(x.k)}</b><i>${n(x.lo)}-${n(x.hi)}</i></span>`).join('');
}

function renderGuessBox(showSim: boolean) {
  const box = document.getElementById('m-guess-box');
  if (!box) return;
  const hideBox = Match.aiOnly || (!Match.guessOn && (showSim || !Match.online));
  box.style.display = hideBox ? 'none' : 'flex';
  if (hideBox) return;
  const bowlEl = document.getElementById('gs-bowl')!;
  const batEl = document.getElementById('gs-bat')!;
  const verdict = document.getElementById('gs-verdict')!;
  const label = (k: string) => `${SHOTS[k]?.icon || ''} ${k}`;
  const set = (el: HTMLElement, text: string, on: boolean) => {
    const b = el.querySelector('b');
    if (b) b.textContent = text;
    el.classList.toggle('on', on);
  };
  const role = pickRole(), pk = currentPick(), r = Match.result;
  box.className = '';
  bowlEl.style.visibility = Match.guessOn ? '' : 'hidden';
  [bowlEl, batEl].forEach(el => el.classList.remove('win', 'lose'));
  const rollEl = document.getElementById('gs-roll')!;
  const rangeEl = document.getElementById('gs-ranges')!;
  rollEl.className = 'gs-vs';
  rollEl.textContent = 'VS';
  rangeEl.innerHTML = '<em>Number ranges show here</em>';

  if (r && (showSim || (!pk.guess && !pk.shot && !pk.bowled))) {
    rollEl.className = 'gs-vs rolled' + (r.landed === 'W' ? ' is-out' : '');
    rollEl.innerHTML = `<small>ROLL</small><b>${(r.roll / 100).toFixed(2)}</b>`;
    rangeEl.innerHTML = rangesHTML(r.ranges, r.landed);
    if (!Match.guessOn) {
      set(batEl, label(r.shot), true);
      verdict.innerHTML = `OUT CHANCE = <b>${(r.ranges[0].hi / 100).toFixed(2)}%</b>`;
      return;
    }
    const hit = r.guess === r.shot;
    set(bowlEl, label(r.guess), true);
    set(batEl, label(r.shot), true);
    verdict.innerHTML = hit
      ? `OUT CHANCE UPDATED = <b>${(r.ranges[0].hi / 100).toFixed(2)}%</b>`
      : `OUT CHANCE = <b>${(r.ranges[0].hi / 100).toFixed(2)}%</b>`;
    const bowlerWin = hit, batterWin = !hit;
    const mark = (el: HTMLElement, won: boolean) => el.classList.add(won ? 'win' : 'lose');
    if (r.viewer === 'both') {
      mark(bowlEl, bowlerWin);
      mark(batEl, batterWin);
      box.className = 'shared';
    } else {
      const youWon = r.viewer === 'bowl' ? bowlerWin : batterWin;
      mark(bowlEl, youWon);
      mark(batEl, youWon);
      box.className = youWon ? 'ok' : 'fail';
    }
    return;
  }

  if (!Match.guessOn && !role) {
    set(batEl, 'CHOOSING…', false);
    verdict.textContent = 'Opponent is choosing a shot';
  } else if (showSim) {
    set(bowlEl, '--', false); set(batEl, '--', false);
    verdict.textContent = 'Sim balls have no guess';
  } else if (role === 'bowl') {
    set(bowlEl, pk.bowled ? '🔒 LOCKED' : (pk.guess ? label(pk.guess) : 'PICK'), !pk.bowled);
    set(batEl, pk.bowled ? 'CHOOSING…' : 'WAITING', pk.bowled);
    verdict.textContent = pk.bowled ? `Your guess: ${pk.guess}` : (pk.guess ? 'Tap BOWL to lock your guess' : "Guess the batter's shot");
  } else {
    const waiting = !!(Match.guessOn && Match.online && !pk.bowled);
    set(bowlEl, waiting ? 'CHOOSING…' : '🔒 HIDDEN', waiting);
    set(batEl, pk.shot ? label(pk.shot) : 'PICK', !waiting);
    if (pk.shot) {
      const inn = Match.innings[Match.innIdx];
      rangeEl.innerHTML = rangesHTML(rollRanges(calcShotProbs(pk.shot, inn.batting[inn.striker], inn.bowlers[inn.curBowler])));
    }
    verdict.textContent = !Match.guessOn
      ? (pk.shot ? 'Shot chances:' : 'Choose your shot')
      : pk.shot
        ? (waiting ? 'Waiting. Before guess bonus:' : 'Before guess bonus:')
        : (waiting ? 'Bowler is guessing your shot' : 'Choose your shot');
  }
}

function renderPickPanel() {
  const grid = document.getElementById('m-shots-grid')!;
  const go = document.getElementById('m-pick-go') as HTMLButtonElement;
  const role = pickRole(), pk = currentPick();
  const locked = role === 'bowl' && pk.bowled;
  const sel = role === 'bowl' ? pk.guess : pk.shot;
  grid.classList.remove('pick-bowl', 'pick-bat', 'locked');
  if (role) grid.classList.add('pick-' + role);
  if (locked || !role) grid.classList.add('locked');
  grid.querySelectorAll('.shot-card-btn').forEach(b => {
    const el = b as HTMLElement;
    el.classList.toggle('sel', el.dataset.shot === sel);
    el.setAttribute('aria-pressed', String(el.dataset.shot === sel));
  });
  go.style.display = (role === 'bat' && !Match.guessOn && !Match.online) ? 'none' : 'block';
  go.className = 'btn go-' + (role || 'bat');
  if (!role) {
    go.textContent = '⏳ OPPONENT IS BATTING…';
    go.disabled = true;
  } else if (role === 'bowl') {
    go.textContent = locked ? '⏳ BOWLED. BATTER CHOOSING…' : '🎳 BOWL';
    go.disabled = locked || !pk.guess;
  } else {
    const waiting = !!(Match.guessOn && Match.online && !pk.bowled);
    go.textContent = waiting ? '⏳ WAITING FOR BOWLER…' : '▶ PLAY SHOT';
    go.disabled = waiting || !pk.shot;
  }
}

function playBall(shotType: string, guess?: string | null) {
  if (!Match || Match.done || Match.waitDecision) return;
  const inn = Match.innings[Match.innIdx];
  const st = inn.batting[inn.striker];
  const bw = inn.bowlers[inn.curBowler];
  const p = calcShotProbs(shotType, st, bw);
  Match.lastShot = { shot: shotType, team: TEAMS[inn.batId].short };
  Match.result = null;
  if (guess) {
    const baseOut = p.pOut;
    if (guess === shotType) p.pOut = Math.min(0.95, p.pOut * GUESS_BOOST);
    const viewer = Match.online ? (inn.batId === ON.me ? 'bat' : 'bowl') : (Match.isPvp ? 'both' : (isAiBatting() ? 'bowl' : 'bat'));
    Match.result = { guess, shot: shotType, base: baseOut, final: p.pOut, viewer };
  } else if (!Match.guessOn) {
    Match.result = { guess: null, shot: shotType };
  }
  const roll = Math.floor(RNG() * 10000) + 1;
  const ranges = rollRanges(p);
  const landed = ranges.find(x => roll >= x.lo && roll <= x.hi)!;

  const isWkt = landed.k === 'W';
  const runs = isWkt ? 0 : (landed.k as number);
  const outc = String(landed.k);
  if (Match.result) Object.assign(Match.result, { roll, ranges, landed: landed.k });

  inn.balls++; st.balls++; bw.balls++; inn.pshipB++;
  bw.dots.push(outc);
  if (bw.dots.length > 6) bw.dots.shift();
  const ovTxt = fmtOv(inn.balls);
  const bwlLast = bw.name.split(' ').pop();
  let commTxt = '';

  if (isWkt) {
    SoundFX.play('wicket');
    inn.wkts++; bw.wkts++; bw.dotBalls++; st.out = true;
    const modes = ['c Deep Midwicket b', 'b', 'lbw b', 'c & b', 'c Keeper b'];
    st.status = `${modes[Math.floor(RNG() * modes.length)]} ${bwlLast}`;
    inn.lastWkt = `${st.name} ${st.runs}(${st.balls})`;
    inn.fow.push(`${inn.runs}-${inn.wkts} (${st.name}, ${ovTxt})`);
    Match.hero = { title: 'OUT', sub: `${st.name} ${st.runs}(${st.balls}) • ${bwlLast}`, cls: 'h-out' };
    commTxt = `WICKET! ${st.name} ${st.runs}(${st.balls}) ${st.status}`;
    inn.pshipR = 0; inn.pshipB = 0;
    if (inn.wkts < 10 && inn.nextBat < 11) {
      inn.striker = inn.nextBat++;
      inn.batting[inn.striker].status = 'not out';
    }
  } else {
    inn.runs += runs; st.runs += runs; bw.runs += runs; bw.overRuns += runs; inn.pshipR += runs;
    st.eyeIn = Math.max(0, Math.min(100, st.eyeIn + SHOTS[shotType].eye));
    if (runs === 4) {
      st.fours++; SoundFX.play('boundary');
      Match.hero = { title: '4', sub: st.name, cls: 'h-four' };
      commTxt = `FOUR! ${st.name} crunches ${shotType} off ${bwlLast}`;
    } else if (runs === 6) {
      st.sixes++; SoundFX.play('boundary');
      Match.hero = { title: '6', sub: st.name, cls: 'h-six' };
      commTxt = `SIX! ${st.name} launches ${shotType} off ${bwlLast}`;
    } else if (runs === 0) {
      bw.dotBalls++; SoundFX.play('bat');
      Match.hero = { title: '0', sub: st.name, cls: '' };
      commTxt = `${bwlLast} to ${st.name}, dot (${shotType})`;
    } else {
      SoundFX.play('bat');
      Match.hero = { title: String(runs), sub: st.name, cls: 'h-run' };
      commTxt = `${bwlLast} to ${st.name}, ${runs} run${runs === 1 ? '' : 's'} (${shotType})`;
    }
    if (runs % 2 === 1) { const tmp = inn.striker; inn.striker = inn.nonStriker; inn.nonStriker = tmp; }
  }

  Match.commLog = Match.commLog || [];
  Match.commLog.unshift({ o: ovTxt, k: outc, txt: commTxt, sc: `${inn.runs}/${inn.wkts}` });
  if (Match.commLog.length > 45) Match.commLog.length = 45;

  inn.curOver.push(outc);
  (inn.curShots = inn.curShots || []).push(shotType);

  if (inn.balls % 6 === 0) {
    inn.prevOver = `${inn.curOver.join(' ')}  (${bw.overRuns} RUNS)`;
    inn.curOver = [];
    inn.curShots = [];
    if (bw.overRuns === 0) bw.maidens++;
    bw.overRuns = 0;
    const tmp = inn.striker; inn.striker = inn.nonStriker; inn.nonStriker = tmp;

    const maxOvBowler = Match.isTest ? 9999 : Math.max(1, Math.ceil(Match.maxOvers / 5));
    let nextB = (inn.curBowler + 1) % inn.bowlers.length;
    for (let i = 0; i < inn.bowlers.length; i++) {
      const c = (inn.curBowler + 1 + i) % inn.bowlers.length;
      if (c !== inn.curBowler && inn.bowlers[c].balls < maxOvBowler * 6) { nextB = c; break; }
    }
    inn.curBowler = nextB;
  }

  const maxB = Match.maxOvers * 6;
  if (Match.isTest) {
    if (testAfterBall(inn)) return;
  } else if (Match.innIdx === 0) {
    if (inn.wkts >= 10 || inn.balls >= maxB) {
      stopAutoSim();
      Match.innIdx = 1;
      Match.hero = {
        title: `INNINGS BREAK • TARGET ${inn.runs + 1}`,
        sub: `${TEAMS[inn.batId].name} scored ${inn.runs}/${inn.wkts}`,
        cls: 'h-four'
      };
      if (Match.aiOnly) {
        const topBat = [...inn.batting].sort((a: any, b: any) => b.runs - a.runs)[0];
        const topBowl = [...inn.bowlers].sort((a: any, b: any) => b.wkts - a.wkts || a.runs - b.runs)[0];
        const nextName = TEAMS[Match.innings[1].batId].name.toUpperCase();
        Match.brk = {
          title: '🏏 INNINGS BREAK • 1ST INNINGS',
          sub: `<b>${TEAMS[inn.batId].name}</b>: ${inn.runs}/${inn.wkts} (${fmtOv(inn.balls)} ov)` +
            (topBat && topBat.runs > 0 ? `<br>🏏 ${topBat.name} ${topBat.runs}(${topBat.balls})` : '') +
            (topBowl && topBowl.wkts > 0 ? ` • 🎳 ${topBowl.name} ${topBowl.wkts}/${topBowl.runs}` : '') +
            `<br><b style="color:#34d399;">TARGET ${inn.runs + 1} FOR ${nextName}</b>` +
            `<div style="font-size:10px;color:#94a3b8;margin-top:4px;">Continuing automatically...</div>`,
          btn: '▶ CONTINUE NOW',
          shown: false,
          autoMs: 2500
        };
      }
    }
  } else {
    const target = Match.innings[0].runs + 1;
    if (inn.runs >= target || inn.wkts >= 10 || inn.balls >= maxB) {
      completeMatch();
      return;
    }
  }
  renderMatch();
}

function testAfterBall(inn: any) {
  const tot = testTotalBalls();
  if (Match.innIdx === 3 && inn.runs >= chaseTarget()) { completeMatch(); return true; }
  if (inn.wkts >= 10) return testEndInnings(inn, 'all out');
  if (tot >= TEST_TOTAL) { completeMatch(); return true; }
  if (inn.balls % 6 === 0 && isAiBatting() && aiShouldDeclare(inn)) return testEndInnings(inn, 'declared');
  if (tot % DAY_BALLS === 0) showStumps(inn);
  return false;
}

function showStumps(inn: any) {
  stopAutoSim();
  const day = testTotalBalls() / DAY_BALLS, left = TEST_DAYS - day;
  const lead = testLead(inn.batId);
  Match.hero = { title: 'STUMPS', sub: `End of day ${day}`, cls: 'h-four' };
  Match.brk = {
    title: `🌙 STUMPS • DAY ${day}`,
    sub: `${TEAMS[inn.batId].name} ${inn.runs}/${inn.wkts} • ${Match.innIdx === 3 ? `NEED ${Math.max(0, chaseTarget() - inn.runs)} MORE` : leadText(lead)} • ${left} DAY${left === 1 ? '' : 'S'} LEFT` +
      (Match.aiOnly ? '<div style="font-size:10px;color:#94a3b8;margin-top:4px;">Continuing automatically...</div>' : ''),
    btn: Match.aiOnly ? '▶ CONTINUE NOW' : `START DAY ${day + 1}`,
    shown: false,
    autoMs: Match.aiOnly ? 2500 : 0
  };
}

function testEndInnings(inn: any, how: string) {
  stopAutoSim();
  inn.closed = true;
  inn.declared = how === 'declared';
  const idx = Match.innIdx;
  if (idx === 3) { completeMatch(); return true; }
  if (idx === 2 && testLead(inn.batId) < 0) { completeMatch(); return true; }
  if (testTotalBalls() >= TEST_TOTAL) { completeMatch(); return true; }

  let follow = false, ask = false, lead1 = 0;
  const aId = Match.innings[0].batId;
  if (idx === 1) {
    lead1 = Match.innings[0].runs - inn.runs;
    if (lead1 >= FOLLOW_ON_LEAD && !Match.online) {
      if (humanControls(aId)) ask = true;
      else follow = testBallsLeft() / 6 >= 120 && Math.random() < 0.75;
    }
  }
  if (ask) {
    Match.waitDecision = true;
    Match.hero = { title: how === 'declared' ? 'DECLARED' : 'ALL OUT', sub: `${TEAMS[inn.batId].short} ${inn.runs}/${inn.wkts}`, cls: 'h-four' };
    popCard('brk', 'FOLLOW-ON?',
      `${TEAMS[aId].name} lead by ${lead1} runs.<br>Make ${TEAMS[inn.batId].short} bat again?`, [
        { label: '⏩ ENFORCE FOLLOW-ON', fn: () => testNextInnings(true) },
        { label: '🏏 BAT AGAIN', cls: 'btn-dark', fn: () => testNextInnings(false) }
      ]);
    renderMatch();
    return false;
  }
  testNextInnings(follow);
  return false;
}

function testNextInnings(follow: boolean) {
  const prev = Match.innings[Match.innIdx];
  Match.waitDecision = false;
  const batId = follow ? prev.batId : prev.bowlId;
  const bowlId = follow ? prev.bowlId : prev.batId;
  const ni = makeInnings(batId, bowlId, 'TEST', Match.isCup, Match.cupMatch?.cupMode || 'WTC');
  if (follow) ni.followOn = true;
  Match.innings.push(ni);
  Match.innIdx++;
  const tot = testTotalBalls(), stumps = tot % DAY_BALLS === 0;
  const lead = testLead(prev.batId);
  const day = tot / DAY_BALLS;
  const res = `${TEAMS[prev.batId].short} ${prev.runs}/${prev.wkts}${prev.declared ? ' dec' : ''}`;
  const status = Match.innIdx === 3 ? `TARGET ${chaseTarget()}` : leadText(lead);
  const topBat = [...prev.batting].sort((a: any, b: any) => b.runs - a.runs)[0];
  const topBowl = [...prev.bowlers].sort((a: any, b: any) => b.wkts - a.wkts || a.runs - b.runs)[0];
  const statsLine = (topBat && topBat.runs > 0 ? `🏏 ${topBat.name} ${topBat.runs}(${topBat.balls})` : '') +
    (topBowl && topBowl.wkts > 0 ? ` • 🎳 ${topBowl.name} ${topBowl.wkts}/${topBowl.runs}` : '');
  Match.hero = { title: prev.declared ? 'DECLARED' : 'ALL OUT', sub: res, cls: 'h-four' };
  Match.brk = {
    title: stumps ? `🌙 STUMPS • DAY ${day}` : (follow ? '⏩ FOLLOW-ON' : `🏏 INNINGS BREAK • ${ORD[Match.innIdx - 1]} INN`),
    sub: `<b>${res}</b> (${fmtOv(prev.balls)} ov)${statsLine ? `<br>${statsLine}` : ''}<br>${follow ? `${TEAMS[batId].short} FOLLOW ON • ` : ''}<b style="color:#34d399;">${status}</b>` +
      (Match.aiOnly ? '<div style="font-size:10px;color:#94a3b8;margin-top:4px;">Continuing automatically...</div>' : ''),
    btn: Match.aiOnly ? '▶ CONTINUE NOW' : (stumps ? `START DAY ${day + 1}` : (Match.innIdx === 3 ? 'START CHASE' : `START ${ORD[Match.innIdx]} INNINGS`)),
    shown: false,
    autoMs: Match.aiOnly ? 2500 : 0
  };
  stopAutoSim();
  renderMatch();
}

function declareNow() {
  if (!canDeclareNow()) return;
  const inn = Match.innings[Match.innIdx];
  if (!testEndInnings(inn, 'declared') && Match) renderMatch();
}

function recordMatchStats(rec: any) {
  AppState.recentMatches.unshift(rec);
  if (AppState.recentMatches.length > 30) AppState.recentMatches.length = 30;
  (rec.innings || []).forEach((inn: any) => {
    (inn.batting || []).forEach((b: any) => {
      if (b.balls > 0 || b.runs > 0) {
        if (!AppState.allTimeStats[b.id]) {
          AppState.allTimeStats[b.id] = { id: b.id, name: b.name, team: TEAMS[inn.batId]?.short || inn.batId, runs: 0, wkts: 0 };
        }
        AppState.allTimeStats[b.id].runs += b.runs;
      }
    });
    (inn.bowlers || []).forEach((bw: any) => {
      if (bw.wkts > 0) {
        if (!AppState.allTimeStats[bw.id]) {
          AppState.allTimeStats[bw.id] = { id: bw.id, name: bw.name, team: TEAMS[inn.bowlId]?.short || inn.bowlId, runs: 0, wkts: 0 };
        }
        AppState.allTimeStats[bw.id].wkts += bw.wkts;
      }
    });
  });
  AppState.lifetime.matches++;
  if (!Match?.aiOnly) {
    const mySide = Match?.online ? (ON.me || Match.p1) : Match?.p1;
    if (rec.winnerId && mySide) {
      if (rec.winnerId === mySide) AppState.lifetime.wins++;
      else if (!Match.isPvp) AppState.lifetime.losses++;
    }
  }
}

function completeMatch() {
  if (!Match || Match.done) return;
  stopAutoSim();
  Match.done = true;

  let winnerId: string | null = null;
  let resultText = 'Match Tied';
  let fullResultText = 'MATCH TIED';

  if (Match.isTest) {
    const idx = Match.innIdx;
    const inn = Match.innings[idx];
    if (idx === 2 && testLead(inn.batId) < 0) {
      const margin = -testLead(inn.batId);
      const wid: string = inn.bowlId;
      winnerId = wid;
      resultText = `${TEAMS[wid].short} won by an innings & ${margin} runs`;
      fullResultText = `${TEAMS[wid].name.toUpperCase()} WON BY AN INNINGS & ${margin} RUNS`;
    } else if (idx === 3 && inn.runs >= chaseTarget()) {
      const wl = 10 - inn.wkts;
      const wid: string = inn.batId;
      winnerId = wid;
      resultText = `${TEAMS[wid].short} won by ${wl} wkt${wl === 1 ? '' : 's'}`;
      fullResultText = `${TEAMS[wid].name.toUpperCase()} WON BY ${wl} WICKET${wl === 1 ? '' : 'S'}`;
    } else if (idx === 3 && inn.wkts >= 10) {
      const tgt = chaseTarget();
      if (inn.runs === tgt - 1) {
        resultText = 'Test Tied!';
        fullResultText = 'TEST MATCH TIED';
      } else {
        const rm = tgt - 1 - inn.runs;
        const wid: string = inn.bowlId;
        winnerId = wid;
        resultText = `${TEAMS[wid].short} won by ${rm} run${rm === 1 ? '' : 's'}`;
        fullResultText = `${TEAMS[wid].name.toUpperCase()} WON BY ${rm} RUN${rm === 1 ? '' : 'S'}`;
      }
    } else {
      resultText = 'Match Drawn';
      fullResultText = 'TEST MATCH DRAWN';
    }
  } else {
    const i1 = Match.innings[0], i2 = Match.innings[1];
    if (i2.runs > i1.runs) {
      const wl = 10 - i2.wkts;
      const wid: string = i2.batId;
      winnerId = wid;
      resultText = `${TEAMS[wid].short} won by ${wl} wkt${wl === 1 ? '' : 's'}`;
      fullResultText = `${TEAMS[wid].name.toUpperCase()} WON BY ${wl} WICKET${wl === 1 ? '' : 'S'}`;
    } else if (i1.runs > i2.runs) {
      const rm = i1.runs - i2.runs;
      const wid: string = i1.batId;
      winnerId = wid;
      resultText = `${TEAMS[wid].short} won by ${rm} run${rm === 1 ? '' : 's'}`;
      fullResultText = `${TEAMS[wid].name.toUpperCase()} WON BY ${rm} RUN${rm === 1 ? '' : 'S'}`;
    }
  }

  let potm = 'Team Effort';
  let best = -1;
  Match.innings.forEach((inn: any) => {
    inn.batting.forEach((b: any) => {
      const pts = b.runs * 1.2 + b.sixes * 3 + b.fours * 1.5;
      if (pts > best) { best = pts; potm = `${b.name} (${b.runs})`; }
    });
    inn.bowlers.forEach((bw: any) => {
      const pts = bw.wkts * 26 - bw.runs * 0.35;
      if (pts > best) { best = pts; potm = `${bw.name} (${bw.wkts}/${bw.runs})`; }
    });
  });

  const myTeam = Match.online ? (ON.me || Match.p1) : Match.p1;
  const endStatus = !winnerId ? 'neutral' : (Match.aiOnly || Match.isPvp ? 'win' : (winnerId === myTeam ? 'win' : 'lose'));

  Match.hero = {
    title: winnerId ? `${TEAMS[winnerId].short} WIN!` : resultText.toUpperCase(),
    sub: resultText,
    cls: endStatus === 'lose' ? 'h-wkt' : 'h-six'
  };

  const rec = {
    p1: Match.p1,
    p2: Match.p2,
    t1Short: TEAMS[Match.p1].short,
    t2Short: TEAMS[Match.p2].short,
    format: Match.fmt,
    winnerId,
    resultText,
    fullResultText,
    endStatus,
    potm,
    innings: Match.innings,
    isCup: Match.isCup,
    rematchCfg: (!Match.online && !Match.isCup)
      ? { p1: Match.p1, p2: Match.p2, fmt: Match.isTest ? 'TEST' : (Match.maxOvers === 5 ? 'OV5' : (Match.maxOvers === 10 ? 'OV10' : 'OV20')), aiOnly: Match.aiOnly, isCup: false, isPvp: Match.isPvp }
      : null
  };

  recordMatchStats(rec);

  if (Match.isCup && Match.cupMatch) {
    const cMode: CupMode = Match.cupMatch.cupMode || (Match.isTest ? 'WTC' : 'T20');
    const S = Cup.s(cMode);
    if (S) {
      const targetMatch = [...S.fx, ...S.po].find((x: any) => x.n === Match.cupMatch.n);
      if (targetMatch && !targetMatch.res) {
        const cupRes = {
          w: winnerId,
          txt: resultText,
          potm,
          inn: Match.innings.map((inn: any) => ({
            id: inn.batId,
            runs: inn.runs,
            wk: inn.wkts,
            balls: inn.balls,
            declared: !!inn.declared,
            bat: inn.batting.map((b: any) => ({ id: b.id, name: b.name, r: b.runs, b: b.balls, f: b.fours, s: b.sixes, out: b.status })),
            bowl: inn.bowlers.filter((bw: any) => bw.balls > 0).map((bw: any) => ({ id: bw.id, name: bw.name, b: bw.balls, m: bw.maidens ?? 0, r: bw.runs, w: bw.wkts, dots: bw.dotBalls })),
            fow: inn.fow || []
          }))
        };
        Cup.apply(targetMatch, cupRes, cMode);
        if (S.champ === S.me) AppState.lifetime.trophies++;
        if (Cup.mode === cMode) Cup.render();
      }
    }
  }

  saveState(true);
  renderMatch();
  renderHome();
  renderLeaders();
  if (Match.online && ON.quick) {
    setTimeout(() => { qmIdle('Match completed! Ready to queue again.'); }, 600);
  }
  openScorecard(rec, true);
}

function renderMatch() {
  if (!Match) return;
  const inn = Match.innings[Match.innIdx];
  const batT = TEAMS[inn.batId], bowlT = TEAMS[inn.bowlId];
  const st = inn.batting[inn.striker];
  const nst = inn.batting[inn.nonStriker];
  const bw = inn.bowlers[inn.curBowler];

  // Header
  const crr = inn.balls > 0 ? (inn.runs / (inn.balls / 6)).toFixed(2) : '0.00';
  const hdrBat = document.getElementById('m-hdr-bat')!;
  hdrBat.innerHTML = `
    ${shieldSVG(batT.id, 30)}
    <span class="hb-full" style="font-family:var(--disp);font-size:15px;letter-spacing:0.6px;color:#fff;">${batT.name}</span>
    <span class="hb-short" style="display:none;font-family:var(--disp);font-size:15px;color:#fff;">${batT.short}</span>
    <span class="mh-score-pill">
      <span class="mh-score-num">${inn.runs}/${inn.wkts}</span>
      <span class="mh-ov-crr">${fmtOv(inn.balls)} ov • CRR ${crr}</span>
    </span>
  `;

  const hdrCtx = document.getElementById('m-hdr-ctx')!;
  if (Match.isTest) {
    const day = testDay();
    const dOv = fmtOv(testDayBalls());
    const status = Match.innIdx === 3
      ? `TARGET ${chaseTarget()} • NEED ${Math.max(0, chaseTarget() - inn.runs)}`
      : (Match.innIdx === 0 ? `1ST INNINGS` : `${ORD[Match.innIdx]} INN • ${leadText(testLead(inn.batId))}`);
    hdrCtx.innerHTML = `<div class="mh-ctx-top">TEST DAY ${day}/5 • ${dOv} OV</div><div class="mh-ctx-bot">${status}</div>`;
  } else if (Match.innIdx === 1) {
    const target = Match.innings[0].runs + 1;
    const need = Math.max(0, target - inn.runs);
    const rem = Math.max(0, Match.maxOvers * 6 - inn.balls);
    const rrr = rem > 0 ? (need / (rem / 6)).toFixed(2) : '0.00';
    hdrCtx.innerHTML = `<div class="mh-ctx-top">TARGET ${target} • ${rem} BALLS LEFT</div><div class="mh-ctx-bot">NEED ${need} (RRR ${rrr})</div>`;
  } else {
    hdrCtx.innerHTML = `<div class="mh-ctx-top">${Match.fmt} • 1ST INNINGS</div><div class="mh-ctx-bot">VS ${bowlT.name.toUpperCase()}</div>`;
  }

  // Current Over Tiles in Header
  const curOvNum = Math.floor(inn.balls / 6) + 1;
  const ovNumEl = document.getElementById('m-over-num');
  const ovRunsEl = document.getElementById('m-over-runs');
  if (ovNumEl) ovNumEl.textContent = Match.isTest ? `OVER ${curOvNum}` : `OVER ${Math.min(Match.maxOvers, curOvNum)}/${Match.maxOvers}`;
  if (ovRunsEl) ovRunsEl.textContent = `${bw.overRuns} RUNS`;
  const ballTiles = document.getElementById('m-ball-tiles')!;
  ballTiles.innerHTML = Array.from({ length: 6 }, (_, i) => {
    const val = inn.curOver[i];
    if (val === undefined) return `<div class="ball-tile"></div>`;
    const cls = val === 'W' ? 'c-out' : val === '6' ? 'c-six' : val === '4' ? 'c-four' : val === '0' ? 'c-zero' : 'c-run';
    return `<div class="ball-tile ${cls}">${val}</div>`;
  }).join('');

  const hdrBowl = document.getElementById('m-hdr-bowl')!;
  hdrBowl.innerHTML = `
    <span class="hb-label" style="font-size:9px;font-weight:900;color:#94a3b8;letter-spacing:0.5px;">BOWL</span>
    <span class="hb-code" style="font-weight:900;font-size:12px;color:#e2e8f0;">${bowlT.short}</span>
    ${shieldSVG(bowlT.id, 26)}
    ${canDeclareNow() ? `<button class="btn btn-amber btn-sm" data-action="declare">📣 DECLARE</button>` : ''}
    <button class="btn btn-blue btn-sm" data-action="open-live-card" title="Live Scorecard">📊 CARD</button>
  `;

  // Left Column: Crease Batters + Bowler
  const batCardHtml = (b: any, isSt: boolean) => {
    const sr = b.balls > 0 ? ((b.runs / b.balls) * 100).toFixed(0) : '0';
    return `
      <div class="bat-top-row">
        <div class="bat-name-wrap">
          ${isSt ? '<span class="bat-strike-tag">STR</span>' : ''}
          <span class="bat-name-txt">${b.name}</span>
        </div>
        <span class="bat-score-num">${b.runs}<small> (${b.balls})</small></span>
      </div>
      <div class="bat-meta-row">
        <span>4s:${b.fours}  6s:${b.sixes}  SR ${sr}</span>
        <div style="display:flex;align-items:center;gap:4px;width:58px;">
          <span style="font-size:8px;color:#7dd3fc;">EYE</span>
          <div class="eye-bar"><div class="eye-fill" style="width:${b.eyeIn}%;"></div></div>
        </div>
      </div>
    `;
  };
  document.getElementById('m-striker')!.innerHTML = batCardHtml(st, true);
  document.getElementById('m-nonstriker')!.innerHTML = batCardHtml(nst, false);
  const pshipRr = inn.pshipB > 0 ? ` • ${(inn.pshipR / (inn.pshipB / 6)).toFixed(1)} RR` : '';
  document.getElementById('m-pship')!.textContent = `P'SHIP ${inn.pshipR} (${inn.pshipB})${pshipRr}`;
  document.getElementById('m-prev-over')!.textContent = inn.prevOver || '--';
  document.getElementById('m-last-wkt')!.textContent = inn.lastWkt || 'None';

  const econ = bw.balls > 0 ? (bw.runs / (bw.balls / 6)).toFixed(2) : '0.00';
  document.getElementById('m-bowler')!.innerHTML = `
    <div class="bwl-hdr-row">
      <span style="font-size:9px;font-weight:900;color:#c084fc;letter-spacing:0.5px;">🎳 BOWLING SPELL</span>
      <span class="badge b-bwl">BWL ${bw.bowl}</span>
    </div>
    <div class="bwl-main-row">
      <span style="font-weight:900;font-size:13px;color:#fff;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${bw.name}</span>
      <span class="bwl-fig">${bw.wkts}-${bw.runs} <small>(${fmtOv(bw.balls)})</small></span>
    </div>
    <div class="bwl-meta-row">
      <span>M ${bw.maidens} • ECON ${econ}</span>
      <span>${bw.dots.length ? bw.dots.join(' ') : 'READY'}</span>
    </div>
  `;

  // Center Column: Hero Banner
  const heroBox = document.getElementById('m-hero-box')!;
  const heroTitle = document.getElementById('m-hero-title')!;
  const heroSub = document.getElementById('m-hero-sub')!;
  heroBox.className = 'hero-banner ' + (Match.hero.cls || '');
  const hTxt = String(Match.hero.title || '');
  heroTitle.textContent = hTxt;
  heroTitle.classList.toggle('long', hTxt.length > 4);
  if (_lastHero !== `${inn.balls}:${hTxt}`) {
    _lastHero = `${inn.balls}:${hTxt}`;
    heroTitle.classList.remove('pop');
    void heroTitle.offsetWidth;
    heroTitle.classList.add('pop');
  }
  heroSub.textContent = Match.hero.sub || '';
  const lsEl = document.getElementById('m-last-shot')!;
  lsEl.textContent = Match.lastShot ? `${Match.lastShot.team} PLAYED ${Match.lastShot.shot}` : '';

  // Right Column Mode: Shots Grid vs AI Sim Box vs Wait
  const aiBat = isAiBatting();
  const showSim = !Match.online && (Match.aiOnly || (aiBat && (!Match.guessOn || Match.simView)));
  renderGuessBox(showSim);

  const grid = document.getElementById('m-shots-grid')!;
  const aiBox = document.getElementById('m-ai-box')!;
  const waitEl = document.getElementById('m-wait')!;
  const simToggle = document.getElementById('m-sim-toggle')!;
  const pickRow = document.getElementById('m-pick-row')!;

  if (!Match.online && aiBat && Match.guessOn && !Match.aiOnly) {
    simToggle.style.display = 'inline-flex';
    simToggle.textContent = Match.simView ? '🎳 GUESS MODE' : '⚡ SIM TOOLS';
  } else {
    simToggle.style.display = 'none';
  }

  if (showSim) {
    grid.style.display = 'none';
    waitEl.style.display = 'none';
    pickRow.style.display = simToggle.style.display === 'none' ? 'none' : 'flex';
    const goBtn = document.getElementById('m-pick-go')!;
    goBtn.style.display = 'none';
    aiBox.style.display = 'flex';
    document.getElementById('m-ai-title')!.textContent = `${batT.name.toUpperCase()} BATTING`;
    const projEl = document.getElementById('m-ai-proj')!;
    if (Match.isTest) {
      const leadStr = Match.innIdx === 3
        ? `Target ${chaseTarget()} • Need ${Math.max(0, chaseTarget() - inn.runs)}`
        : (Match.innIdx === 0 ? `Day ${testDay()}/5` : `Day ${testDay()}/5 • ${leadText(testLead(inn.batId))}`);
      projEl.textContent = `CRR ${crr} • ${leadStr}`;
    } else if (Match.innIdx === 1) {
      const tgt = Match.innings[0].runs + 1;
      const need = Math.max(0, tgt - inn.runs);
      const rem = Math.max(0, Match.maxOvers * 6 - inn.balls);
      const rrr = rem > 0 ? (need / (rem / 6)).toFixed(2) : '0.00';
      projEl.textContent = `Need ${need} off ${rem}b • RRR ${rrr} (CRR ${crr})`;
    } else {
      const proj = inn.balls > 0 ? Math.round((inn.runs / inn.balls) * (Match.maxOvers * 6)) : '--';
      projEl.textContent = `CRR ${crr} • Projected Score: ${proj}`;
    }
    const ov5Btn = document.getElementById('m-ai-5ov');
    if (ov5Btn) ov5Btn.style.display = (Match.isTest || Match.maxOvers >= 10) ? 'inline-flex' : 'none';
    const commEl = document.getElementById('m-ai-comm');
    if (commEl) {
      const logs = Match.commLog || [];
      commEl.innerHTML = logs.length
        ? logs.map((c: any) => {
            const cls = c.k === 'W' ? 'k-W' : c.k === '6' ? 'k-6' : c.k === '4' ? 'k-4' : c.k === '0' ? 'k-0' : 'k-run';
            return `<div class="ai-comm-row ${cls}"><span class="ai-comm-ov">${c.o}</span><span class="ai-comm-txt">${c.txt}</span><span class="ai-comm-sc">${c.sc}</span></div>`;
          }).join('')
        : '<div class="ai-comm-empty">Press 1 BALL, 1 OVER, 5 OV, or pick AUTOPLAY speed to watch live.</div>';
    }
  } else {
    aiBox.style.display = 'none';
    pickRow.style.display = 'flex';
    const role = pickRole();
    if (Match.online && !role) {
      grid.style.display = 'none';
      waitEl.style.display = 'flex';
      document.getElementById('m-pick-go')!.style.display = 'none';
    } else {
      waitEl.style.display = 'none';
      grid.style.display = 'grid';
      grid.innerHTML = Object.keys(SHOTS).map(k => {
        const s = SHOTS[k];
        const pr = calcShotProbs(k, st, bw);
        const outPct = (pr.pOut * 100).toFixed(1);
        const isHighRisk = pr.pOut >= 0.14;
        const pills = [0, 1, 2, 3, 4, 6]
          .filter(r => pr.cond[r] > 0.005)
          .map(r => `<span class="rs rs${r}"><i>${r}</i>${Math.round(pr.cond[r] * (1 - pr.pOut) * 100)}%</span>`)
          .join('');
        return `
          <button class="shot-card-btn" data-action="shot" data-shot="${k}">
            <div class="shot-top-row">
              <span class="shot-name-wrap">${s.icon} ${s.name} <span class="shot-key">${s.key}</span></span>
              <span class="shot-metrics">
                <span class="shot-stat">PWR <b>${pr.shotPwr}</b></span>
                <span class="shot-stat">RPB <b>${pr.rpb}</b></span>
                <span class="shot-out-pill ${isHighRisk ? 'high' : ''}">OUT ${outPct}%</span>
              </span>
            </div>
            <div class="runsplit">${pills}</div>
          </button>
        `;
      }).join('');
      renderPickPanel();
    }
  }

  // Test / Watch Innings Break / Stumps popup (auto-continues after 2.5s in Watch mode)
  if (Match.brk && !Match.brk.shown) {
    Match.brk.shown = true;
    const b = Match.brk;
    popCard('brk', b.title, b.sub, [{ label: b.btn, fn: () => { if (Match) Match.brk = null; } }]);
    if (b.autoMs && Match.aiOnly) {
      clearBrkAuto();
      BrkAutoTimer = setTimeout(() => {
        BrkAutoTimer = null;
        const layer = document.getElementById('popLayer');
        if (layer) { layer.classList.remove('modal'); layer.innerHTML = ''; }
        if (Match && !Match.done && Match.brk) {
          Match.brk = null;
          renderMatch();
          if (!Match.waitDecision) setAutoSpeed(LastAutoSpeed || 500);
        }
      }, b.autoMs);
    }
  }

  refreshMenu();
}

function simAiBall() {
  if (!Match || Match.done || Match.waitDecision) return;
  const inn = Match.innings[Match.innIdx];
  playBall(chooseAiShot(inn), null);
}

function simAiOver() {
  if (!Match || Match.done || Match.waitDecision) return;
  stopAutoSim();
  const startInn = Match.innIdx;
  const startBalls = Match.innings[startInn].balls;
  const remInOver = 6 - (startBalls % 6);
  for (let i = 0; i < remInOver; i++) {
    if (!Match || Match.done || Match.waitDecision || Match.innIdx !== startInn || Match.brk) break;
    playBall(chooseAiShot(Match.innings[Match.innIdx]), null);
  }
}

function simAiMultiOvers(n: number) {
  if (!Match || Match.done || Match.waitDecision) return;
  stopAutoSim();
  const startInn = Match.innIdx;
  const maxBalls = n * 6;
  for (let i = 0; i < maxBalls; i++) {
    if (!Match || Match.done || Match.waitDecision || Match.innIdx !== startInn || Match.brk) break;
    playBall(chooseAiShot(Match.innings[Match.innIdx]), null);
  }
}

function simAiInnings() {
  if (!Match || Match.done || Match.waitDecision) return;
  stopAutoSim();
  const startInn = Match.innIdx;
  let guard = 0;
  while (Match && !Match.done && !Match.waitDecision && Match.innIdx === startInn && guard < 3600) {
    if (Match.brk) Match.brk = null;
    playBall(chooseAiShot(Match.innings[Match.innIdx]), null);
    guard++;
  }
}

function clearBrkAuto() {
  if (BrkAutoTimer) {
    clearTimeout(BrkAutoTimer);
    BrkAutoTimer = null;
  }
}

function stopAutoSim() {
  clearBrkAuto();
  if (AutoTimer) {
    clearInterval(AutoTimer);
    AutoTimer = null;
  }
  document.querySelectorAll('.seg-btn[data-spd]').forEach(b => {
    b.classList.toggle('active', (b as HTMLElement).dataset.spd === '0');
  });
}

function setAutoSpeed(ms: number) {
  stopAutoSim();
  if (ms > 0) LastAutoSpeed = ms;
  document.querySelectorAll('.seg-btn[data-spd]').forEach(b => {
    b.classList.toggle('active', (b as HTMLElement).dataset.spd === String(ms));
  });
  if (ms > 0) {
    AutoTimer = setInterval(() => {
      if (!Match || Match.done || Match.waitDecision || Match.brk) {
        stopAutoSim();
        return;
      }
      if (!Match.aiOnly && !isAiBatting()) {
        stopAutoSim();
        return;
      }
      simAiBall();
    }, ms);
  }
}

/* ==========================================================================
   TV BROADCAST SCORECARD MODAL (2-INNINGS & 4-INNINGS SUPPORT)
   ========================================================================== */
function openLiveScorecard() {
  if (!Match) return;
  const played = Match.innings.slice(0, Match.innIdx + 1);
  const inn = Match.innings[Match.innIdx];
  const batShort = TEAMS[inn.batId].short;
  const crr = inn.balls > 0 ? (inn.runs / (inn.balls / 6)).toFixed(2) : '0.00';
  let statusLine = `${ORD[Match.innIdx]} INN • ${batShort} ${inn.runs}/${inn.wkts} (${fmtOv(inn.balls)} ov, CRR ${crr})`;
  if (Match.isTest) {
    if (Match.innIdx === 3) {
      statusLine = `TEST DAY ${testDay()}/5 • ${batShort} NEED ${Math.max(0, chaseTarget() - inn.runs)} RUNS`;
    } else if (Match.innIdx > 0) {
      statusLine = `TEST DAY ${testDay()}/5 • ${batShort} ${leadText(testLead(inn.batId))}`;
    } else {
      statusLine = `TEST DAY ${testDay()}/5 • ${batShort} ${inn.runs}/${inn.wkts} (${fmtOv(inn.balls)} OV)`;
    }
  } else if (Match.innIdx === 1) {
    const tgt = Match.innings[0].runs + 1;
    const need = Math.max(0, tgt - inn.runs);
    const rem = Math.max(0, Match.maxOvers * 6 - inn.balls);
    const rrr = rem > 0 ? (need / (rem / 6)).toFixed(2) : '0.00';
    statusLine = `${batShort} NEED ${need} OFF ${rem} BALLS (RRR ${rrr})`;
  }
  const rec = {
    t1Id: Match.p1, t2Id: Match.p2,
    t1Short: TEAMS[Match.p1].short, t2Short: TEAMS[Match.p2].short,
    format: Match.fmt, winnerId: null,
    isLive: !Match.done,
    activeInnIdx: Match.innIdx,
    strikerIdx: inn.striker,
    nonStrikerIdx: inn.nonStriker,
    bowlerIdx: inn.curBowler,
    resultText: statusLine,
    fullResultText: statusLine,
    endStatus: 'neutral',
    potm: `P'ship ${inn.pshipR} (${inn.pshipB})`,
    innings: played
  };
  openScorecard(rec, false);
}

function openScorecard(rec: any, showRematch = false) {
  ScRecord = rec;
  ScInn = rec.isLive ? rec.innings.length - 1 : Math.min(rec.innings.length - 1, rec.innings.length > 1 ? rec.innings.length - 1 : 0);

  for (let i = 0; i < 4; i++) {
    const b = document.getElementById(`sc-btn-${i}`);
    if (b) {
      b.style.display = i < rec.innings.length ? 'inline-flex' : 'none';
      if (i < rec.innings.length) {
        const inn = rec.innings[i];
        const liveStar = rec.isLive && i === rec.activeInnIdx ? '*' : '';
        b.innerHTML = `${ORD[i]} • ${TEAMS[inn.batId].short} <span class="sc-ip-sc">${inn.runs}/${inn.wkts}${inn.declared ? 'd' : ''}${liveStar}</span>`;
      }
    }
  }

  const hdr = document.getElementById('sc-hdr');
  if (hdr) hdr.textContent = `📊 ${rec.t1Short} vs ${rec.t2Short} • ${rec.format}`;

  const banner = document.getElementById('sc-win-banner')!;
  const pillText = rec.endStatus === 'win'
    ? 'WON'
    : rec.endStatus === 'lose'
      ? 'LOST'
      : (rec.winnerId ? 'RESULT' : (rec.isLive ? 'LIVE' : 'DRAWN'));
  banner.className = `sc-status-bar st-${rec.endStatus || 'neutral'}`;
  banner.innerHTML = `
    <div style="display:flex;align-items:center;gap:8px;min-width:0;flex:1;">
      <span class="tv-status-pill">${pillText}</span>
      <div class="tv-headline">${rec.fullResultText || rec.resultText}</div>
    </div>
    <div class="tv-potm-pill">${rec.isLive ? `🤝 ${rec.potm}` : `⭐ POTM: ${rec.potm}`}</div>
  `;

  const footer = document.getElementById('sc-footer-actions')!;
  footer.innerHTML = (showRematch && rec.rematchCfg && !rec.isCup)
    ? `<button class="btn btn-green btn-sm" data-action="rematch">🔁 REMATCH</button><button class="btn btn-dark btn-sm" data-action="close-modal" data-modal="modal-scorecard">✖ CLOSE</button>`
    : `<button class="btn btn-dark btn-sm" data-action="close-modal" data-modal="modal-scorecard">✖ CLOSE</button>`;

  renderScorecardTab(ScInn);
  openModal('modal-scorecard');
}

function renderScorecardTab(idx: number) {
  if (!ScRecord || !ScRecord.innings[idx]) return;
  ScInn = idx;
  for (let i = 0; i < 4; i++) {
    const b = document.getElementById(`sc-btn-${i}`);
    if (b) b.className = `sc-inn-pill${i === idx ? ' on' : ''}`;
  }

  const inn = ScRecord.innings[idx];
  const batTeam = TEAMS[inn.batId];
  const bowlTeam = TEAMS[inn.bowlId];
  const crr = inn.balls > 0 ? (inn.runs / (inn.balls / 6)).toFixed(2) : '0.00';
  const totFours = inn.batting.reduce((s: number, b: any) => s + (b.fours || 0), 0);
  const totSixes = inn.batting.reduce((s: number, b: any) => s + (b.sixes || 0), 0);
  const bdryRuns = totFours * 4 + totSixes * 6;
  const bdryPct = inn.runs > 0 ? Math.round((bdryRuns / inn.runs) * 100) : 0;
  const isCurLiveInn = !!(ScRecord.isLive && idx === (ScRecord.activeInnIdx ?? -1));

  const batHdr = document.getElementById('sc-bat-hdr');
  if (batHdr) batHdr.innerHTML = `<span style="display:flex;align-items:center;gap:6px;">${shieldSVG(batTeam.id, 18)} ${batTeam.name.toUpperCase()} BATTING</span><span>${inn.runs}/${inn.wkts}${inn.declared ? 'd' : ''} (${fmtOv(inn.balls)} ov)</span>`;
  const bowlHdr = document.getElementById('sc-bowl-hdr');
  if (bowlHdr) bowlHdr.innerHTML = `<span style="display:flex;align-items:center;gap:6px;">${shieldSVG(bowlTeam.id, 18)} ${bowlTeam.name.toUpperCase()} BOWLING</span><span>CRR ${crr}</span>`;
  const batFoot = document.getElementById('sc-bat-foot');
  if (batFoot) batFoot.innerHTML = `<span>TOTAL: <b>${inn.runs}/${inn.wkts}${inn.declared ? 'd' : ''}</b> (${fmtOv(inn.balls)} ov, RR ${crr})</span><span>4s: ${totFours} • 6s: ${totSixes} (${bdryPct}% bdry)</span>`;

  const batted: { b: any; i: number }[] = [];
  const yetToBat: any[] = [];
  inn.batting.forEach((b: any, i: number) => {
    if (b.balls > 0 || b.runs > 0 || b.out || b.status === 'not out') batted.push({ b, i });
    else yetToBat.push(b);
  });

  const batEl = document.getElementById('sc-bat')!;
  batEl.innerHTML = batted.map(({ b, i }) => {
    const sr = b.balls > 0 ? ((b.runs / b.balls) * 100).toFixed(1) : '0.0';
    const isNotOut = !b.out && b.status === 'not out';
    const isStriker = isCurLiveInn && i === ScRecord.strikerIdx;
    const isMilestone = b.runs >= 50;
    return `<tr class="${isNotOut ? 'row-notout' : ''}">
      <td style="font-weight:800;color:${b.out ? '#cbd5e1' : '#fff'};">${b.name}${isStriker ? ' 🏏' : (isNotOut ? ' *' : '')}</td>
      <td class="${isNotOut ? 'sc-notout' : ''}" style="color:#94a3b8;font-size:10px;">${isStriker ? 'batting' : b.status}</td>
      <td class="num">${isMilestone ? `<span class="sc-milestone">${b.runs}</span>` : `<b style="color:${b.runs > 0 ? '#34d399' : '#94a3b8'};">${b.runs}</b>`}</td>
      <td class="num">${b.balls}</td><td class="num">${b.fours}</td><td class="num">${b.sixes}</td><td class="num">${sr}</td>
    </tr>`;
  }).join('');

  const yetEl = document.getElementById('sc-yet-bat');
  if (yetEl) {
    if (yetToBat.length) {
      yetEl.style.display = 'block';
      yetEl.innerHTML = `<b>${isCurLiveInn ? 'YET TO BAT:' : 'DID NOT BAT:'}</b> ${yetToBat.map(x => x.name).join(', ')}`;
    } else {
      yetEl.style.display = 'none';
    }
  }

  const bowlEl = document.getElementById('sc-bowl')!;
  const indexedBowlers = inn.bowlers.map((bw: any, i: number) => ({ bw, i }));
  const usedBowlers = indexedBowlers.filter((x: any) => x.bw.balls > 0 || (isCurLiveInn && x.i === ScRecord.bowlerIdx));
  bowlEl.innerHTML = (usedBowlers.length ? usedBowlers : indexedBowlers.slice(0, 5)).map(({ bw, i }: any) => {
    const econ = bw.balls > 0 ? (bw.runs / (bw.balls / 6)).toFixed(2) : '0.00';
    const isActiveBwl = isCurLiveInn && i === ScRecord.bowlerIdx;
    return `<tr class="${isActiveBwl ? 'row-notout' : ''}">
      <td style="font-weight:800;color:#fff;">${bw.name}${isActiveBwl ? ' 🎳' : ''}</td>
      <td class="num">${fmtOv(bw.balls)}</td><td class="num">${bw.maidens}</td><td class="num">${bw.runs}</td>
      <td class="num">${bw.wkts >= 3 ? `<span class="sc-wkt-badge">${bw.wkts}</span>` : `<b style="color:${bw.wkts > 0 ? '#fbbf24' : '#94a3b8'};">${bw.wkts}</b>`}</td>
      <td class="num">${bw.dotBalls ?? 0}</td>
      <td class="num">${econ}</td>
    </tr>`;
  }).join('');

  const potmEl = document.getElementById('sc-potm')!;
  const fowChips = inn.fow && inn.fow.length
    ? inn.fow.map((w: string) => `<span class="sc-fow-chip">${w}</span>`).join('')
    : '<span style="font-size:10px;color:#64748b;">No wickets fell in this innings</span>';
  potmEl.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;">
      <span style="font-size:10px;font-weight:900;color:#fbbf24;letter-spacing:0.5px;">FALL OF WICKETS</span>
      <span style="font-size:9.5px;font-weight:800;color:#94a3b8;">${inn.wkts} WKT${inn.wkts === 1 ? '' : 'S'} FELL</span>
    </div>
    <div class="sc-fow-chips">${fowChips}</div>
  `;
}

/* ==========================================================================
   DUAL TOURNAMENTS: T20 WORLD CUP 2026 & WORLD TEST CHAMPIONSHIP 2026
   ========================================================================== */
type CupMode = 'T20' | 'WTC';

const Cup = {
  mode: 'T20' as CupMode,
  keys: { T20: 'wc26_cup_t20', WTC: 'wc26_cup_wtc' },
  data: { T20: null as any, WTC: null as any },
  tab: 'hub',
  squadTeam: 'PAK',
  squadSel: null as number | null,
  live: null as any,
  tm: null as any,
  simTm: null as any,

  s(targetMode?: CupMode) { return this.data[targetMode || this.mode]; },
  setS(val: any, targetMode?: CupMode) { this.data[targetMode || this.mode] = val; },

  ensureState(S: any) {
    if (!S) return S;
    if (!S.pState) S.pState = {};
    return S;
  },

  getPState(S: any, pid: string): CupPlayerState {
    this.ensureState(S);
    if (!S.pState[pid]) {
      S.pState[pid] = { form: 0, inj: 0, injReason: '', batBoost: 0, bowlBoost: 0, pwrBoost: 0, lastTxt: '' };
    }
    return S.pState[pid];
  },

  getPlayerEffective(p: Player, _mode: CupMode, S: any) {
    const pst = this.getPState(S, p.id);
    const bat75 = Math.max(10, Math.round(p.bat * 0.75));
    const bowl75 = Math.max(10, Math.round(p.bowl * 0.75));
    const pwr75 = Math.max(10, Math.round(p.pwr * 0.75));
    const formMod = pst.form * 3;
    return {
      ...p,
      bat75,
      bowl75,
      pwr75,
      bat: Math.max(10, Math.min(99, bat75 + pst.batBoost + formMod)),
      bowl: Math.max(10, Math.min(99, bowl75 + pst.bowlBoost + formMod)),
      pwr: Math.max(10, Math.min(99, pwr75 + pst.pwrBoost + formMod)),
      pst
    };
  },

  getMatchXI(tid: string, mode: CupMode, autoSubInj = true, SArg?: any) {
    const S = SArg || this.s(mode);
    const fmtKey: 'T20' | 'TEST' = mode === 'WTC' ? 'TEST' : 'T20';
    const roster = getRoster(tid, fmtKey);
    if (!S) return roster.slice(0, 11).map(p => ({ ...p, bat: Math.max(10, Math.round(p.bat * 0.75)), bowl: Math.max(10, Math.round(p.bowl * 0.75)), pwr: Math.max(10, Math.round(p.pwr * 0.75)) }));
    const xi = roster.slice(0, 11);
    const bench = roster.slice(11);
    if (autoSubInj) {
      const roleCompat = (r: PlayerRole) => (r === 'OPN' || r === 'MID') ? ['OPN', 'MID', 'AR'] : (r === 'AR' ? ['AR', 'MID', 'BWL'] : ['BWL', 'STK', 'AR']);
      for (let i = 0; i < xi.length; i++) {
        if (this.getPState(S, xi[i].id).inj <= 0) continue;
        const compat = roleCompat(xi[i].role);
        let bestJ = -1, bestScore = -999;
        for (let j = 0; j < bench.length; j++) {
          const cp = this.getPState(S, bench[j].id);
          if (cp.inj > 0) continue;
          const eff = this.getPlayerEffective(bench[j], mode, S);
          const fit = compat.includes(bench[j].role) ? 40 : 0;
          const sc = fit + (i < 5 ? eff.bat : eff.bowl);
          if (sc > bestScore) { bestScore = sc; bestJ = j; }
        }
        if (bestJ >= 0) {
          const tmp = xi[i];
          xi[i] = bench[bestJ];
          bench[bestJ] = tmp;
        }
      }
    }
    return xi.map(p => this.getPlayerEffective(p, mode, S));
  },

  load() {
    try {
      const rT20 = localStorage.getItem(this.keys.T20);
      if (rT20) this.data.T20 = this.ensureState(JSON.parse(rT20));
    } catch { /* ignore */ }
    try {
      const rWtc = localStorage.getItem(this.keys.WTC);
      if (rWtc) this.data.WTC = this.ensureState(JSON.parse(rWtc));
    } catch { /* ignore */ }

    const wn = OfflineStore.readWindowName();
    if (!this.data.T20 && wn && wn.cup) this.data.T20 = this.ensureState(wn.cup);
    if (!this.data.WTC && wn && wn.wtc) this.data.WTC = this.ensureState(wn.wtc);
    if (!this.data.T20 && window.__BAKED_SAVE__ && window.__BAKED_SAVE__.cup) this.data.T20 = this.ensureState(window.__BAKED_SAVE__.cup);
    if (!this.data.WTC && window.__BAKED_SAVE__ && window.__BAKED_SAVE__.wtc) this.data.WTC = this.ensureState(window.__BAKED_SAVE__.wtc);
  },

  save(targetMode?: CupMode) {
    const m = targetMode || this.mode;
    const S = this.data[m];
    try {
      if (S) localStorage.setItem(this.keys[m], JSON.stringify(S));
      else localStorage.removeItem(this.keys[m]);
    } catch { /* ignore */ }
    saveState(true);
  },

  setMode(m: CupMode) {
    this.stop();
    this.mode = m;
    this.tab = 'hub';
    const S = this.s(m);
    this.squadTeam = S?.me || AppState.p1Team;
    this.squadSel = null;
    this.render();
  },

  start(me: string, modeArg?: CupMode) {
    const m = modeArg || this.mode;
    this.stop();
    this.squadTeam = me;
    this.squadSel = null;
    const teams = [...TEAM_IDS];
    const tb: Record<string, any> = {};
    teams.forEach(id => {
      tb[id] = { p: 0, w: 0, l: 0, t: 0, d: 0, pts: 0, rf: 0, of: 0, ra: 0, oa: 0, wf: 0, wl: 0, f: [] };
    });

    const fx: any[] = [];
    if (m === 'T20') {
      // Single round-robin across all 12 ICC nations (66 league matches, 11 per team)
      const pairs: [string, string][] = [];
      for (let i = 0; i < teams.length; i++) {
        for (let j = i + 1; j < teams.length; j++) pairs.push([teams[i], teams[j]]);
      }
      // Shuffle & space fixtures nicely
      for (let i = pairs.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [pairs[i], pairs[j]] = [pairs[j], pairs[i]];
      }
      pairs.forEach(([a, b], idx) => {
        fx.push({ n: idx + 1, a, b, stg: 'LEAGUE' });
      });
    } else {
      // World Test Championship: balanced 6-Test cycle per nation (36 league matches)
      // Cyclic graph with offsets 1, 2, 3 gives 36 distinct fixtures, 6 per team!
      const list = [...teams];
      for (let i = list.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [list[i], list[j]] = [list[j], list[i]];
      }
      const pairs: [string, string][] = [];
      [1, 2, 3].forEach(off => {
        for (let i = 0; i < list.length; i++) {
          const a = list[i], b = list[(i + off) % list.length];
          if (i < (i + off) % list.length || off === 6) pairs.push([a, b]);
          else pairs.push([b, a]);
        }
      });
      // Deduplicate in case any symmetric edge
      const seen = new Set<string>();
      const uniq: [string, string][] = [];
      pairs.forEach(([a, b]) => {
        const key = a < b ? `${a}-${b}` : `${b}-${a}`;
        if (!seen.has(key)) { seen.add(key); uniq.push([a, b]); }
      });
      for (let i = uniq.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [uniq[i], uniq[j]] = [uniq[j], uniq[i]];
      }
      uniq.forEach(([a, b], idx) => {
        fx.push({ n: idx + 1, a, b, stg: 'TEST CYCLE' });
      });
    }

    const S = {
      mode: m,
      me,
      tb,
      fx,
      po: [] as any[],
      bat: {} as Record<string, any>,
      bowl: {} as Record<string, any>,
      log: [] as any[],
      champ: null as string | null,
      pState: {} as Record<string, CupPlayerState>
    };
    this.setS(S, m);
    this.tab = 'hub';
    this.save(m);
    this.render();
  },

  cur() {
    const S = this.s();
    if (!S || S.champ) return null;
    return S.fx.find((m: any) => !m.res) || S.po.find((m: any) => !m.res) || null;
  },

  rows(targetMode?: CupMode) {
    const m = targetMode || this.mode;
    const S = this.s(m);
    if (!S) return [];
    if (m === 'WTC') {
      return Object.entries(S.tb).map(([id, r]: [string, any]) => {
        const pct = r.p > 0 ? (r.pts / (r.p * 12)) * 100 : 0;
        const batAvg = r.rf / Math.max(1, r.wl);
        const bowlAvg = r.ra / Math.max(1, r.wf);
        const rq = bowlAvg > 0 ? batAvg / bowlAvg : batAvg;
        return { id, ...r, pct, rq };
      }).sort((a, b) => (b.pct - a.pct) || (b.pts - a.pts) || (b.w - a.w) || (b.rq - a.rq));
    }
    return Object.entries(S.tb).map(([id, r]: [string, any]) => ({
      id, ...r,
      nrr: (r.of ? r.rf / (r.of / 6) : 0) - (r.oa ? r.ra / (r.oa / 6) : 0)
    })).sort((a, b) => (b.pts - a.pts) || (b.nrr - a.nrr) || (b.w - a.w));
  },

  /* ---------- T20 BALL-BY-BALL TOURNAMENT SIM ---------- */
  simT20Inn(batId: string, bowlId: string, target: number | null) {
    const S = this.s('T20');
    const batXI = this.getMatchXI(batId, 'T20', true, S).map((p: any) => ({ ...p, r: 0, b: 0, f: 0, s: 0, out: 'not out', eye: 10 }));
    const bowlXI = this.getMatchXI(bowlId, 'T20', true, S).slice(5, 11).reverse().map((p: any) => ({ ...p, b: 0, m: 0, overR: 0, r: 0, w: 0, dots: 0 }));
    let runs = 0, wk = 0, balls = 0, str = 0, nst = 1, nextB = 2, bi = 0;
    const fow: string[] = [];
    const ev: any[] = [];
    const maxB = 120;
    while (balls < maxB && wk < 10 && (target === null || runs < target)) {
      const btr = batXI[str], bwl = bowlXI[bi];
      const rem = maxB - balls;
      const req = target !== null ? ((target - runs) / Math.max(1, rem / 6)) : 8.5;
      const isTail = (btr?.bat ?? 50) < 48;
      let shot = 'PUSH';
      const rnd = Math.random();
      if (isTail && rem > 6 && req < 14) shot = rnd < 0.6 ? 'PUSH' : (rnd < 0.85 ? 'STOP' : 'SMASH');
      else if (wk >= 8 && req < 9) shot = rnd < 0.65 ? 'PUSH' : 'STOP';
      else if (req > 11 || balls >= 96) shot = isTail ? (rnd < 0.35 ? 'LOFT' : (rnd < 0.72 ? 'SMASH' : 'PUSH')) : (rnd < 0.45 ? 'LOFT' : (rnd < 0.85 ? 'SMASH' : 'PUSH'));
      else shot = rnd < 0.45 ? 'PUSH' : (rnd < 0.74 ? 'SMASH' : (rnd < 0.90 ? 'LOFT' : 'STOP'));

      const pr = calcShotProbs(shot, { ...btr, eyeIn: btr.eye }, bwl);
      const ranges = rollRanges(pr);
      const roll = Math.floor(Math.random() * 10000) + 1;
      const hit = ranges.find(x => roll >= x.lo && roll <= x.hi)!;
      balls++; btr.b++; bwl.b++;
      const snap = {
        batId, bowlId, tgt: target,
        crr: balls > 0 ? (runs / (balls / 6)).toFixed(2) : '0.00',
        bat1: `${batXI[str]?.name || ''} ${batXI[str]?.r ?? 0}(${batXI[str]?.b ?? 0})*`,
        bat2: `${batXI[nst]?.name || ''} ${batXI[nst]?.r ?? 0}(${batXI[nst]?.b ?? 0})`,
        bwl: `${bwl.name} ${bwl.w}-${bwl.r} (${fmtOv(bwl.b)})`
      };
      if (hit.k === 'W') {
        wk++; bwl.w++; bwl.dots++;
        btr.out = `b ${bwl.name.split(' ').pop()}`;
        fow.push(`${runs}-${wk} (${btr.name})`);
        ev.push({ ...snap, o: fmtOv(balls), k: 'W', tx: `<b>${btr.name}</b> OUT (${btr.r} off ${btr.b}) — b ${bwl.name}`, sc: `${runs}/${wk}` });
        if (wk < 10 && nextB < 11) str = nextB++;
      } else {
        const r = hit.k as number;
        runs += r; btr.r += r; bwl.r += r; bwl.overR += r;
        if (r === 4) btr.f++;
        if (r === 6) btr.s++;
        if (r === 0) bwl.dots++;
        btr.eye = Math.max(0, Math.min(100, btr.eye + LIMITED_SHOTS[shot].eye));
        const tx = (r === 4 || r === 6)
          ? `<b>${btr.name}</b> ${r === 6 ? 'SIX!' : 'FOUR!'} off ${bwl.name}`
          : `${btr.name} ${r === 0 ? 'dot ball' : r + ' run(s)'}`;
        ev.push({ ...snap, bat1: `${btr.name} ${btr.r}(${btr.b})*`, o: fmtOv(balls), k: String(r), tx, sc: `${runs}/${wk}` });
        if (r % 2 === 1) { const tmp = str; str = nst; nst = tmp; }
      }
      if (balls % 6 === 0) {
        if (bwl.overR === 0) bwl.m++;
        bwl.overR = 0;
        const tmp = str; str = nst; nst = tmp;
        for (let i = 0; i < bowlXI.length; i++) {
          const c = (bi + 1 + i) % bowlXI.length;
          if (c !== bi && bowlXI[c].b < 24) { bi = c; break; }
        }
      }
    }
    return {
      id: batId, runs, wk, balls,
      bat: batXI.map(b => ({ id: b.id, name: b.name, r: b.r, b: b.b, f: b.f, s: b.s, out: b.out })),
      bowl: bowlXI.filter(bw => bw.b > 0).map(bw => ({ id: bw.id, name: bw.name, b: bw.b, m: bw.m, r: bw.r, w: bw.w, dots: bw.dots })),
      fow, ev
    };
  },

  simT20(m: any) {
    const batFirst = Math.random() < 0.5 ? m.a : m.b;
    const bowlFirst = batFirst === m.a ? m.b : m.a;
    const i1 = this.simT20Inn(batFirst, bowlFirst, null);
    const i2 = this.simT20Inn(bowlFirst, batFirst, i1.runs + 1);
    let w: string | null = null;
    let txt = 'Match Tied';
    if (i2.runs > i1.runs) {
      w = bowlFirst;
      const wl = 10 - i2.wk;
      txt = `${TEAMS[bowlFirst].short} won by ${wl} wkt${wl === 1 ? '' : 's'}`;
    } else if (i1.runs > i2.runs) {
      w = batFirst;
      const rm = i1.runs - i2.runs;
      txt = `${TEAMS[batFirst].short} won by ${rm} run${rm === 1 ? '' : 's'}`;
    } else {
      const tieWinner = Math.random() < 0.5 ? batFirst : bowlFirst;
      w = tieWinner;
      txt = `${TEAMS[tieWinner].short} won Super Over`;
    }
    let potm = 'Team Effort', best = -1;
    [i1, i2].forEach(inn => {
      inn.bat.forEach(b => { const p = b.r * 1.2 + b.s * 3 + b.f * 1.5; if (p > best) { best = p; potm = `${b.name} (${b.r})`; } });
      inn.bowl.forEach(bw => { const p = bw.w * 26 - bw.r * 0.4; if (p > best) { best = p; potm = `${bw.name} (${bw.w}/${bw.r})`; } });
    });
    return { w, txt, potm, inn: [i1, i2] };
  },

  /* ---------- WTC 5-DAY TEST BALL-BY-BALL TOURNAMENT SIM ---------- */
  simTestInn(batId: string, bowlId: string, target: number | null, maxMatchBallsLeft: number, decLeadTarget: number | null) {
    const prevSHOTS = SHOTS, prevMODEL = SHOT_MODEL;
    SHOTS = TEST_SHOTS; SHOT_MODEL = TEST_SHOT_MODEL;
    const S = this.s('WTC');
    const batXI = this.getMatchXI(batId, 'WTC', true, S).map((p: any) => ({ ...p, r: 0, b: 0, f: 0, s: 0, out: 'not out', eye: 10 }));
    const bowlXI = this.getMatchXI(bowlId, 'WTC', true, S).slice(5, 11).reverse().map((p: any) => ({ ...p, b: 0, m: 0, overR: 0, r: 0, w: 0, dots: 0 }));
    let runs = 0, wk = 0, balls = 0, str = 0, nst = 1, nextB = 2, bi = 0, declared = false;
    const fow: string[] = [];
    const ev: any[] = [];
    while (balls < maxMatchBallsLeft && wk < 10 && (target === null || runs < target)) {
      if (decLeadTarget !== null && balls % 6 === 0 && (maxMatchBallsLeft - balls) >= 210 && runs >= decLeadTarget && Math.random() < 0.35) {
        declared = true;
        ev.push({ batId, bowlId, tgt: target, o: fmtOv(balls), k: 'B', tx: `<b>${TEAMS[batId].short} DECLARED</b> at ${runs}/${wk}`, sc: `${runs}/${wk}d` });
        break;
      }
      const btr = batXI[str], bwl = bowlXI[bi];
      const isTail = (btr?.bat ?? 50) < 50;
      const settleBonus = Math.min(0.14, Math.max(0, ((btr?.eye ?? 10) - 10) * 0.002));
      const rnd = Math.random();
      // Lock Test AI shots exclusively to STOP and PUSH (never reckless DRIVE / ADVANCE)
      let shot = 'PUSH';
      if (target !== null) {
        const rrr = (target - runs) / Math.max(1, (maxMatchBallsLeft - balls) / 6);
        shot = rrr > 2.6 && wk < 7 && !isTail
          ? (rnd < 0.72 ? 'PUSH' : 'STOP')
          : (rnd < (isTail ? 0.30 : 0.56) ? 'PUSH' : 'STOP');
      } else if (isTail) {
        shot = rnd < 0.72 ? 'STOP' : 'PUSH';
      } else {
        shot = rnd < (0.48 + settleBonus) ? 'PUSH' : 'STOP';
      }
      const pr = calcShotProbs(shot, { ...btr, eyeIn: btr.eye }, bwl);
      const ranges = rollRanges(pr);
      const roll = Math.floor(Math.random() * 10000) + 1;
      const hit = ranges.find(x => roll >= x.lo && roll <= x.hi)!;
      balls++; btr.b++; bwl.b++;
      const snap = {
        batId, bowlId, tgt: target,
        crr: balls > 0 ? (runs / (balls / 6)).toFixed(2) : '0.00',
        bat1: `${btr.name} ${btr.r}(${btr.b})*`,
        bat2: `${batXI[nst]?.name || ''} ${batXI[nst]?.r ?? 0}(${batXI[nst]?.b ?? 0})`,
        bwl: `${bwl.name} ${bwl.w}-${bwl.r} (${fmtOv(bwl.b)})`
      };
      if (hit.k === 'W') {
        wk++; bwl.w++; bwl.dots++;
        btr.out = `b ${bwl.name.split(' ').pop()}`;
        fow.push(`${runs}-${wk} (${btr.name})`);
        ev.push({ ...snap, o: fmtOv(balls), k: 'W', tx: `<b>${btr.name}</b> OUT (${btr.r} off ${btr.b}) — b ${bwl.name}`, sc: `${runs}/${wk}` });
        if (wk < 10 && nextB < 11) str = nextB++;
      } else {
        const r = hit.k as number;
        runs += r; btr.r += r; bwl.r += r; bwl.overR += r;
        if (r === 4) btr.f++;
        if (r === 6) btr.s++;
        if (r === 0) bwl.dots++;
        btr.eye = Math.max(0, Math.min(100, btr.eye + TEST_SHOTS[shot].eye));
        const tx = (r === 4 || r === 6)
          ? `<b>${btr.name}</b> ${r === 6 ? 'SIX!' : 'FOUR!'} off ${bwl.name}`
          : `${btr.name} ${r === 0 ? 'defends solidly' : r + ' run(s)'}`;
        ev.push({ ...snap, bat1: `${btr.name} ${btr.r}(${btr.b})*`, o: fmtOv(balls), k: String(r), tx, sc: `${runs}/${wk}` });
        if (r % 2 === 1) { const tmp = str; str = nst; nst = tmp; }
      }
      if (balls % 6 === 0) {
        if (bwl.overR === 0) bwl.m++;
        bwl.overR = 0;
        const tmp = str; str = nst; nst = tmp;
        bi = (bi + 1) % bowlXI.length;
      }
    }
    SHOTS = prevSHOTS; SHOT_MODEL = prevMODEL;
    return {
      id: batId, runs, wk, balls, declared,
      bat: batXI.map(b => ({ id: b.id, name: b.name, r: b.r, b: b.b, f: b.f, s: b.s, out: b.out })),
      bowl: bowlXI.filter(bw => bw.b > 0).map(bw => ({ id: bw.id, name: bw.name, b: bw.b, m: bw.m, r: bw.r, w: bw.w, dots: bw.dots })),
      fow, ev
    };
  },

  simTest(m: any) {
    const batA = Math.random() < 0.5 ? m.a : m.b;
    const batB = batA === m.a ? m.b : m.a;
    let left = TEST_TOTAL;
    const inns: any[] = [];

    const i1 = this.simTestInn(batA, batB, null, left, 435);
    inns.push(i1); left -= i1.balls;
    if (left <= 0) return this._finishSimTest(inns, batA, batB);

    const i2 = this.simTestInn(batB, batA, null, left, i1.runs + 210);
    inns.push(i2); left -= i2.balls;
    if (left <= 0) return this._finishSimTest(inns, batA, batB);

    const followOn = (i1.runs - i2.runs >= 200) && left >= 720 && Math.random() < 0.65;
    const bat3 = followOn ? batB : batA;
    const bowl3 = followOn ? batA : batB;
    const oppTotAfter2 = followOn ? i1.runs : i2.runs;
    const ownTotAfter2 = followOn ? i2.runs : i1.runs;
    const estLeftOv3 = Math.max(35, (left - 300) / 6);
    const cushion3 = Math.max(265, Math.min(390, Math.round(estLeftOv3 * 3.6 + 60)));
    const decTarget3 = Math.max(240, (oppTotAfter2 - ownTotAfter2) + cushion3);

    const i3 = this.simTestInn(bat3, bowl3, null, left, decTarget3);
    inns.push(i3); left -= i3.balls;

    const tot3A = inns.filter(x => x.id === batA).reduce((s, x) => s + x.runs, 0);
    const tot3B = inns.filter(x => x.id === batB).reduce((s, x) => s + x.runs, 0);
    if (followOn && tot3B < tot3A) {
      return this._finishSimTest(inns, batA, batB, `${TEAMS[batA].short} won by an innings & ${tot3A - tot3B} runs`, batA);
    }
    if (!followOn && tot3A < tot3B) {
      return this._finishSimTest(inns, batA, batB, `${TEAMS[batB].short} won by an innings & ${tot3B - tot3A} runs`, batB);
    }
    if (left <= 0) return this._finishSimTest(inns, batA, batB);

    const bat4 = bowl3, bowl4 = bat3;
    const target4 = (bat4 === batA ? (tot3B - tot3A) : (tot3A - tot3B)) + 1;
    const i4 = this.simTestInn(bat4, bowl4, target4, left, null);
    inns.push(i4);

    if (i4.runs >= target4) {
      const wl = 10 - i4.wk;
      return this._finishSimTest(inns, batA, batB, `${TEAMS[bat4].short} won by ${wl} wkt${wl === 1 ? '' : 's'}`, bat4);
    }
    if (i4.wk >= 10) {
      if (i4.runs === target4 - 1) return this._finishSimTest(inns, batA, batB, 'Test Tied!', null);
      const rm = target4 - 1 - i4.runs;
      return this._finishSimTest(inns, batA, batB, `${TEAMS[bowl4].short} won by ${rm} run${rm === 1 ? '' : 's'}`, bowl4);
    }
    return this._finishSimTest(inns, batA, batB, 'Match Drawn', null);
  },

  _finishSimTest(inns: any[], _a: string, _b: string, forcedTxt?: string, forcedWin?: string | null) {
    let potm = 'Team Effort', best = -1;
    inns.forEach(inn => {
      inn.bat.forEach((b: any) => { const p = b.r * 1.1 + b.s * 2 + b.f; if (p > best) { best = p; potm = `${b.name} (${b.r})`; } });
      inn.bowl.forEach((bw: any) => { const p = bw.w * 24 - bw.r * 0.25; if (p > best) { best = p; potm = `${bw.name} (${bw.w}/${bw.r})`; } });
    });
    return {
      w: forcedWin === undefined ? null : forcedWin,
      txt: forcedTxt || 'Match Drawn',
      potm,
      inn: inns
    };
  },

  sim(m: any, targetMode?: CupMode) {
    const mode = targetMode || this.mode;
    return mode === 'WTC' ? this.simTest(m) : this.simT20(m);
  },

  apply(m: any, r: any, targetMode?: CupMode) {
    const mode = targetMode || this.mode;
    const S = this.s(mode);
    if (!S) return;
    // Strip heavy ball-by-ball commentary stream before persisting to localStorage
    const cleanRes = {
      ...r,
      inn: (r.inn || []).map((inn: any) => {
        const { ev: _ev, ...rest } = inn;
        return rest;
      })
    };
    m.res = cleanRes;

    const isLeague = (m.stg === 'LEAGUE' || m.stg === 'TEST CYCLE');
    if (isLeague) {
      const ta = S.tb[m.a], tb = S.tb[m.b];
      ta.p++; tb.p++;
      if (mode === 'WTC') {
        if (!r.w) {
          if (r.txt.includes('Tied')) {
            ta.t++; tb.t++; ta.pts += 6; tb.pts += 6; ta.f.push('D'); tb.f.push('D');
          } else {
            ta.d++; tb.d++; ta.pts += 4; tb.pts += 4; ta.f.push('D'); tb.f.push('D');
          }
        } else {
          const wObj = S.tb[r.w], lObj = S.tb[r.w === m.a ? m.b : m.a];
          wObj.w++; wObj.pts += 12; wObj.f.push('W');
          lObj.l++; lObj.f.push('L');
        }
        r.inn.forEach((inn: any) => {
          const batT = S.tb[inn.id];
          const bowlId = inn.id === m.a ? m.b : m.a;
          const bowlT = S.tb[bowlId];
          batT.rf += inn.runs; batT.wl += inn.wk;
          bowlT.ra += inn.runs; bowlT.wf += inn.wk;
        });
      } else {
        if (!r.w) {
          ta.t++; tb.t++; ta.pts += 1; tb.pts += 1; ta.f.push('D'); tb.f.push('D');
        } else {
          const wObj = S.tb[r.w], lObj = S.tb[r.w === m.a ? m.b : m.a];
          wObj.w++; wObj.pts += 2; wObj.f.push('W');
          lObj.l++; lObj.f.push('L');
        }
        const iA = r.inn.find((x: any) => x.id === m.a) || r.inn[0];
        const iB = r.inn.find((x: any) => x.id === m.b) || r.inn[1];
        const oA = iA.wk >= 10 ? 120 : iA.balls;
        const oB = iB.wk >= 10 ? 120 : iB.balls;
        ta.rf += iA.runs; ta.of += oA; ta.ra += iB.runs; ta.oa += oB;
        tb.rf += iB.runs; tb.of += oB; tb.ra += iA.runs; tb.oa += oA;
      }
      if (ta.f.length > 5) ta.f.shift();
      if (tb.f.length > 5) tb.f.shift();
    }

    // Tournament player leaders + Form / Performance Strength Boosts / Injuries
    this.ensureState(S);
    const fmtKey: 'T20' | 'TEST' = mode === 'WTC' ? 'TEST' : 'T20';
    const matchBat: Record<string, { id: string; name: string; team: string; r: number; b: number; role?: PlayerRole }> = {};
    const matchBowl: Record<string, { id: string; name: string; team: string; w: number; r: number; b: number }> = {};

    r.inn.forEach((inn: any) => {
      const bowlTeamId = inn.id === m.a ? m.b : m.a;
      inn.bat.forEach((b: any) => {
        if (b.b > 0 || b.r > 0) {
          if (!S.bat[b.id]) S.bat[b.id] = { name: b.name, t: inn.id, r: 0, b: 0, s: 0, f: 0 };
          S.bat[b.id].r += b.r; S.bat[b.id].b += b.b; S.bat[b.id].s += b.s; S.bat[b.id].f += b.f;
          if (!matchBat[b.id]) matchBat[b.id] = { id: b.id, name: b.name, team: inn.id, r: 0, b: 0 };
          matchBat[b.id].r += b.r;
          matchBat[b.id].b += b.b;
        }
      });
      inn.bowl.forEach((bw: any) => {
        if (bw.b > 0) {
          if (!S.bowl[bw.id]) S.bowl[bw.id] = { name: bw.name, t: bowlTeamId, w: 0, r: 0, b: 0 };
          S.bowl[bw.id].w += bw.w; S.bowl[bw.id].r += bw.r; S.bowl[bw.id].b += bw.b;
          if (!matchBowl[bw.id]) matchBowl[bw.id] = { id: bw.id, name: bw.name, team: bowlTeamId, w: 0, r: 0, b: 0 };
          matchBowl[bw.id].w += bw.w;
          matchBowl[bw.id].r += bw.r;
          matchBowl[bw.id].b += bw.b;
        }
      });
    });

    const activeIds = new Set<string>([...Object.keys(matchBat), ...Object.keys(matchBowl)]);

    // 1. Heal existing injured players on both participating teams who sat out
    [m.a, m.b].forEach(tid => {
      getRoster(tid, fmtKey).forEach(pl => {
        const pst = this.getPState(S, pl.id);
        if (pst.inj > 0 && !activeIds.has(pl.id)) {
          pst.inj = Math.max(0, pst.inj - 1);
          if (pst.inj === 0) {
            pst.injReason = '';
            pst.lastTxt = 'Recovered & Fit';
          }
        }
      });
    });

    // 2. Apply performance-based strength boosts & form updates for active players
    const potmName = (r.potm || '').split(' (')[0];
    [m.a, m.b].forEach(tid => {
      getRoster(tid, fmtKey).forEach(pl => {
        if (!activeIds.has(pl.id)) return;
        const pst = this.getPState(S, pl.id);
        const bt = matchBat[pl.id];
        const bw = matchBowl[pl.id];
        let dBat = 0, dPwr = 0, dBowl = 0, dForm = 0;

        if (bt) {
          const sr = bt.b > 0 ? (bt.r / bt.b) * 100 : 0;
          if (mode === 'T20') {
            if (bt.r >= 70) { dBat += 4; dPwr += 4; dForm += 2; }
            else if (bt.r >= 45) { dBat += 3; dPwr += 3; dForm += 1; }
            else if (bt.r >= 25 || (bt.r >= 16 && sr >= 150)) { dBat += 2; dPwr += 2; dForm += 1; }
            else if (bt.r >= 12 && sr >= 135) { dBat += 1; dPwr += 1; }
            else if (bt.b >= 8 && bt.r <= 6) { dForm -= 1; }
          } else {
            if (bt.r >= 120) { dBat += 5; dPwr += 4; dForm += 2; }
            else if (bt.r >= 65) { dBat += 3; dPwr += 2; dForm += 1; }
            else if (bt.r >= 35) { dBat += 2; dPwr += 1; dForm += 1; }
            else if (bt.b >= 25 && bt.r <= 15 && (pl.role === 'OPN' || pl.role === 'MID')) { dForm -= 1; }
          }
        }
        if (bw) {
          const econ = bw.b > 0 ? bw.r / (bw.b / 6) : 99;
          if (mode === 'T20') {
            if (bw.w >= 4) { dBowl += 5; dForm += 2; }
            else if (bw.w >= 2) { dBowl += 3; dForm += 1; }
            else if (bw.b >= 18 && econ <= 6.5) { dBowl += 2; dForm += 1; }
            else if (bw.b >= 18 && bw.w === 0 && econ >= 10.5) { dForm -= 1; }
          } else {
            if (bw.w >= 6) { dBowl += 5; dForm += 2; }
            else if (bw.w >= 4) { dBowl += 3; dForm += 1; }
            else if (bw.w >= 2 && econ <= 3.4) { dBowl += 2; dForm += 1; }
            else if (bw.b >= 90 && bw.w === 0 && econ >= 4.4) { dForm -= 1; }
          }
        }
        if (potmName && pl.name === potmName) {
          if (pl.role === 'BWL' || pl.role === 'STK') dBowl += 2;
          else if (pl.role === 'AR') { dBat += 1; dBowl += 1; dPwr += 1; }
          else { dBat += 2; dPwr += 2; }
        }

        pst.batBoost = Math.min(28, pst.batBoost + dBat);
        pst.bowlBoost = Math.min(28, pst.bowlBoost + dBowl);
        pst.pwrBoost = Math.min(28, pst.pwrBoost + dPwr);
        pst.form = Math.max(-3, Math.min(3, pst.form + Math.max(-2, Math.min(2, dForm))));

        const parts: string[] = [];
        if (dBat > 0) parts.push(`+${dBat} BAT`);
        if (dBowl > 0) parts.push(`+${dBowl} BWL`);
        if (dPwr > 0) parts.push(`+${dPwr} PWR`);
        pst.lastTxt = parts.join(' ') || (dForm < 0 ? 'Form dip' : 'Steady');
      });

      // 3. Occasional match injury for active XI players (max 2 injured per team)
      const teamPool = getRoster(tid, fmtKey);
      const curInj = teamPool.filter(pl => this.getPState(S, pl.id).inj > 0).length;
      const injProb = mode === 'WTC' ? 0.14 : 0.09;
      if (curInj < 2 && Math.random() < injProb) {
        const candidates = teamPool.filter(pl => activeIds.has(pl.id) && this.getPState(S, pl.id).inj === 0);
        if (candidates.length) {
          const victim = candidates[Math.floor(Math.random() * candidates.length)];
          const vp = this.getPState(S, victim.id);
          const reasons = ['Hamstring Strain', 'Side Strain', 'Calf Tightness', 'Finger Bruise', 'Back Spasm', 'Groin Niggle'];
          vp.inj = (mode === 'WTC' && Math.random() < 0.35) ? 2 : 1;
          vp.injReason = reasons[Math.floor(Math.random() * reasons.length)];
          vp.lastTxt = `🏥 ${vp.injReason} (${vp.inj}M)`;
          if (tid === S.me) {
            setTimeout(() => showToast(`🏥 Injury Alert: ${victim.name} out ${vp.inj} match${vp.inj > 1 ? 'es' : ''} (${vp.injReason})`), 450);
          }
        }
      }
    });

    S.log.unshift({ n: m.n, stg: m.stg, a: m.a, b: m.b, txt: r.txt, me: (m.a === S.me || m.b === S.me) });
    this.advance(mode);
    this.save(mode);
  },

  advance(targetMode?: CupMode) {
    const mode = targetMode || this.mode;
    const S = this.s(mode);
    if (!S) return;
    if (S.fx.some((m: any) => !m.res)) return;

    if (mode === 'WTC') {
      if (!S.po.length) {
        const rows = this.rows('WTC');
        S.po.push({ n: 37, stg: 'WTC FINAL', a: rows[0].id, b: rows[1].id });
        return;
      }
      const fin = S.po[0];
      if (fin && fin.res) {
        if (fin.res.w) S.champ = fin.res.w;
        else {
          // Drawn/Tied WTC Final: Top Seed retains/wins Mace
          S.champ = fin.a;
          fin.res.txt = `${fin.res.txt} — ${TEAMS[fin.a].short} win Mace (Top Seed)`;
        }
      }
      return;
    }

    // T20 Playoffs (Qualifier 1, Eliminator, Qualifier 2, Final)
    if (!S.po.length) {
      const rows = this.rows('T20');
      S.po.push(
        { n: 67, stg: 'QUALIFIER 1', a: rows[0].id, b: rows[1].id },
        { n: 68, stg: 'ELIMINATOR',  a: rows[2].id, b: rows[3].id }
      );
      return;
    }
    const q1 = S.po[0], el = S.po[1];
    if (q1.res && el.res && S.po.length === 2) {
      const q1L = q1.res.w === q1.a ? q1.b : q1.a;
      S.po.push({ n: 69, stg: 'QUALIFIER 2', a: q1L, b: el.res.w });
      return;
    }
    const q2 = S.po[2];
    if (q2 && q2.res && S.po.length === 3) {
      S.po.push({ n: 70, stg: 'FINAL', a: q1.res.w, b: q2.res.w });
      return;
    }
    const fin = S.po[3];
    if (fin && fin.res) S.champ = fin.res.w;
  },

  watch(m: any) {
    this.stop();
    const mode = this.mode;
    const r = this.sim(m, mode);
    const stream: any[] = [];
    r.inn.forEach((inn: any, idx: number) => {
      const bowlId = inn.id === m.a ? m.b : m.a;
      stream.push({ batId: inn.id, bowlId, k: 'B', o: `${ORD[idx]}`, tx: `<b>${TEAMS[inn.id].name}</b> innings begins`, sc: '0/0' });
      (inn.ev || []).forEach((e: any) => stream.push(e));
      const hasNext = idx < r.inn.length - 1;
      let brkInfo: any = null;
      if (hasNext) {
        const nextInn = r.inn[idx + 1];
        const topBat = [...(inn.bat || [])].sort((a: any, b: any) => b.r - a.r)[0];
        const topBowl = [...(inn.bowl || [])].sort((a: any, b: any) => b.w - a.w || a.r - b.r)[0];
        let nextNote = `NEXT: ${ORD[idx + 1]} INNINGS • ${TEAMS[nextInn.id].name.toUpperCase()}`;
        if (mode === 'T20') {
          nextNote = `TARGET ${inn.runs + 1} FOR ${TEAMS[nextInn.id].name.toUpperCase()}`;
        } else if (idx === 2) {
          const bat4Sum = r.inn.slice(0, 3).filter((x: any) => x.id === nextInn.id).reduce((s: number, x: any) => s + x.runs, 0);
          const otherSum = r.inn.slice(0, 3).filter((x: any) => x.id !== nextInn.id).reduce((s: number, x: any) => s + x.runs, 0);
          nextNote = `TARGET ${(otherSum - bat4Sum) + 1} FOR ${TEAMS[nextInn.id].name.toUpperCase()}`;
        }
        const metaParts: string[] = [];
        if (topBat && topBat.r > 0) metaParts.push(`🏏 ${topBat.name} ${topBat.r}(${topBat.b})`);
        if (topBowl && topBowl.w > 0) metaParts.push(`🎳 ${topBowl.name} ${topBowl.w}/${topBowl.r}`);
        brkInfo = {
          title: `🏏 END OF ${ORD[idx]} INNINGS`,
          team: TEAMS[inn.id].name.toUpperCase(),
          score: `${inn.runs}/${inn.wk}${inn.declared ? 'd' : ''} (${fmtOv(inn.balls)} ov)`,
          meta: metaParts.join(' • ') || `${TEAMS[inn.id].short} completed innings`,
          nextNote
        };
      }
      stream.push({
        batId: inn.id, bowlId, k: 'B', o: 'END',
        tx: `<b>${TEAMS[inn.id].short}</b> finished ${inn.runs}/${inn.wk}${inn.declared ? 'd' : ''} (${fmtOv(inn.balls)} ov)`,
        sc: `${inn.runs}/${inn.wk}`,
        brkInfo
      });
    });
    this.live = { m, r, stream, i: 0, speed: 240, balls: [] as string[], log: [] as any[], breakCard: null as any };
    this.render();
    this.tick();
  },

  tick() {
    if (!this.live) return;
    clearTimeout(this.tm);
    const L = this.live;
    L.breakCard = null;
    if (L.speed === 0) {
      this.renderLive();
      return;
    }
    if (L.i >= L.stream.length) {
      const m = L.m, r = L.r;
      this.live = null;
      this.apply(m, r);
      const S = this.s();
      if (S && S.champ === S.me) {
        AppState.lifetime.trophies++;
        saveState(true);
      }
      this.render();
      this.card(m.n);
      return;
    }
    const ev = L.stream[L.i++];
    L.log.unshift(ev);
    if (ev.k !== 'B') {
      L.balls.push(ev.k);
      if (L.balls.length > 6) L.balls.shift();
    }
    if (ev.brkInfo && L.i < L.stream.length) {
      L.breakCard = ev.brkInfo;
      this.renderLive();
      this.tm = setTimeout(() => {
        if (!this.live) return;
        this.live.breakCard = null;
        this.tick();
      }, 2500);
      return;
    }
    this.renderLive();
    this.tm = setTimeout(() => this.tick(), L.speed);
  },

  skipOver() {
    if (!this.live) return;
    clearTimeout(this.tm);
    const L = this.live;
    L.breakCard = null;
    for (let s = 0; s < 6 && L.i < L.stream.length; s++) {
      const ev = L.stream[L.i++];
      L.log.unshift(ev);
      if (ev.k !== 'B') {
        L.balls.push(ev.k);
        if (L.balls.length > 6) L.balls.shift();
      }
      if (ev.brkInfo && L.i < L.stream.length) {
        L.breakCard = ev.brkInfo;
        this.renderLive();
        if (L.speed > 0) {
          this.tm = setTimeout(() => {
            if (!this.live) return;
            this.live.breakCard = null;
            this.tick();
          }, 2500);
        }
        return;
      }
      if (ev.k === 'B' && s > 0) break;
    }
    this.renderLive();
    if (L.speed > 0) this.tm = setTimeout(() => this.tick(), L.speed);
  },

  skipLive() {
    if (!this.live) return;
    clearTimeout(this.tm);
    const { m, r } = this.live;
    this.live = null;
    this.apply(m, r);
    const S = this.s();
    if (S && S.champ === S.me) {
      AppState.lifetime.trophies++;
      saveState(true);
    }
    this.render();
    this.card(m.n);
  },

  stop() {
    clearTimeout(this.tm);
    clearTimeout(this.simTm);
    this.live = null;
  },

  simToMine() {
    this.stop();
    const step = () => {
      const S = this.s(), m = this.cur();
      if (!S || !m || m.a === S.me || m.b === S.me) {
        this.render();
        return;
      }
      const r = this.sim(m);
      this.apply(m, r);
      if (S.champ === S.me) {
        AppState.lifetime.trophies++;
        saveState(true);
      }
      this.render();
      this.simTm = setTimeout(step, 90);
    };
    step();
  },

  renderLive() {
    const body = document.getElementById('cup-body');
    if (!body || !this.live) return;
    const L = this.live;
    const curEv = L.log[0] || { sc: '0/0', o: '0.0', batId: L.m.a, bowlId: L.m.b };
    const batId = curEv.batId || L.m.a;
    const bowlId = curEv.bowlId || L.m.b;
    const tgtText = curEv.tgt ? `Target ${curEv.tgt}` : `${L.m.stg}`;
    const crrText = curEv.crr ? ` • CRR ${curEv.crr}` : '';
    const brkHtml = L.breakCard ? `
      <div class="cup-live-brk">
        <div class="cup-brk-card">
          <div class="cup-brk-title">${L.breakCard.title}</div>
          <div class="cup-brk-score">${L.breakCard.team} • ${L.breakCard.score}</div>
          <div class="cup-brk-meta">${L.breakCard.meta}</div>
          <div class="cup-brk-next">${L.breakCard.nextNote}</div>
          <button class="btn btn-amber btn-sm" data-cont-brk="1">▶ CONTINUE NOW</button>
        </div>
      </div>` : '';
    body.innerHTML = `
      <div class="live">
        ${brkHtml}
        <div class="live-top-board">
          <div class="live-team-col">
            ${shieldSVG(batId, 32)}
            <div>
              <div style="display:flex;align-items:center;gap:6px;">
                <span class="lv" style="color:#ef4444;font-weight:900;font-size:10px;letter-spacing:0.6px;">● ${L.speed === 0 ? 'PAUSED' : 'LIVE'}</span>
                <b style="font-family:var(--disp);font-size:15px;color:#fff;letter-spacing:0.5px;">${TEAMS[batId].name.toUpperCase()}</b>
              </div>
              <div class="live-sub-line">${tgtText}${crrText} • vs ${TEAMS[bowlId].short} ${shieldSVG(bowlId, 16)}</div>
            </div>
          </div>
          <div style="text-align:center;">
            <div class="live-score-main">${curEv.sc} <span style="font-size:13px;color:#94a3b8;">(${curEv.o} ov)</span></div>
          </div>
          <div class="spd">
            <button data-spd="0" class="${L.speed === 0 ? 'on' : ''}">⏸ PAUSE</button>
            <button data-spd="240" class="${L.speed === 240 ? 'on' : ''}">1X</button>
            <button data-spd="85" class="${L.speed === 85 ? 'on' : ''}">3X</button>
            <button data-spd="18" class="${L.speed === 18 ? 'on' : ''}">MAX</button>
            <button data-skip-over="1">+1 OV</button>
            <button data-skip="1">FINISH ⏩</button>
          </div>
        </div>
        <div class="live-crease-grid">
          <div class="live-crease-cell"><span>🏏 ${curEv.bat1 || 'Crease'}</span><span>${curEv.bat2 || ''}</span></div>
          <div class="live-crease-cell"><span>🎳 ${curEv.bwl || 'Bowling'}</span></div>
          <div class="balls">${L.balls.map((b: string) => `<i class="r${b}">${b}</i>`).join('')}</div>
        </div>
        <div class="comm">
          ${L.log.slice(0, 45).map((e: any) => `<div class="r${e.k}"><span><span class="live-k-pill">${e.k === 'B' ? '•' : e.k}</span><b>${e.o}</b> ${e.tx}</span><span style="color:#94a3b8;font-weight:800;">${e.sc}</span></div>`).join('')}
        </div>
      </div>
    `;
  },

  card(n: number) {
    const S = this.s();
    if (!S) return;
    const m = [...S.fx, ...S.po].find((x: any) => x.n === n);
    if (!m || !m.res) return;
    const r = m.res;
    const isMeWin = !!(r.w && r.w === S.me);
    const isMeLose = !!(r.w && r.w !== S.me && (m.a === S.me || m.b === S.me));
    const endStatus = !r.w ? 'neutral' : (isMeWin ? 'win' : isMeLose ? 'lose' : 'neutral');
    const rec = {
      p1: m.a,
      p2: m.b,
      t1Short: TEAMS[m.a].short,
      t2Short: TEAMS[m.b].short,
      format: this.mode === 'WTC' ? 'TEST' : '20 OV',
      winnerId: r.w,
      isLive: false,
      isCup: true,
      resultText: r.txt,
      fullResultText: `${m.stg} • ${r.txt.toUpperCase()}`,
      endStatus,
      potm: r.potm || 'Team Effort',
      innings: (r.inn || []).map((inn: any) => ({
        batId: inn.id,
        bowlId: inn.id === m.a ? m.b : m.a,
        runs: inn.runs,
        wkts: inn.wk,
        balls: inn.balls,
        declared: !!inn.declared,
        fow: inn.fow || [],
        batting: (inn.bat || []).map((b: any) => ({
          id: b.id,
          name: b.name,
          runs: b.r,
          balls: b.b,
          fours: b.f,
          sixes: b.s,
          out: b.out !== 'not out',
          status: b.out || 'not out'
        })),
        bowlers: (inn.bowl || []).map((bw: any) => ({
          id: bw.id,
          name: bw.name,
          balls: bw.b,
          maidens: bw.m ?? 0,
          runs: bw.r,
          wkts: bw.w,
          dotBalls: bw.dots ?? 0
        }))
      }))
    };
    openScorecard(rec, false);
  },

  render() {
    const mode = this.mode;
    const S = this.s(mode);

    // Update mode switch buttons & title
    document.querySelectorAll('#cup-mode-switch .tb-mode').forEach(btn => {
      const m = (btn as HTMLElement).dataset.cupMode as CupMode;
      btn.className = 'tb-mode' + (m === mode ? (m === 'T20' ? ' on-t20' : ' on-wtc') : '');
    });
    const titleEl = document.getElementById('cup-title');
    if (titleEl) {
      titleEl.textContent = mode === 'T20' ? '🏆 T20 WORLD CUP 2026' : '🧢 WORLD TEST CHAMPIONSHIP 2026';
    }

    const tabsEl = document.getElementById('cup-tabs')!;
    const btnsEl = document.getElementById('cup-btns')!;
    const bodyEl = document.getElementById('cup-body')!;

    if (!S) {
      tabsEl.innerHTML = '';
      btnsEl.innerHTML = '';
      bodyEl.innerHTML = `
        <div class="pick">
          ${TEAM_IDS.map(tid => {
            const t = TEAMS[tid];
            const r = teamRatings(tid, mode === 'WTC' ? 'TEST' : 'T20');
            return `
              <button class="pk" style="--c:${t.c1}" data-pick="${tid}">
                ${shieldSVG(tid, 34)}
                <b>${t.name}</b>
                <small>${mode === 'WTC' ? 'TEST XI' : 'T20 XI'} • BAT ${Math.round(r.bat * 0.75)} • BWL ${Math.round(r.bwl * 0.75)}</small>
                <em>-25% Start · Form &amp; Boosts</em>
              </button>
            `;
          }).join('')}
        </div>
      `;
      return;
    }

    this.ensureState(S);
    if (!this.squadTeam || !TEAMS[this.squadTeam]) this.squadTeam = S.me;

    if (this.live) {
      tabsEl.innerHTML = '';
      btnsEl.innerHTML = `<button class="btn btn-dark btn-sm" id="cup-stop-watch">✖ STOP WATCH</button>`;
      this.renderLive();
      return;
    }

    const tabLabels: Record<string, string> = {
      hub: 'HUB', standings: 'STANDINGS', fixtures: 'FIXTURES', squad: 'SQUAD & FORM', leaders: 'LEADERS', log: 'LOG'
    };
    tabsEl.innerHTML = ['hub', 'standings', 'fixtures', 'squad', 'leaders', 'log'].map(t =>
      `<button class="tb ${this.tab === t ? 'on' : ''}" data-tab="${t}">${tabLabels[t]}</button>`
    ).join('');

    const cur = this.cur();
    const isMyTurn = cur && (cur.a === S.me || cur.b === S.me);
    btnsEl.innerHTML = `
      ${cur ? (isMyTurn
        ? `<button class="btn btn-green btn-sm" data-act="play">▶ PLAY MY MATCH</button><button class="btn btn-amber btn-sm" data-act="sim">⚡ SIM MY MATCH</button>`
        : `<button class="btn btn-blue btn-sm" data-act="sim">▶ SIM NEXT</button><button class="btn btn-purple btn-sm" data-act="watch">📺 WATCH</button><button class="btn btn-amber btn-sm" data-act="toMe">⏩ SIM TO MINE</button>`
      ) : ''}
      <button class="btn btn-red btn-sm" data-act="reset">↺ NEW SEASON</button>
    `;

    const rows = this.rows(mode);
    const myRank = rows.findIndex(r => r.id === S.me) + 1;
    const myRow = rows[myRank - 1];
    const doneCount = S.fx.filter((x: any) => x.res).length;
    const myFmtKey: 'T20' | 'TEST' = mode === 'WTC' ? 'TEST' : 'T20';
    const myInjXI = getRoster(S.me, myFmtKey).slice(0, 11).filter(p => this.getPState(S, p.id).inj > 0);

    if (this.tab === 'hub') {
      const last = S.log[0];
      bodyEl.innerHTML = `
        <div class="hub">
          ${S.champ ? `
            <div class="champ">
              🏆
              <b>${TEAMS[S.champ].name.toUpperCase()} ARE ${mode === 'WTC' ? 'TEST CHAMPIONS!' : 'T20 WORLD CHAMPIONS!'}</b>
              <span>${S.champ === S.me ? 'YOU LIFTED THE TROPHY!' : `YOUR TEAM FINISHED #${myRank}`}</span>
            </div>
          ` : cur ? `
            <div class="vs ${isMyTurn ? 'mine' : ''}">
              <small>${cur.stg} • MATCH #${cur.n} • ${mode === 'WTC' ? '5-DAY TEST' : '20 OVERS'} • -25% BASE + FORM &amp; BOOSTS</small>
              <div class="vs-row">
                <div>${shieldSVG(cur.a, 42)}<b>${TEAMS[cur.a].name}</b></div>
                <i>VS</i>
                <div>${shieldSVG(cur.b, 42)}<b>${TEAMS[cur.b].name}</b></div>
              </div>
            </div>
          ` : ''}

          ${myInjXI.length ? `
            <div class="tac-warn-box" style="cursor:pointer;" data-tab="squad">
              <span>🏥 ${myInjXI.map(x => x.name).join(', ')} injured in your Playing XI (${mode} Squad)</span>
              <button class="btn btn-amber btn-sm" data-tab="squad">MANAGE XI</button>
            </div>
          ` : ''}

          <div class="kpis">
            <div><small>YOUR TEAM</small><b>${TEAMS[S.me].short}</b></div>
            <div><small>RANK</small><b style="color:${myRank <= (mode === 'WTC' ? 2 : 4) ? '#10b981' : '#fbbf24'}">#${myRank} / 12</b></div>
            <div><small>${mode === 'WTC' ? 'PCT%' : 'PTS / NRR'}</small><b>${mode === 'WTC' ? `${myRow.pct.toFixed(1)}%` : `${myRow.pts} (${myRow.nrr >= 0 ? '+' : ''}${myRow.nrr.toFixed(2)})`}</b></div>
            <div><small>PROGRESS</small><b>${doneCount}/${S.fx.length}</b></div>
            <div><small>FORM</small><b class="form">${myRow.f.length ? myRow.f.map((x: string) => `<i class="${x}">${x}</i>`).join('') : '--'}</b></div>
          </div>

          ${last ? `
            <div class="lastres" data-card="${last.n}">
              <small>LAST COMPLETED MATCH (CLICK FOR SCORECARD)</small>
              <b>${last.stg}: ${TEAMS[last.a].short} vs ${TEAMS[last.b].short}</b> — ${last.txt}
            </div>
          ` : `<div class="lastres"><small>SEASON READY</small>Simulate or play the opening fixture above!</div>`}
        </div>
      `;
    } else if (this.tab === 'standings') {
      const qCount = mode === 'WTC' ? 2 : 4;
      bodyEl.innerHTML = `
        <div class="cup-card">
          <h3>${mode === 'WTC' ? 'WORLD TEST CHAMPIONSHIP TABLE (TOP 2 REACH LORD\'S FINAL)' : 'T20 WORLD CUP TABLE (TOP 4 REACH PLAYOFFS)'}</h3>
          <table class="cup-tbl">
            <thead>
              <tr>
                <th>#</th><th>NATION</th><th>P</th><th>W</th><th>L</th>${mode === 'WTC' ? '<th>D</th>' : '<th>T</th>'}
                <th>PTS</th><th>${mode === 'WTC' ? 'PCT%' : 'NRR'}</th><th>FORM</th>
              </tr>
            </thead>
            <tbody>
              ${rows.map((r, i) => `
                <tr class="${i < qCount ? 'q' : ''} ${r.id === S.me ? 'me' : ''}">
                  <td>${i + 1}</td>
                  <td>${TEAMS[r.id].name} <small>${r.id === S.me ? '(YOU)' : ''}</small></td>
                  <td>${r.p}</td><td>${r.w}</td><td>${r.l}</td><td>${mode === 'WTC' ? r.d : r.t}</td>
                  <td><b>${r.pts}</b></td>
                  <td>${mode === 'WTC' ? `${r.pct.toFixed(1)}%` : `${r.nrr >= 0 ? '+' : ''}${r.nrr.toFixed(2)}`}</td>
                  <td class="form">${r.f.map((x: string) => `<i class="${x}">${x}</i>`).join('')}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `;
    } else if (this.tab === 'fixtures') {
      const all = [...S.po, ...S.fx];
      bodyEl.innerHTML = `
        <div class="cup-fix">
          ${all.map((m: any) => {
            const isNow = cur && cur.n === m.n;
            const isMe = m.a === S.me || m.b === S.me;
            return `
              <div class="fx ${isMe ? 'me' : ''} ${m.res ? 'done' : ''} ${isNow ? 'now' : ''}" ${m.res ? `data-card="${m.n}"` : ''}>
                <span class="fn">#${m.n} ${m.stg}</span>
                <span><b>${TEAMS[m.a].short}</b> <i>vs</i> <b>${TEAMS[m.b].short}</b></span>
                <span class="fr">${m.res ? m.res.txt : (isNow ? '▶ NEXT UP' : 'Scheduled')}</span>
              </div>
            `;
          }).join('')}
        </div>
      `;
    } else if (this.tab === 'leaders') {
      const topBat = Object.values(S.bat).sort((a: any, b: any) => b.r - a.r).slice(0, 10);
      const topBowl = Object.values(S.bowl).sort((a: any, b: any) => (b.w - a.w) || (a.r - b.r)).slice(0, 10);
      bodyEl.innerHTML = `
        <div class="cup-grid">
          <div class="cup-card">
            <h3>🏏 MOST RUNS (${mode})</h3>
            <table class="cup-tbl">
              <tbody>${topBat.length ? topBat.map((b: any, i: number) => `
                <tr><td>${i + 1}</td><td>${b.name} <small>${TEAMS[b.t].short}</small></td><td><b>${b.r}</b></td><td><small>${b.b}b</small></td></tr>
              `).join('') : '<tr><td colspan="4">Play matches to record stats</td></tr>'}</tbody>
            </table>
          </div>
          <div class="cup-card">
            <h3>🎳 MOST WICKETS (${mode})</h3>
            <table class="cup-tbl">
              <tbody>${topBowl.length ? topBowl.map((bw: any, i: number) => `
                <tr><td>${i + 1}</td><td>${bw.name} <small>${TEAMS[bw.t].short}</small></td><td><b>${bw.w}</b></td><td><small>${bw.r}r</small></td></tr>
              `).join('') : '<tr><td colspan="4">Play matches to record stats</td></tr>'}</tbody>
            </table>
          </div>
        </div>
      `;
    } else if (this.tab === 'squad') {
      const viewTid = this.squadTeam || S.me;
      const isMine = viewTid === S.me;
      const roster = getRoster(viewTid, myFmtKey);
      const selP = this.squadSel !== null ? roster[this.squadSel] : null;
      const cardTile = (p: Player, idx: number) => {
        const eff = this.getPlayerEffective(p, mode, S);
        const isInj = eff.pst.inj > 0;
        const isSel = isMine && this.squadSel === idx;
        const rc = p.role === 'OPN' ? 'b-opn' : p.role === 'MID' ? 'b-mid' : p.role === 'AR' ? 'b-ar' : p.role === 'BWL' ? 'b-bwl' : 'b-stk';
        const dBat = eff.bat - eff.bat75;
        const dBowl = eff.bowl - eff.bowl75;
        const dPwr = eff.pwr - eff.pwr75;
        const net = dBat + dBowl + dPwr;
        const netCls = isInj ? 'inj' : (net > 0 ? 'up' : (net < 0 ? 'dn' : ''));
        const lastBadge = eff.pst.lastTxt
          ? (eff.pst.lastTxt.startsWith('+') || eff.pst.lastTxt.includes('Recovered')
            ? `<span style="color:#4ade80;">${eff.pst.lastTxt}</span>`
            : (eff.pst.lastTxt.includes('dip') || eff.pst.lastTxt.includes('🏥')
              ? `<span style="color:#f87171;">${eff.pst.lastTxt}</span>`
              : `<span style="color:#94a3b8;">${eff.pst.lastTxt}</span>`))
          : '';
        return `
          <div class="tac-tile ${isSel ? 'sel' : ''} ${netCls}" ${isMine ? `data-cup-swap="${idx}"` : ''}>
            <div style="min-width:0;flex:1;">
              <div style="display:flex;align-items:center;gap:4px;white-space:nowrap;overflow:hidden;">
                <span style="color:#fbbf24;font-weight:900;font-size:10px;">#${idx + 1}</span>
                <b style="font-size:11px;color:#fff;overflow:hidden;text-overflow:ellipsis;">${p.name}</b>
                ${isInj ? `<span class="inj-tag">🏥 INJ ${eff.pst.inj}M</span>` : formTagHtml(eff.pst.form)}
              </div>
              <div style="font-size:9px;color:#94a3b8;font-weight:800;font-variant-numeric:tabular-nums;display:flex;flex-wrap:wrap;align-items:center;gap:4px;">
                ${fmtStatDelta('BAT', eff.bat, dBat)}
                ${fmtStatDelta('BWL', eff.bowl, dBowl)}
                ${fmtStatDelta('PWR', eff.pwr, dPwr)}
                ${lastBadge ? `<span>· ${lastBadge}</span>` : ''}
              </div>
            </div>
            <span class="badge ${rc}">${p.role}</span>
          </div>
        `;
      };
      bodyEl.innerHTML = `
        <div class="cup-sq-wrap">
          <div class="cup-sq-top">
            <div class="scroll-x" style="flex:1;min-width:220px;">
              ${TEAM_IDS.map(tid => `<button class="btn btn-sm ${viewTid === tid ? 'btn-blue' : 'btn-dark'}" data-cup-sqteam="${tid}">${TEAMS[tid].short}${tid === S.me ? '★' : ''}</button>`).join('')}
            </div>
            ${isMine ? `
              <div class="cup-sq-tactics">
                <button class="btn btn-amber btn-sm" data-cup-autofit="1">⚡ BEST FIT XI</button>
              </div>
            ` : `<span style="font-size:10px;color:#94a3b8;font-weight:800;">Scouting ${TEAMS[viewTid].name} (-25% base + form/boosts)</span>`}
          </div>
          ${selP ? `<div class="swap-banner"><span>🔄 Selected <b>#${this.squadSel! + 1} ${selP.name}</b> — tap any player to swap in ${TEAMS[viewTid].short} XI</span><button class="btn btn-dark btn-sm" data-cup-swap="-1">CANCEL</button></div>` : ''}
          <div class="cup-card">
            <h3>PLAYING XI (#1–#11) ${isMine ? '• TAP TWO PLAYERS TO REORDER OR SWAP' : ''}</h3>
            <div class="cup-sq-grid">${roster.slice(0, 11).map((p, i) => cardTile(p, i)).join('')}</div>
          </div>
          <div class="cup-card">
            <h3>BENCH &amp; RESERVES (#12–#${Math.min(18, roster.length)})</h3>
            <div class="cup-sq-grid">${roster.slice(11, 18).map((p, i) => cardTile(p, 11 + i)).join('')}</div>
          </div>
        </div>
      `;
    } else if (this.tab === 'log') {
      bodyEl.innerHTML = `
        <div class="cup-log">
          ${S.log.length ? S.log.map((l: any) => `
            <div class="${l.me ? 'me' : ''}" data-card="${l.n}">
              <b>#${l.n} ${l.stg}</b> ${TEAMS[l.a].short} vs ${TEAMS[l.b].short} — ${l.txt}
            </div>
          `).join('') : '<div style="color:#64748b;">No matches completed yet.</div>'}
        </div>
      `;
    }
  }
};

/* ==========================================================================
   THREE-TIER SQUAD MANAGER (SEPARATE T20 XI & TEST XI)
   ========================================================================== */
function squadPlayerTile(p: Player, idx: number, badgeTxt?: string) {
  const sel = SquadSel === idx;
  const rc = p.role === 'OPN' ? 'b-opn' : p.role === 'MID' ? 'b-mid' : p.role === 'AR' ? 'b-ar' : p.role === 'BWL' ? 'b-bwl' : 'b-stk';
  return `
    <div class="p-tile ${sel ? 'sel' : ''}" data-action="squad-swap" data-pidx="${idx}">
      <div style="min-width:0;flex:1;">
        <div style="font-weight:900;font-size:11px;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
          ${badgeTxt ? `<span style="color:#fbbf24;">${badgeTxt}</span> ` : ''}${p.name}
        </div>
        <div style="font-size:9.5px;color:#94a3b8;font-weight:800;">BAT ${p.bat} • BWL ${p.bowl} • PWR ${p.pwr}</div>
      </div>
      <span class="badge ${rc}">${p.role}</span>
    </div>
  `;
}

function renderSquads() {
  const tabsEl = document.getElementById('squads-tabs')!;
  tabsEl.innerHTML = TEAM_IDS.map(tid => `
    <button class="btn btn-sm ${AppState.squadTab === tid ? 'btn-blue' : 'btn-dark'}" data-action="squad-tab" data-tid="${tid}">
      ${TEAMS[tid].short}
    </button>
  `).join('');

  document.querySelectorAll('#squads-fmt-pill .sq-fmt-btn').forEach(btn => {
    const f = (btn as HTMLElement).dataset.sqfmt as 'T20' | 'TEST';
    btn.className = 'sq-fmt-btn' + (f === SquadFormatTab ? (f === 'T20' ? ' on-t20' : ' on-test') : '');
  });

  const tid = AppState.squadTab;
  const roster = getRoster(tid, SquadFormatTab);
  const xi = roster.slice(0, 11);
  const bench = roster.slice(11, 15);
  const pool = roster.slice(15);

  const swapBar = document.getElementById('squads-swap-bar')!;
  if (SquadSel !== null && roster[SquadSel]) {
    const sp = roster[SquadSel];
    swapBar.innerHTML = `
      <div class="swap-banner">
        <span>🔄 Selected <b>#${SquadSel + 1} ${sp.name}</b> (${sp.role}) — Tap any player below to swap positions in ${TEAMS[tid].short} ${SquadFormatTab} squad</span>
        <button class="btn btn-dark btn-sm" data-action="squad-cancel-swap">CANCEL</button>
      </div>
    `;
  } else {
    swapBar.innerHTML = '';
  }

  const filteredPool = pool
    .map((p, i) => ({ p, idx: 15 + i }))
    .filter(item => SquadRoleFilter === 'ALL' || item.p.role === SquadRoleFilter);

  const grid = document.getElementById('squads-grid')!;
  grid.innerHTML = `
    <div class="squad-tier-box tier-xi ${SquadFormatTab === 'TEST' ? 'test-mode' : ''}">
      <div class="tier-hdr">
        <span class="tier-title" style="color:${SquadFormatTab === 'TEST' ? '#38bdf8' : '#34d399'};">
          ${SquadFormatTab === 'TEST' ? '🧢 TEST PLAYING XI (#1–#5 BATTERS, #6–#11 AR & BOWLERS)' : '🏏 T20 PLAYING XI (#1–#5 BATTERS, #6–#11 AR & BOWLERS)'}
        </span>
        <span style="font-size:10px;color:#94a3b8;font-weight:800;">${TEAMS[tid].name} • ${roster.length} Total Players</span>
      </div>
      <div class="tier-grid">
        ${xi.map((p, i) => squadPlayerTile(p, i, `#${i + 1}${i >= 5 ? '🎳' : '🏏'}`)).join('')}
      </div>
    </div>

    <div class="squad-tier-box tier-bench">
      <div class="tier-hdr">
        <span class="tier-title" style="color:#fbbf24;">🪑 MATCHDAY BENCH (#12–#15)</span>
      </div>
      <div class="tier-grid">
        ${bench.map((p, i) => squadPlayerTile(p, 11 + i, `#${12 + i}`)).join('')}
      </div>
    </div>

    <div class="squad-tier-box tier-pool">
      <div class="tier-hdr">
        <span class="tier-title" style="color:#38bdf8;">🌐 NATIONAL RESERVE POOL (${pool.length} PLAYERS)</span>
        <div class="role-filter-bar">
          ${(['ALL', 'OPN', 'MID', 'AR', 'BWL', 'STK'] as const).map(r => `
            <button class="rf-btn ${SquadRoleFilter === r ? 'on' : ''}" data-action="squad-role-filter" data-role="${r}">${r}</button>
          `).join('')}
        </div>
      </div>
      <div class="tier-grid">
        ${filteredPool.map(item => squadPlayerTile(item.p, item.idx, `#${item.idx + 1}`)).join('')}
      </div>
    </div>
  `;
}

function autoOrderSquad() {
  const tid = AppState.squadTab;
  const roster = getRoster(tid, SquadFormatTab);
  const xi = roster.slice(0, 11);
  const rest = roster.slice(11);
  const rank: Record<string, number> = { OPN: 1, MID: 2, AR: 3, BWL: 4, STK: 5 };
  xi.sort((a, b) => (rank[a.role] - rank[b.role]) || (b.bat - a.bat));
  AppState.formatRosters[tid][SquadFormatTab] = [...xi, ...rest];
  SquadSel = null;
  saveState(true);
  renderSquads();
  showToast(`Ordered ${TEAMS[tid].short} ${SquadFormatTab} XI by role!`);
}

function autoBuildBestXI() {
  const tid = AppState.squadTab;
  const roster = getRoster(tid, SquadFormatTab);
  const pickBest = (list: Player[], fn: (p: Player) => number, count: number, used: Set<string>) => {
    const chosen: Player[] = [];
    const sorted = [...list].filter(p => !used.has(p.name)).sort((a, b) => fn(b) - fn(a));
    for (const p of sorted) {
      if (chosen.length >= count) break;
      chosen.push(p); used.add(p.name);
    }
    return chosen;
  };
  const used = new Set<string>();
  const batScore = (p: Player) => SquadFormatTab === 'T20' ? (p.bat * 0.6 + p.pwr * 0.4) : p.bat;
  const opns = pickBest(roster.filter(p => p.role === 'OPN'), batScore, 2, used);
  const mids = pickBest(roster.filter(p => p.role === 'MID'), batScore, 3, used);
  const ars = pickBest(roster.filter(p => p.role === 'AR'), p => p.bat * 0.55 + p.bowl * 0.55, 2, used);
  const bwls = pickBest(roster.filter(p => p.role === 'BWL' || p.role === 'STK' || p.role === 'AR'), p => p.bowl, 4, used);
  let xi = [...opns, ...mids, ...ars, ...bwls];
  while (xi.length < 11) {
    const extra = roster.find(p => !used.has(p.name));
    if (!extra) break;
    xi.push(extra); used.add(extra.name);
  }
  const rest = roster.filter(p => !used.has(p.name));
  AppState.formatRosters[tid][SquadFormatTab] = [...xi, ...rest];
  SquadSel = null;
  saveState(true);
  renderSquads();
  showToast(`Auto-selected Best ${TEAMS[tid].short} ${SquadFormatTab} XI!`);
}

function resetTeamRoster() {
  const tid = AppState.squadTab;
  const base = SquadFormatTab === 'TEST' ? TEAMS[tid].testPlayers : TEAMS[tid].players;
  AppState.formatRosters[tid][SquadFormatTab] = JSON.parse(JSON.stringify(base));
  SquadSel = null;
  saveState(true);
  renderSquads();
  showToast(`Reset ${TEAMS[tid].short} ${SquadFormatTab} XI to 2026 default!`);
}

/* ==========================================================================
   LEADERBOARDS VIEW
   ========================================================================== */
function renderLeaders() {
  const arr = Object.values(AppState.allTimeStats || {});
  const empty = `<tr><td style="color:#64748b;">Play matches to build all-time stats</td></tr>`;
  const bat = [...arr].filter(p => p.runs > 0).sort((a, b) => b.runs - a.runs).slice(0, 12);
  const bowl = [...arr].filter(p => p.wkts > 0).sort((a, b) => b.wkts - a.wkts).slice(0, 12);
  const mvp = [...arr].sort((a, b) => (b.runs + b.wkts * 25) - (a.runs + a.wkts * 25)).slice(0, 12);

  document.getElementById('lb-bat')!.innerHTML = bat.length ? bat.map((p, i) => `
    <tr><td>${i + 1}</td><td>${p.name} <small style="color:#64748b;">${p.team}</small></td><td style="text-align:right;color:#fbbf24;">${p.runs}</td></tr>
  `).join('') : empty;
  document.getElementById('lb-bowl')!.innerHTML = bowl.length ? bowl.map((p, i) => `
    <tr><td>${i + 1}</td><td>${p.name} <small style="color:#64748b;">${p.team}</small></td><td style="text-align:right;color:#c084fc;">${p.wkts}</td></tr>
  `).join('') : empty;
  document.getElementById('lb-mvp')!.innerHTML = mvp.length ? mvp.map((p, i) => `
    <tr><td>${i + 1}</td><td>${p.name} <small style="color:#64748b;">${p.team}</small></td><td style="text-align:right;color:#34d399;">${p.runs + p.wkts * 25}</td></tr>
  `).join('') : empty;
}

/* ==========================================================================
   ONLINE MATCHMAKING & PRIVATE ROOM + VOICE (PEERJS)
   ========================================================================== */
const ON: any = {
  room: null, host: false, me: null, opp: null,
  seq: 0, pending: null, quick: false,
  buf: [] as any[],
  clear() {
    this.room = null; this.host = false; this.me = null; this.opp = null;
    this.seq = 0; this.pending = null; this.quick = false; this.buf = [];
  }
};

let privPeer: any = null;
let privConn: any = null;
let voiceCall: any = null;
let localStream: MediaStream | null = null;
let remoteAudio: HTMLAudioElement | null = null;
let voiceMuted = false;

const QM: any = {
  state: 'idle',
  peer: null,
  conn: null,
  tm: null
};

function qmStatus(txt: string, ok = false) {
  const el = document.getElementById('qm-status');
  if (el) { el.textContent = txt; el.classList.toggle('ok', ok); }
}

function qmButtons(searching: boolean) {
  const f = document.getElementById('qm-find');
  const c = document.getElementById('qm-cancel');
  if (f) f.style.display = searching ? 'none' : 'block';
  if (c) c.style.display = searching ? 'block' : 'none';
  syncInvolved();
  renderQuickLobby();
}

function qmStop() {
  clearTimeout(QM.tm);
  try { if (QM.conn) QM.conn.close(); } catch { /* ignore */ }
  try { if (QM.peer) QM.peer.destroy(); } catch { /* ignore */ }
  QM.conn = null; QM.peer = null; QM.state = 'idle';
}

function qmIdle(msg: string) {
  qmStop();
  qmButtons(false);
  qmStatus(msg);
}

function olStatus(txt: string, ok = false) {
  const el = document.getElementById('ol-status');
  if (el) { el.textContent = txt; el.classList.toggle('ok', ok); }
}

function updateVoiceUI() {
  const live = !!localStream;
  document.querySelectorAll('.voice-row').forEach(r => r.classList.toggle('live', live));
  document.querySelectorAll('.voice-join-btn').forEach(b => {
    b.textContent = live ? '🔴 LEAVE VOICE' : '🎤 JOIN VOICE';
  });
  document.querySelectorAll('.voice-mute-btn').forEach(b => {
    (b as HTMLElement).style.display = live ? 'inline-flex' : 'none';
    b.textContent = voiceMuted ? '🔊 UNMUTE' : '🔇 MUTE';
  });
  const qv = document.getElementById('qm-voice-row');
  if (qv) qv.style.display = (ON.room && ON.quick) ? 'flex' : 'none';
}

function attachDataChannel(conn: any, isHost: boolean, isQuick: boolean) {
  ON.host = isHost;
  ON.quick = isQuick;
  ON.room = {
    emit(ev: string, data: any) {
      return new Promise<void>(res => {
        try { if (conn && conn.open) conn.send({ ev, data }); } catch { /* ignore */ }
        res();
      });
    }
  };
  conn.on('data', (pkt: any) => {
    if (!pkt || !pkt.ev) return;
    handleNetEvent(pkt.ev, pkt.data);
  });
  conn.on('close', () => {
    if (Match && Match.online && !Match.done) {
      showToast('Opponent disconnected!');
    }
    olLeave();
  });
}

function handleNetEvent(ev: string, data: any) {
  if (ev === 'sync') {
    AppState.p1Team = data.p1;
    AppState.p2Team = data.p2;
    AppState.format = data.fmt;
    OnlineInvolved = !!data.involved;
    renderPvp();
  } else if (ev === 'team') {
    AppState.p2Team = data.team;
    renderPvp();
  } else if (ev === 'start') {
    ON.me = ON.host ? data.p1 : data.p2;
    ON.opp = ON.host ? data.p2 : data.p1;
    ON.pending = { seed: data.seed, involved: !!data.involved };
    startMatch(data.p1, data.p2, data.fmt, false, false, true, data.batFirst);
  } else if (ev === 'bowl') {
    if (!Match || !Match.online) return;
    const pk = currentPick();
    pk.guess = data.guess;
    pk.bowled = true;
    renderMatch();
  } else if (ev === 'shot') {
    if (!Match || !Match.online) return;
    const pk = currentPick();
    playBall(data.shot, Match.guessOn ? pk.guess : null);
  }
}

function olCreate() {
  if (!window.Peer) return showToast('PeerJS offline — use Local Pass & Play');
  olLeave();
  const code = Math.random().toString(36).slice(2, 6).toUpperCase();
  const peer = new window.Peer(`wc26-room-${code}`);
  privPeer = peer;
  document.getElementById('ol-idle')!.style.display = 'none';
  document.getElementById('ol-room')!.style.display = 'flex';
  document.getElementById('ol-room-code')!.textContent = code;
  document.getElementById('ol-start')!.style.display = 'none';
  olStatus('Creating room…');

  peer.on('open', () => {
    olStatus(`Waiting for opponent to join ${code}…`);
    renderPvp();
  });
  peer.on('connection', (conn: any) => {
    privConn = conn;
    conn.on('open', () => {
      attachDataChannel(conn, true, false);
      conn.send({ ev: 'sync', data: { p1: AppState.p1Team, p2: AppState.p2Team, fmt: AppState.format, involved: OnlineInvolved } });
      olStatus('Opponent connected! Ready to start.', true);
      document.getElementById('ol-start')!.style.display = 'block';
      renderPvp();
    });
  });
  peer.on('call', (call: any) => answerVoiceCall(call));
  peer.on('error', () => olStatus('Connection error. Try again.'));
}

function olJoin() {
  if (!window.Peer) return showToast('PeerJS offline — use Local Pass & Play');
  const inp = document.getElementById('ol-code') as HTMLInputElement;
  const code = (inp?.value || '').trim().toUpperCase();
  if (code.length < 4) return showToast('Enter 4-character room code');
  olLeave();
  const peer = new window.Peer();
  privPeer = peer;
  document.getElementById('ol-idle')!.style.display = 'none';
  document.getElementById('ol-room')!.style.display = 'flex';
  document.getElementById('ol-room-code')!.textContent = code;
  document.getElementById('ol-start')!.style.display = 'none';
  olStatus(`Connecting to ${code}…`);

  peer.on('open', () => {
    const conn = peer.connect(`wc26-room-${code}`);
    privConn = conn;
    conn.on('open', () => {
      attachDataChannel(conn, false, false);
      olStatus('Connected to Host! Pick your P2 team.', true);
      renderPvp();
    });
  });
  peer.on('call', (call: any) => answerVoiceCall(call));
  peer.on('error', () => olStatus(`Could not reach room ${code}.`));
}

function olStart() {
  if (!ON.room || !ON.host) return;
  const seed = Math.floor(Math.random() * 1e9);
  const batFirst = Math.random() < 0.5 ? AppState.p1Team : AppState.p2Team;
  const payload = { p1: AppState.p1Team, p2: AppState.p2Team, fmt: AppState.format, involved: OnlineInvolved, seed, batFirst };
  ON.room.emit('start', payload);
  handleNetEvent('start', payload);
}

function olLeave() {
  stopVoice();
  try { if (privConn) privConn.close(); } catch { /* ignore */ }
  try { if (privPeer) privPeer.destroy(); } catch { /* ignore */ }
  privConn = null; privPeer = null;
  ON.clear();
  const idle = document.getElementById('ol-idle');
  const room = document.getElementById('ol-room');
  if (idle) idle.style.display = 'flex';
  if (room) room.style.display = 'none';
  const startBtn = document.getElementById('ol-start');
  if (startBtn) startBtn.style.display = 'none';
  renderPvp();
}

function qmFind() {
  if (!window.Peer) return showToast('PeerJS offline — use Local Pass & Play');
  qmStop();
  QM.state = 'searching';
  qmButtons(true);
  qmStatus('Searching global lobby…');
  const slotId = 'wc26-qm-lobby-1';
  const peer = new window.Peer(slotId);
  QM.peer = peer;

  peer.on('open', () => {
    qmStatus('Waiting in queue for opponent…');
  });
  peer.on('connection', (conn: any) => {
    QM.conn = conn;
    conn.on('open', () => {
      attachDataChannel(conn, true, true);
      qmStatus('Opponent found! Starting match…', true);
      updateVoiceUI();
    });
    conn.on('data', (pkt: any) => {
      if (pkt?.ev === 'qm_hello') {
        const p1 = AppState.onlineTeam || AppState.p1Team;
        let p2 = pkt.data.team;
        if (p2 === p1) p2 = TEAM_IDS.find(t => t !== p1) || 'AUS';
        const seed = Math.floor(Math.random() * 1e9);
        const batFirst = Math.random() < 0.5 ? p1 : p2;
        const payload = { p1, p2, fmt: AppState.format, involved: OnlineInvolved, seed, batFirst };
        conn.send({ ev: 'start', data: payload });
        handleNetEvent('start', payload);
      }
    });
  });
  peer.on('error', () => {
    // Slot taken -> join as guest
    try { peer.destroy(); } catch { /* ignore */ }
    const gPeer = new window.Peer();
    QM.peer = gPeer;
    gPeer.on('open', () => {
      const conn = gPeer.connect(slotId);
      QM.conn = conn;
      conn.on('open', () => {
        attachDataChannel(conn, false, true);
        conn.send({ ev: 'qm_hello', data: { team: AppState.onlineTeam || AppState.p1Team } });
        qmStatus('Matched with host! Launching…', true);
        updateVoiceUI();
      });
    });
    gPeer.on('call', (call: any) => answerVoiceCall(call));
    gPeer.on('error', () => qmIdle('Matchmaking unavailable right now. Try Private Room!'));
  });
  peer.on('call', (call: any) => answerVoiceCall(call));
}

function answerVoiceCall(call: any) {
  voiceCall = call;
  if (localStream) call.answer(localStream);
  else call.answer();
  call.on('stream', (stream: MediaStream) => {
    if (!remoteAudio) {
      remoteAudio = new Audio();
      remoteAudio.autoplay = true;
    }
    remoteAudio.srcObject = stream;
  });
}

async function toggleVoice() {
  if (localStream) {
    stopVoice();
    return;
  }
  try {
    localStream = await navigator.mediaDevices.getUserMedia({ audio: true });
    voiceMuted = false;
    const peer = privPeer || QM.peer;
    const conn = privConn || QM.conn;
    if (peer && conn && conn.peer) {
      const call = peer.call(conn.peer, localStream);
      if (call) answerVoiceCall(call);
    }
    updateVoiceUI();
    showToast('🎤 Voice chat active');
  } catch {
    showToast('Microphone permission denied');
  }
}

function stopVoice() {
  try { if (voiceCall) voiceCall.close(); } catch { /* ignore */ }
  try { if (localStream) localStream.getTracks().forEach(t => t.stop()); } catch { /* ignore */ }
  voiceCall = null; localStream = null; voiceMuted = false;
  updateVoiceUI();
}

function toggleMute() {
  if (!localStream) return;
  voiceMuted = !voiceMuted;
  localStream.getAudioTracks().forEach(t => { t.enabled = !voiceMuted; });
  updateVoiceUI();
}

/* ==========================================================================
   SAVE MANAGER, EXPORT & POPUPS
   ========================================================================== */
function openSave() {
  const L = AppState.lifetime;
  const el = document.getElementById('save-summary');
  if (el) {
    el.innerHTML = `
      <div><b>Matches Played:</b> ${L.matches} (W: ${L.wins} • L: ${L.losses} • Trophies: ${L.trophies})</div>
      <div><b>T20 World Cup:</b> ${Cup.data.T20 ? `${TEAMS[Cup.data.T20.me].name} (${Cup.data.T20.fx.filter((x: any) => x.res).length}/${Cup.data.T20.fx.length})` : 'Not started'}</div>
      <div><b>Test Championship:</b> ${Cup.data.WTC ? `${TEAMS[Cup.data.WTC.me].name} (${Cup.data.WTC.fx.filter((x: any) => x.res).length}/${Cup.data.WTC.fx.length})` : 'Not started'}</div>
      <div><b>Last Saved:</b> ${AppState.lastSaved || 'Just now'}</div>
    `;
  }
  openModal('modal-save');
}

function getSaveBundle() {
  return { app: AppState, cup: Cup.data.T20, wtc: Cup.data.WTC };
}

function applySaveBundle(bundle: any) {
  if (!bundle || !bundle.app) return false;
  AppState = Object.assign(AppState, bundle.app);
  sanitizeTeams();
  if (bundle.cup !== undefined) { Cup.data.T20 = bundle.cup; Cup.save('T20'); }
  if (bundle.wtc !== undefined) { Cup.data.WTC = bundle.wtc; Cup.save('WTC'); }
  saveState(true);
  renderHome();
  renderSquads();
  renderLeaders();
  refreshMenu();
  return true;
}

function exportJson() {
  const blob = new Blob([JSON.stringify(getSaveBundle(), null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `world-clash-2026-save.json`;
  a.click();
  showToast('📤 Exported JSON save!');
}

function handleImportJson(e: Event) {
  const file = (e.target as HTMLInputElement).files?.[0];
  if (!file) return;
  const r = new FileReader();
  r.onload = () => {
    try {
      const data = JSON.parse(String(r.result));
      if (applySaveBundle(data)) {
        openSave();
        showToast('📥 Save imported!');
      } else showToast('Invalid save file');
    } catch { showToast('Invalid JSON file'); }
  };
  r.readAsText(file);
}

function copySaveCode() {
  const code = btoa(unescape(encodeURIComponent(JSON.stringify(getSaveBundle()))));
  navigator.clipboard?.writeText(code).then(() => showToast('📋 Save code copied!'));
  const inp = document.getElementById('save-code-input') as HTMLInputElement;
  if (inp) inp.value = code;
}

function loadSaveCode() {
  const inp = document.getElementById('save-code-input') as HTMLInputElement;
  const raw = (inp?.value || '').trim();
  if (!raw) return showToast('Paste a save code first');
  try {
    const data = JSON.parse(decodeURIComponent(escape(atob(raw))));
    if (applySaveBundle(data)) {
      openSave();
      showToast('✔ Save code restored!');
    } else showToast('Invalid save code');
  } catch { showToast('Invalid save code'); }
}

function exportHtml() {
  try {
    const html = '<!doctype html>\n' + document.documentElement.outerHTML;
    const baked = html.replace('window.__BAKED_SAVE__ = null;', `window.__BAKED_SAVE__ = ${JSON.stringify(getSaveBundle())};`);
    const blob = new Blob([baked], { type: 'text/html' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'world-clash-2026-saved.html';
    a.click();
    showToast('📄 Saved HTML snapshot!');
  } catch {
    showToast('Use Export JSON or Copy Save Code');
  }
}

function resetAll() {
  openConfirm('RESET ALL PROGRESS?', 'This clears all match history, stats, custom XIs, and both tournament seasons.', () => {
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(Cup.keys.T20);
    localStorage.removeItem(Cup.keys.WTC);
    Cup.data = { T20: null, WTC: null };
    AppState = {
      p1Team: 'PAK', p2Team: 'AUS', onlineTeam: 'PAK', format: 'OV20', squadTab: 'PAK',
      rosterVersion: ROSTER_VERSION,
      formatRosters: {}, customRosters: {}, recentMatches: [], allTimeStats: {},
      lifetime: { matches: 0, wins: 0, losses: 0, trophies: 0 }, lastSaved: null
    };
    sanitizeTeams();
    saveState(true);
    closeModal('modal-save');
    renderHome();
    refreshMenu();
    showToast('🗑️ All progress reset');
  });
}

function popCard(kind: string, title: string, sub: string, buttons: { label: string; cls?: string; fn?: () => void }[]) {
  const layer = document.getElementById('popLayer');
  if (!layer) return;
  layer.classList.add('modal');
  layer.innerHTML = `
    <div class="pop-dim"></div>
    <div class="pop-card ${kind}">
      <div class="pop-t">${title}</div>
      <div class="pop-s">${sub}</div>
      ${buttons.map((b, i) => `<button class="btn ${b.cls || 'btn-green'}" data-popbtn="${i}">${b.label}</button>`).join('')}
    </div>
  `;
  layer.querySelectorAll('[data-popbtn]').forEach(btn => {
    btn.addEventListener('click', () => {
      clearBrkAuto();
      const idx = Number((btn as HTMLElement).dataset.popbtn);
      layer.classList.remove('modal');
      layer.innerHTML = '';
      buttons[idx]?.fn?.();
      if (Match && !Match.done) {
        renderMatch();
        if (Match.aiOnly && kind === 'brk' && !Match.waitDecision && !Match.brk) {
          setAutoSpeed(LastAutoSpeed || 500);
        }
      }
    });
  });
}

/* ==========================================================================
   INITIALIZATION & EVENT DELEGATION
   ========================================================================== */
let _initialized = false;

export function initWorldClash(): () => void {
  if (_initialized) return () => {};
  _initialized = true;

  loadState();
  Cup.load();
  refreshMenu();
  renderHome();
  renderQuickLobby();
  renderPvp();

  const onClick = (e: MouseEvent) => {
    const target = e.target as HTMLElement;

    // Splash dismiss
    const splash = target.closest('#splash');
    if (splash) {
      splash.classList.add('out');
      SoundFX.play('click');
      setTimeout(() => { splash.remove(); }, 320);
      return;
    }

    // Menu tiles
    const goEl = target.closest('[data-go]') as HTMLElement | null;
    if (goEl) {
      const go = goEl.dataset.go!;
      if (go === 'save') { openSave(); return; }
      switchView(go);
      return;
    }

    // Cup view internal handlers
    const cupView = target.closest('#view-cup');
    if (cupView) {
      const modeBtn = target.closest('[data-cup-mode]') as HTMLElement | null;
      if (modeBtn) {
        Cup.setMode(modeBtn.dataset.cupMode as CupMode);
        return;
      }
      const pk = target.closest('[data-pick]') as HTMLElement | null;
      if (pk) { Cup.start(pk.dataset.pick!); return; }
      const tb = target.closest('[data-tab]') as HTMLElement | null;
      if (tb) { Cup.tab = tb.dataset.tab!; Cup.render(); return; }
      const act = target.closest('[data-act]') as HTMLElement | null;
      if (act) {
        const a = act.dataset.act;
        const S = Cup.s();
        const cur = Cup.cur();
        if (a === 'play' && cur && S) {
          const opp = cur.a === S.me ? cur.b : cur.a;
          openPreMatchTactics({ p1: S.me, p2: opp, fmt: Cup.mode === 'WTC' ? 'TEST' : 'OV20', isCup: true, isPvp: false, cupMatch: { ...cur, cupMode: Cup.mode } });
        } else if (a === 'sim' && cur) {
          if (S) {
            const subs = autoSubInjuredInRoster(S.me, Cup.mode, S);
            if (subs.length) showToast(`🏥 Auto-subbed injured: ${subs[0]}`);
          }
          const r = Cup.sim(cur);
          Cup.apply(cur, r);
          if (S && S.champ === S.me) { AppState.lifetime.trophies++; saveState(true); }
          Cup.render();
          showToast(r.txt);
        } else if (a === 'watch' && cur) {
          Cup.watch(cur);
        } else if (a === 'toMe') {
          Cup.simToMine();
        } else if (a === 'reset') {
          openConfirm(`NEW ${Cup.mode} SEASON?`, 'Reset the current tournament season and pick a nation?', () => {
            Cup.setS(null);
            Cup.save();
            Cup.render();
          });
        }
        return;
      }
      const sqTeamBtn = target.closest('[data-cup-sqteam]') as HTMLElement | null;
      if (sqTeamBtn) { Cup.squadTeam = sqTeamBtn.dataset.cupSqteam!; Cup.squadSel = null; Cup.render(); return; }
      if (target.closest('[data-cup-autofit]') && Cup.s()) {
        const S = Cup.s();
        const subs = autoSubInjuredInRoster(S.me, Cup.mode, S);
        saveState(true); Cup.save(); Cup.render();
        showToast(subs.length ? `🏥 Replaced injured: ${subs.join(', ')}` : '✅ Playing XI already injury-free!');
        return;
      }
      const cupSwapEl = target.closest('[data-cup-swap]') as HTMLElement | null;
      if (cupSwapEl && Cup.s()) {
        const S = Cup.s();
        const idx = Number(cupSwapEl.dataset.cupSwap);
        if (idx < 0 || Cup.squadSel === idx) { Cup.squadSel = null; Cup.render(); return; }
        if (Cup.squadSel === null) { Cup.squadSel = idx; Cup.render(); return; }
        const fk: 'T20' | 'TEST' = Cup.mode === 'WTC' ? 'TEST' : 'T20';
        const roster = AppState.formatRosters[S.me][fk]!;
        const tmp = roster[Cup.squadSel]; roster[Cup.squadSel] = roster[idx]; roster[idx] = tmp;
        Cup.squadSel = null;
        saveState(true); Cup.render();
        showToast('Updated tournament XI!');
        return;
      }
      if (target.closest('#cup-stop-watch')) { Cup.stop(); Cup.render(); return; }
      const spdBtn = target.closest('.spd [data-spd]') as HTMLElement | null;
      if (spdBtn && Cup.live) {
        Cup.live.speed = Number(spdBtn.dataset.spd);
        if (Cup.live.speed > 0) Cup.tick();
        else { clearTimeout(Cup.tm); Cup.renderLive(); }
        return;
      }
      if (target.closest('[data-cont-brk]') && Cup.live) {
        Cup.live.breakCard = null;
        if (Cup.live.speed > 0) Cup.tick();
        else { clearTimeout(Cup.tm); Cup.renderLive(); }
        return;
      }
      if (target.closest('.spd [data-skip-over]')) { Cup.skipOver(); return; }
      if (target.closest('.spd [data-skip]')) { Cup.skipLive(); return; }
      const cardEl = target.closest('[data-card]') as HTMLElement | null;
      if (cardEl) { Cup.card(Number(cardEl.dataset.card)); return; }
    }

    // Back / Fullscreen / Lobby buttons
    if (target.closest('#btn-back')) { switchView('menu'); return; }
    if (target.closest('#btn-fs')) {
      if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
      else document.exitFullscreen?.().catch(() => {});
      return;
    }
    if (target.closest('#ol-create')) { olCreate(); return; }
    if (target.closest('#ol-join')) { olJoin(); return; }
    if (target.closest('#ol-start')) { olStart(); return; }
    if (target.closest('#ol-leave')) { olLeave(); return; }
    if (target.closest('#qm-find')) { qmFind(); return; }
    if (target.closest('#qm-cancel')) { qmIdle('Search cancelled.'); return; }

    // Generic data-action delegation
    const el = target.closest('[data-action]') as HTMLElement | null;
    if (!el) return;
    const action = el.dataset.action;
    if (!action) return;

    switch (action) {
      case 'switch-view':
        switchView(el.dataset.view!);
        break;
      case 'open-save':
        openSave();
        break;
      case 'toggle-sfx': {
        SoundFX.enabled = !SoundFX.enabled;
        el.textContent = SoundFX.enabled ? '🔊 SFX ON' : '🔇 SFX OFF';
        if (SoundFX.enabled) SoundFX.play('click');
        break;
      }
      case 'open-picker':
        openTeamPicker(el.dataset.slot!);
        break;
      case 'pick-team':
        pickTeam(el.dataset.tid!);
        break;
      case 'close-modal':
        closeModal(el.dataset.modal!);
        break;
      case 'set-format': {
        if (ON.room && !ON.host) return;
        AppState.format = el.dataset.fmt!;
        saveState(true);
        syncFormatPills();
        renderHome();
        if (ON.room && ON.host) {
          ON.room.emit('sync', { p1: AppState.p1Team, p2: AppState.p2Team, fmt: AppState.format, involved: OnlineInvolved }).catch(() => {});
        }
        break;
      }
      case 'swap-teams': {
        const tmp = AppState.p1Team;
        AppState.p1Team = AppState.p2Team;
        AppState.p2Team = tmp;
        saveState(true);
        renderHome();
        break;
      }
      case 'play-match':
        openPreMatchTactics({ p1: AppState.p1Team, p2: AppState.p2Team, fmt: AppState.format, isCup: false, isPvp: false });
        break;
      case 'watch-ai-sim': {
        const bf = Math.random() < 0.5 ? AppState.p1Team : AppState.p2Team;
        startMatch(AppState.p1Team, AppState.p2Team, AppState.format, true, false, false, bf);
        break;
      }
      case 'start-pvp':
        openPreMatchTactics({ p1: AppState.p1Team, p2: AppState.p2Team, fmt: AppState.format, isCup: false, isPvp: true });
        break;
      case 'tac-cancel-swap':
        if (TacCtx) { TacCtx.selIdx = null; renderPreMatchTactics(); }
        break;
      case 'tac-swap': {
        if (!TacCtx) break;
        const idx = Number(el.dataset.pidx);
        const fmtKey: 'T20' | 'TEST' = TacCtx.fmt === 'TEST' ? 'TEST' : 'T20';
        const roster = AppState.formatRosters[TacCtx.p1][fmtKey]!;
        if (TacCtx.selIdx === null) { TacCtx.selIdx = idx; renderPreMatchTactics(); }
        else if (TacCtx.selIdx === idx) { TacCtx.selIdx = null; renderPreMatchTactics(); }
        else {
          const tmp = roster[TacCtx.selIdx]; roster[TacCtx.selIdx] = roster[idx]; roster[idx] = tmp;
          TacCtx.selIdx = null;
          saveState(true);
          renderPreMatchTactics();
        }
        break;
      }
      case 'tac-fix-inj': {
        if (!TacCtx || !TacCtx.isCup) break;
        const cMode: CupMode = TacCtx.cupMatch?.cupMode || (TacCtx.fmt === 'TEST' ? 'WTC' : 'T20');
        const S = Cup.s(cMode);
        if (S) {
          const subs = autoSubInjuredInRoster(TacCtx.p1, cMode, S);
          saveState(true);
          renderPreMatchTactics();
          if (subs.length) showToast(`🏥 Auto-subbed: ${subs.join(', ')}`);
        }
        break;
      }
      case 'tac-order-xi': {
        if (!TacCtx) break;
        const prevTab = AppState.squadTab, prevFmt = SquadFormatTab;
        AppState.squadTab = TacCtx.p1;
        SquadFormatTab = TacCtx.fmt === 'TEST' ? 'TEST' : 'T20';
        autoOrderSquad();
        AppState.squadTab = prevTab; SquadFormatTab = prevFmt;
        TacCtx.selIdx = null;
        renderPreMatchTactics();
        break;
      }
      case 'tac-best-xi': {
        if (!TacCtx) break;
        const prevTab = AppState.squadTab, prevFmt = SquadFormatTab;
        AppState.squadTab = TacCtx.p1;
        SquadFormatTab = TacCtx.fmt === 'TEST' ? 'TEST' : 'T20';
        autoBuildBestXI();
        if (TacCtx.isCup) {
          const cMode: CupMode = TacCtx.cupMatch?.cupMode || (TacCtx.fmt === 'TEST' ? 'WTC' : 'T20');
          const S = Cup.s(cMode);
          if (S) autoSubInjuredInRoster(TacCtx.p1, cMode, S);
        }
        AppState.squadTab = prevTab; SquadFormatTab = prevFmt;
        TacCtx.selIdx = null;
        saveState(true);
        renderPreMatchTactics();
        break;
      }
      case 'tac-reset-xi': {
        if (!TacCtx) break;
        const prevTab = AppState.squadTab, prevFmt = SquadFormatTab;
        AppState.squadTab = TacCtx.p1;
        SquadFormatTab = TacCtx.fmt === 'TEST' ? 'TEST' : 'T20';
        resetTeamRoster();
        AppState.squadTab = prevTab; SquadFormatTab = prevFmt;
        TacCtx.selIdx = null;
        renderPreMatchTactics();
        break;
      }
      case 'tac-proceed': {
        if (!TacCtx) break;
        const c = TacCtx;
        closeModal('modal-tactics');
        TacCtx = null;
        openToss(c.p1, c.p2, c.fmt, c.isCup, c.isPvp, c.cupMatch);
        break;
      }
      case 'toss-call':
        handleTossCall(el.dataset.call!);
        break;
      case 'toss-choice':
        handleTossChoice(el.dataset.choice!);
        break;
      case 'shot':
        onShotSelect(el.dataset.shot!);
        break;
      case 'pick-go':
        onPickGo();
        break;
      case 'toggle-sim-view':
        if (Match) { Match.simView = !Match.simView; renderMatch(); }
        break;
      case 'declare':
        declareNow();
        break;
      case 'open-live-card':
        openLiveScorecard();
        break;
      case 'sim-ai-ball':
        simAiBall();
        break;
      case 'sim-ai-over':
        simAiOver();
        break;
      case 'sim-ai-5overs':
        simAiMultiOvers(5);
        break;
      case 'sim-ai-innings':
        simAiInnings();
        break;
      case 'set-auto-speed':
        setAutoSpeed(Number(el.dataset.spd));
        break;
      case 'view-saved-card': {
        const rec = AppState.recentMatches[Number(el.dataset.idx)];
        if (rec) openScorecard(rec, true);
        break;
      }
      case 'sc-inn':
        renderScorecardTab(Number(el.dataset.inn));
        break;
      case 'rematch': {
        if (!ScRecord || !ScRecord.rematchCfg) break;
        const c = ScRecord.rematchCfg;
        closeModal('modal-scorecard');
        if (c.aiOnly) {
          const bf = Math.random() < 0.5 ? c.p1 : c.p2;
          startMatch(c.p1, c.p2, c.fmt, true, c.isCup, c.isPvp, bf);
        } else {
          openPreMatchTactics({ p1: c.p1, p2: c.p2, fmt: c.fmt, isCup: c.isCup, isPvp: c.isPvp });
        }
        break;
      }
      case 'squad-tab':
        AppState.squadTab = el.dataset.tid!;
        SquadSel = null;
        renderSquads();
        break;
      case 'squad-fmt':
        SquadFormatTab = el.dataset.sqfmt as 'T20' | 'TEST';
        SquadSel = null;
        renderSquads();
        break;
      case 'squad-role-filter':
        SquadRoleFilter = el.dataset.role as any;
        renderSquads();
        break;
      case 'squad-cancel-swap':
        SquadSel = null;
        renderSquads();
        break;
      case 'squad-swap': {
        const idx = Number(el.dataset.pidx);
        if (SquadSel === null) {
          SquadSel = idx;
          renderSquads();
        } else if (SquadSel === idx) {
          SquadSel = null;
          renderSquads();
        } else {
          const roster = AppState.formatRosters[AppState.squadTab][SquadFormatTab]!;
          const tmp = roster[SquadSel];
          roster[SquadSel] = roster[idx];
          roster[idx] = tmp;
          SquadSel = null;
          saveState(true);
          renderSquads();
          showToast('Swapped player position!');
        }
        break;
      }
      case 'auto-order-squad':
        autoOrderSquad();
        break;
      case 'auto-best-xi':
        autoBuildBestXI();
        break;
      case 'reset-team-roster':
        resetTeamRoster();
        break;
      case 'copy-room-code': {
        const code = document.getElementById('ol-room-code')?.textContent || '';
        navigator.clipboard?.writeText(code).then(() => showToast(`Copied room code ${code}`));
        break;
      }
      case 'toggle-voice':
        toggleVoice();
        break;
      case 'toggle-mute':
        toggleMute();
        break;
      case 'manual-save':
        saveState(false);
        openSave();
        break;
      case 'export-json':
        exportJson();
        break;
      case 'import-json':
        document.getElementById('file-import')?.click();
        break;
      case 'export-html':
        exportHtml();
        break;
      case 'copy-save-code':
        copySaveCode();
        break;
      case 'load-save-code':
        loadSaveCode();
        break;
      case 'reset-all':
        resetAll();
        break;
    }
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      document.querySelectorAll('.modal-mask.open').forEach(m => m.classList.remove('open'));
      return;
    }
    const matchView = document.getElementById('view-match');
    if (!matchView || !matchView.classList.contains('active') || !Match || Match.done) return;
    if (['INPUT', 'TEXTAREA'].includes((document.activeElement?.tagName || '').toUpperCase())) return;
    const keys = Object.keys(SHOTS);
    if (e.key === '1' && keys[0]) onShotSelect(keys[0]);
    else if (e.key === '2' && keys[1]) onShotSelect(keys[1]);
    else if (e.key === '3' && keys[2]) onShotSelect(keys[2]);
    else if (e.key === '4' && keys[3]) onShotSelect(keys[3]);
    else if (e.key === 'Enter' || e.key === ' ') {
      const go = document.getElementById('m-pick-go') as HTMLButtonElement | null;
      if (go && go.style.display !== 'none' && !go.disabled) {
        e.preventDefault();
        onPickGo();
      }
    }
  };

  const onChange = (e: Event) => {
    const target = e.target as HTMLInputElement;
    if (!target || !target.classList.contains('chk-involved')) return;
    if (QM.state !== 'idle' || (!!(ON.room || privPeer) && !ON.host)) {
      syncInvolved();
      return;
    }
    OnlineInvolved = !!target.checked;
    syncInvolved();
    if (ON.room && ON.host) {
      ON.room.emit('sync', { p1: AppState.p1Team, p2: AppState.p2Team, fmt: AppState.format, involved: OnlineInvolved }).catch(() => {});
    }
  };

  (window as any).handleImportJson = handleImportJson;
  document.addEventListener('click', onClick);
  document.addEventListener('change', onChange);
  document.addEventListener('keydown', onKeyDown);

  return () => {
    document.removeEventListener('click', onClick);
    document.removeEventListener('change', onChange);
    document.removeEventListener('keydown', onKeyDown);
    stopAutoSim();
    Cup.stop();
    _initialized = false;
  };
}
