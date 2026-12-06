// Project Sherlock v3 — Mobile-First Co-op Detective Controller
import { World3D } from './world3d.js';
import { NetworkManager } from './network.js';
import { SoundFX } from './audio.js';
import { renderMinimap, InteractiveMapView } from './mapUI.js';
import { LOCATIONS, CHAPTERS, EVIDENCE, SUSPECTS, NPCS, PUZZLES, SOLUTION } from './storyData.js';
import { CONFIG, saveCloudConfig } from './config.js';

const DEFAULT_STATE = () => ({
  chapter: 1,
  collectedEvidence: [],
  examinedEvidence: [],
  talkedNpcs: [],
  solvedPuzzles: [],
  hypotheses: [
    { id: 'h_init', suspect: 'Dr. Elena Vance', evidence: 'Altered Freight Register', note: 'Woman in silver coat argued with Mercer at midnight.', status: 'unresolved' }
  ],
  weatherMode: 'day',
  activityFeed: ['Case #409 opened at Central Police HQ.'],
  chat: [],
  completed: false,
  endingText: ''
});

class SherlockGame {
  constructor() {
    this.state = DEFAULT_STATE();
    this.sfx = new SoundFX();
    this.world = new World3D(document.getElementById('canvas-container'), {
      onCrash: (intensity) => {
        this.sfx.crash(intensity);
        if (navigator.vibrate) navigator.vibrate(Math.min(90, Math.round(intensity * 55)));
      }
    });

    this.net = new NetworkManager({
      onPartnerMove: (p) => this.world.updatePartner(p),
      onChatMessage: (m) => this.receiveChat(m),
      onStateSync: (s) => this.applyRemoteState(s),
      onConnected: () => this.toast('Partner Room Connected')
    });

    this.joyX = 0;
    this.joyY = 0;
    this.lookTouchId = null;
    this.lastLookX = 0;
    this.lastLookY = 0;
    this.mouseLooking = false;
    this.activeInteractable = null;
    this.lastLocText = '';
    this.lastInteractKey = '';
    this.narratorVoice = false;
    this.started = false;
    this.minimapTimer = 0;
    this.selectedMapLoc = LOCATIONS[0];
    this.inGameMinutes = 14 * 60 + 30; // Starts 14:30 bright afternoon

    this.bindLobby();
    this.bindControls();
    this.bindUI();

    this.lastTime = performance.now();
    requestAnimationFrame((t) => this.loop(t));
  }

  requestMobileFullscreen() {
    const el = document.documentElement;
    if (document.fullscreenElement || document.webkitFullscreenElement) {
      if (document.exitFullscreen) document.exitFullscreen().catch(() => {});
      else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
      return;
    }
    const fn = el.requestFullscreen || el.webkitRequestFullscreen || el.msRequestFullscreen;
    if (fn) {
      Promise.resolve(fn.call(el)).then(() => {
        setTimeout(() => this.world.onResize(), 200);
      }).catch(() => {
        this.toast('Tip: Use browser "Add to Home Screen" for full-screen mode.');
      });
    }
  }

  bindLobby() {
    const sbUrl = document.getElementById('sb-url');
    const sbKey = document.getElementById('sb-key');
    sbUrl.value = CONFIG.SUPABASE_URL;
    sbKey.value = CONFIG.SUPABASE_ANON_KEY;

    document.getElementById('btn-lobby-fs').onclick = () => this.requestMobileFullscreen();

    document.getElementById('btn-save-cloud').onclick = () => {
      saveCloudConfig(sbUrl.value, sbKey.value);
      this.toast('Cloud Keys Saved!');
    };

    document.getElementById('btn-create-room').onclick = async () => {
      this.sfx.ensureCtx();
      const name = document.getElementById('inp-name').value.trim() || 'Detective A';
      const code = (document.getElementById('inp-room').value.trim() || Math.random().toString(36).substring(2, 7)).toUpperCase();
      const avatar = document.getElementById('inp-avatar').value;
      document.getElementById('inp-room').value = code;
      this.world.setAvatarChoice(avatar);
      try {
        const res = await this.net.createRoom(code, name, DEFAULT_STATE());
        this.startSession(res.state, code, res.resumed);
      } catch (e) { this.toast(e.message); }
    };

    document.getElementById('btn-join-room').onclick = async () => {
      this.sfx.ensureCtx();
      const name = document.getElementById('inp-name').value.trim() || 'Detective B';
      const code = document.getElementById('inp-room').value.trim().toUpperCase();
      const avatar = document.getElementById('inp-avatar').value;
      if (!code) return this.toast('Enter Room Code first.');
      this.world.setAvatarChoice(avatar);
      try {
        const res = await this.net.joinRoom(code, name);
        this.startSession(res.state, code, true);
      } catch (e) { this.toast(e.message); }
    };
  }

  startSession(loadedState, roomCode, resumed) {
    this.state = { ...DEFAULT_STATE(), ...loadedState };
    this.started = true;
    document.getElementById('lobby-overlay').classList.add('hidden');
    document.getElementById('hud').classList.remove('hidden');
    document.getElementById('hud-room-code').textContent = roomCode;
    this.world.setWeatherMode(this.state.weatherMode || 'day');
    this.sfx.setRain(this.state.weatherMode === 'rain');
    this.refreshChapterUI();
    this.showNarrator(this.getCurrentChapter().narrator);
    this.toast(resumed ? 'Investigation Resumed!' : 'Investigation Started!');

    // Auto-attempt mobile fullscreen on start tap (if supported)
    if (!document.fullscreenElement && !document.webkitFullscreenElement) {
      const fn = document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen;
      if (fn) Promise.resolve(fn.call(document.documentElement)).catch(() => {});
    }

    setInterval(() => {
      if (this.started) this.net.saveProgress(this.state);
    }, CONFIG.AUTOSAVE_INTERVAL_MS);
  }

  bindControls() {
    const zone = document.getElementById('joystick-zone');
    const knob = document.getElementById('joystick-knob');
    let joyTouchId = null;
    const maxR = 38;

    zone.addEventListener('touchstart', (e) => {
      e.preventDefault();
      const t = e.changedTouches[0];
      joyTouchId = t.identifier;
      this.updateJoystick(t, zone, knob, maxR);
    }, { passive: false });

    zone.addEventListener('touchmove', (e) => {
      e.preventDefault();
      for (const t of e.changedTouches) {
        if (t.identifier === joyTouchId) this.updateJoystick(t, zone, knob, maxR);
      }
    }, { passive: false });

    const resetJoy = (e) => {
      for (const t of e.changedTouches) {
        if (t.identifier === joyTouchId) {
          joyTouchId = null;
          this.joyX = 0; this.joyY = 0;
          knob.style.transform = 'translate(0px, 0px)';
        }
      }
    };
    zone.addEventListener('touchend', resetJoy);
    zone.addEventListener('touchcancel', resetJoy);

    // Touch look on right side of screen
    const canvas = document.getElementById('canvas-container');
    canvas.addEventListener('touchstart', (e) => {
      for (const t of e.changedTouches) {
        if (t.clientX > window.innerWidth * 0.30 && this.lookTouchId === null) {
          this.lookTouchId = t.identifier;
          this.lastLookX = t.clientX;
          this.lastLookY = t.clientY;
        }
      }
    });
    canvas.addEventListener('touchmove', (e) => {
      for (const t of e.changedTouches) {
        if (t.identifier === this.lookTouchId) {
          const dx = t.clientX - this.lastLookX;
          const dy = t.clientY - this.lastLookY;
          this.world.yaw -= dx * 0.0055;
          this.world.pitch = Math.max(-0.48, Math.min(0.42, this.world.pitch - dy * 0.0038));
          this.lastLookX = t.clientX;
          this.lastLookY = t.clientY;
        }
      }
    });
    const endLook = (e) => {
      for (const t of e.changedTouches) {
        if (t.identifier === this.lookTouchId) this.lookTouchId = null;
      }
    };
    canvas.addEventListener('touchend', endLook);
    canvas.addEventListener('touchcancel', endLook);

    // Mouse look & WASD fallback for desktop testing
    canvas.addEventListener('mousedown', (e) => {
      this.mouseLooking = true;
      this.lastLookX = e.clientX;
      this.lastLookY = e.clientY;
    });
    window.addEventListener('mousemove', (e) => {
      if (!this.mouseLooking) return;
      const dx = e.clientX - this.lastLookX;
      const dy = e.clientY - this.lastLookY;
      this.world.yaw -= dx * 0.005;
      this.world.pitch = Math.max(-0.48, Math.min(0.42, this.world.pitch - dy * 0.0035));
      this.lastLookX = e.clientX;
      this.lastLookY = e.clientY;
    });
    window.addEventListener('mouseup', () => { this.mouseLooking = false; });

    const keys = {};
    window.addEventListener('keydown', (e) => {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;
      keys[e.key.toLowerCase()] = true;
      this.syncKeys(keys);
    });
    window.addEventListener('keyup', (e) => {
      keys[e.key.toLowerCase()] = false;
      this.syncKeys(keys);
    });
  }

  syncKeys(keys) {
    this.joyX = (keys['d'] || keys['arrowright'] ? 1 : 0) - (keys['a'] || keys['arrowleft'] ? 1 : 0);
    this.joyY = (keys['s'] || keys['arrowdown'] ? 1 : 0) - (keys['w'] || keys['arrowup'] ? 1 : 0);
  }

  updateJoystick(touch, zone, knob, maxR) {
    const rect = zone.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = touch.clientX - cx;
    let dy = touch.clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) { dx = (dx / dist) * maxR; dy = (dy / dist) * maxR; }
    knob.style.transform = `translate(${dx}px, ${dy}px)`;
    this.joyX = dx / maxR;
    this.joyY = dy / maxR;
  }

  bindUI() {
    const closeModal = () => document.getElementById('modal-overlay').classList.add('hidden');

    document.getElementById('btn-fullscreen').onclick = () => this.requestMobileFullscreen();
    window.addEventListener('fullscreenchange', () => setTimeout(() => this.world.onResize(), 150));

    document.getElementById('btn-cam').onclick = () => {
      const m = this.world.toggleCamera();
      this.toast(m === 'first' ? 'First-Person Camera' : 'Third-Person Camera');
    };
    document.getElementById('btn-car').onclick = () => {
      const res = this.world.toggleCar();
      const hornBtn = document.getElementById('btn-horn');
      if (res.msg) this.toast(res.msg);
      else {
        hornBtn.classList.toggle('hidden', !res.inCar);
        this.toast(res.inCar ? `Driving ${res.carName}` : 'Exited Vehicle');
      }
    };
    document.getElementById('btn-horn').onclick = () => this.sfx.horn();
    document.getElementById('btn-interact').onclick = () => this.handleInteract();
    document.getElementById('btn-share-status').onclick = () => this.shareMyStatus();
    document.getElementById('btn-open-menu').onclick = () => this.openModal('journal');
    document.getElementById('hud-pill-toggle').onclick = () => this.openModal('journal');
    document.getElementById('minimap-canvas').onclick = () => this.openModal('map');
    document.getElementById('btn-open-chat').onclick = () => this.openModal('chat');

    document.getElementById('btn-close-modal').onclick = closeModal;
    document.getElementById('modal-overlay').onclick = (e) => {
      if (e.target.id === 'modal-overlay') closeModal();
    };

    document.querySelectorAll('.tab-btn').forEach((btn) => {
      btn.onclick = () => this.renderModalTab(btn.dataset.tab);
    });
  }

  handleInteract() {
    if (!this.activeInteractable) return;
    const { type, data } = this.activeInteractable;
    if (type === 'evidence') {
      if (!this.state.collectedEvidence.includes(data.id)) {
        this.state.collectedEvidence.push(data.id);
        this.sfx.clueFound();
        this.logActivity(`${this.net.playerName} discovered [${data.tag}] ${data.name}`);
        this.toast(`Clue Found: ${data.name}`);
        this.checkChapterProgress();
        this.syncAndSave();
      }
    } else if (type === 'npc') {
      if (!this.state.talkedNpcs.includes(data.id)) {
        this.state.talkedNpcs.push(data.id);
        this.logActivity(`${this.net.playerName} interviewed ${data.name}`);
        this.syncAndSave();
      }
      this.openNpcDialogue(data);
    }
  }

  openNpcDialogue(npc) {
    document.getElementById('modal-overlay').classList.remove('hidden');
    const body = document.getElementById('modal-body');
    body.innerHTML = `
      <div class="card">
        <h3 class="gold">${npc.name}</h3>
        <span class="muted">${npc.role}</span>
      </div>
      <div id="npc-answer" class="card">Select a question to interrogate ${npc.name}:</div>
      <div class="col-gap">
        ${npc.dialogue.map((d, i) => `<button class="btn-secondary q-btn" data-idx="${i}">"${d.q}"</button>`).join('')}
      </div>
    `;
    body.querySelectorAll('.q-btn').forEach((b) => {
      b.onclick = () => {
        const d = npc.dialogue[b.dataset.idx];
        document.getElementById('npc-answer').innerHTML = `<strong class="neon-cyan">${npc.name}:</strong> "${d.a}"`;
      };
    });
  }

  formatGameTime() {
    const mins = Math.floor(this.inGameMinutes) % (24 * 60);
    const hh = String(Math.floor(mins / 60)).padStart(2, '0');
    const mm = String(mins % 60).padStart(2, '0');
    return `${hh}:${mm}`;
  }

  shareMyStatus() {
    const chap = this.getCurrentChapter();
    const loc = this.world.getCurrentLocationName();
    const latestClue = this.state.collectedEvidence.length
      ? EVIDENCE.find((e) => e.id === this.state.collectedEvidence[this.state.collectedEvidence.length - 1])?.name
      : 'None yet';
    const report =
      `PLAYER: ${this.net.playerName}\n` +
      `LOCATION: ${loc} (${Math.round(this.world.player.position.x)}, ${Math.round(this.world.player.position.z)})\n` +
      `IN-GAME TIME: ${this.formatGameTime()} • ${this.world.inCar ? 'Driving' : 'On Foot'}\n` +
      `CHAPTER: ${chap.title}\n` +
      `DISCOVERED: ${this.state.collectedEvidence.length}/${EVIDENCE.length} clues (Latest: ${latestClue})\n` +
      `PUZZLES SOLVED: ${this.state.solvedPuzzles.length}/${PUZZLES.length}\n` +
      `REMAINING: ${chap.unknown}\n` +
      `NEXT STEP: ${chap.lead}`;

    const msgObj = {
      sender: this.net.playerName,
      text: report,
      isReport: true,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };
    this.state.chat.push(msgObj);
    this.logActivity(`${this.net.playerName} shared Status from ${loc}`);
    this.net.broadcastChat(msgObj);
    this.syncAndSave();
    this.toast('Status Report Sent to Partner!');
  }

  sendQuickShare(text) {
    const msgObj = {
      sender: this.net.playerName,
      text,
      isReport: true,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };
    this.state.chat.push(msgObj);
    this.net.broadcastChat(msgObj);
    this.syncAndSave();
    this.toast('Shared with Partner!');
  }

  receiveChat(msgObj) {
    this.state.chat.push(msgObj);
    this.toast(`Message from ${msgObj.sender}`);
    if (document.getElementById('chat-messages')) this.renderModalTab('chat');
  }

  applyRemoteState(remote) {
    const prevWeather = this.state.weatherMode;
    this.state = { ...this.state, ...remote };
    if (remote.weatherMode && remote.weatherMode !== prevWeather) {
      this.world.setWeatherMode(remote.weatherMode);
      this.sfx.setRain(remote.weatherMode === 'rain');
    }
    this.refreshChapterUI();
  }

  syncAndSave() {
    this.net.broadcastState(this.state);
    this.net.saveProgress(this.state);
  }

  logActivity(text) {
    this.state.activityFeed.unshift(text);
    if (this.state.activityFeed.length > 25) this.state.activityFeed.pop();
  }

  getCurrentChapter() {
    return CHAPTERS.find((c) => c.id === this.state.chapter) || CHAPTERS[CHAPTERS.length - 1];
  }

  checkChapterProgress() {
    const chap = this.getCurrentChapter();
    const cond = chap.unlockCondition;
    if (!cond || cond.finished) return;
    const evOk = !cond.evidenceCount || this.state.collectedEvidence.length >= cond.evidenceCount;
    const puzOk = !cond.puzzlesSolved || this.state.solvedPuzzles.length >= cond.puzzlesSolved;
    if (evOk && puzOk && this.state.chapter < CHAPTERS.length) {
      this.state.chapter += 1;
      const next = this.getCurrentChapter();
      this.logActivity(`Unlocked ${next.title}`);
      this.showNarrator(next.narrator);
      this.refreshChapterUI();
    }
  }

  refreshChapterUI() {
    document.getElementById('hud-chapter').textContent = `CH ${this.state.chapter}`;
  }

  showNarrator(text) {
    const bar = document.getElementById('narrator-bar');
    bar.textContent = text;
    bar.classList.remove('hidden');
    if (this.narratorVoice && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(new SpeechSynthesisUtterance(text));
    }
    clearTimeout(this.narratorTimer);
    this.narratorTimer = setTimeout(() => bar.classList.add('hidden'), 7500);
  }

  openModal(tab) {
    document.getElementById('modal-overlay').classList.remove('hidden');
    this.renderModalTab(tab);
  }

  renderModalTab(tab) {
    document.querySelectorAll('.tab-btn').forEach((b) => b.classList.toggle('active', b.dataset.tab === tab));
    const body = document.getElementById('modal-body');

    if (tab === 'journal') {
      const chap = this.getCurrentChapter();
      const knownList = this.state.collectedEvidence.map((id) => EVIDENCE.find((e) => e.id === id)?.name).filter(Boolean);
      body.innerHTML = `
        <div class="card">
          <h3 class="gold">${chap.title}</h3>
          <p class="muted" style="margin-top:4px;">${chap.narrator}</p>
        </div>
        <div class="card"><strong class="success">WHAT WE KNOW:</strong><p>${chap.known}</p><p class="muted-xs" style="margin-top:4px;">Evidence Collected (${knownList.length}/${EVIDENCE.length}): ${knownList.length ? knownList.join(', ') : 'None yet'}</p></div>
        <div class="card"><strong class="danger">WHAT REMAINS UNKNOWN:</strong><p>${chap.unknown}</p></div>
        <div class="card"><strong class="neon-cyan">OUR NEXT LEAD:</strong><p>${chap.lead}</p><p class="muted-xs" style="margin-top:4px;">Co-op Tip: ${chap.coopTip}</p></div>
        <div class="card"><strong>ACTIVITY LOG:</strong><ul>${this.state.activityFeed.slice(0, 8).map((a) => `<li>${a}</li>`).join('')}</ul></div>
      `;
    } else if (tab === 'evidence') {
      const items = EVIDENCE.filter((e) => this.state.collectedEvidence.includes(e.id));
      body.innerHTML = `
        <div class="card">
          <strong class="gold">EVIDENCE ARCHIVE (${items.length}/${EVIDENCE.length})</strong>
          <p class="muted-xs">Tap "Forensic Scan" to uncover deeper details or share a clue straight to your partner.</p>
        </div>
        ${items.length ? items.map((e) => {
          const examined = (this.state.examinedEvidence || []).includes(e.id);
          return `
            <div class="card col-gap">
              <div class="row-between">
                <strong class="gold">${e.name}</strong>
                <span class="badge">${e.tag}</span>
              </div>
              <p>${e.summary}</p>
              ${examined ? `<p class="neon-cyan">Forensic Analysis: ${e.detail}</p>` : ''}
              <div class="row-gap">
                ${!examined ? `<button class="btn-secondary btn-sm scan-btn" data-id="${e.id}">Forensic Scan</button>` : ''}
                <button class="btn-secondary btn-sm share-clue-btn" data-id="${e.id}">Share Clue</button>
              </div>
            </div>
          `;
        }).join('') : '<div class="card">Drive around New Veridia and collect glowing gold evidence crystals at landmarks!</div>'}
        <div class="card"><strong class="gold">SUSPECT PROFILES</strong></div>
        ${SUSPECTS.map((s) => `
          <div class="card">
            <strong class="neon-cyan">${s.name}</strong> <span class="muted-xs">(${s.role})</span>
            <p class="muted" style="margin-top:3px;"><strong>Alibi:</strong> ${s.alibi}</p>
            <p class="muted"><strong>Motive:</strong> ${s.motive}</p>
          </div>
        `).join('')}
      `;
      body.querySelectorAll('.scan-btn').forEach((b) => {
        b.onclick = () => {
          this.state.examinedEvidence = this.state.examinedEvidence || [];
          this.state.examinedEvidence.push(b.dataset.id);
          this.sfx.clueFound();
          this.syncAndSave();
          this.renderModalTab('evidence');
        };
      });
      body.querySelectorAll('.share-clue-btn').forEach((b) => {
        b.onclick = () => {
          const ev = EVIDENCE.find((x) => x.id === b.dataset.id);
          if (ev) this.sendQuickShare(`CLUE SHARED [${ev.tag}]: ${ev.name}\nSummary: ${ev.summary}\nDetail: ${ev.detail}`);
        };
      });
    } else if (tab === 'board') {
      const hyps = this.state.hypotheses || [];
      body.innerHTML = `
        <div class="card col-gap">
          <strong class="gold">DEDUCTION BOARD — BUILD HYPOTHESES</strong>
          <div class="row-gap">
            <select id="hyp-suspect">${SUSPECTS.map((s) => `<option>${s.name}</option>`).join('')}</select>
            <select id="hyp-ev">${EVIDENCE.map((e) => `<option>${e.name}</option>`).join('')}</select>
          </div>
          <input id="hyp-note" placeholder="Theory / connection (e.g. Forged deed motive)" />
          <button id="btn-add-hyp" class="btn-secondary">Add Theory to Board</button>
        </div>
        ${hyps.map((h) => `
          <div class="card col-gap">
            <div class="row-between">
              <strong>${h.suspect} ↔ ${h.evidence}</strong>
              <span class="badge ${h.status}">${h.status.toUpperCase()}</span>
            </div>
            <p class="muted">${h.note}</p>
            <div class="row-gap">
              <button class="btn-secondary btn-sm hyp-st" data-id="${h.id}" data-st="confirmed">Confirm</button>
              <button class="btn-secondary btn-sm hyp-st" data-id="${h.id}" data-st="rejected">Reject</button>
              <button class="btn-secondary btn-sm hyp-st" data-id="${h.id}" data-st="unresolved">Unresolved</button>
            </div>
          </div>
        `).join('')}
        <div class="card col-gap">
          <strong class="gold">FINAL ACCUSATION & ARREST WARRANT</strong>
          <select id="acc-culprit"><option>Dr. Elena Vance</option><option>Arthur Blackwood</option><option>Night Supervisor Rao</option><option>Marcus Reed</option></select>
          <select id="acc-accomplice"><option>Marcus Reed</option><option>Kabir Sen</option><option>Prof. Mira Deshmukh</option><option>Dean Vikram Sethi</option></select>
          <select id="acc-motive"><option>Hide the 1928 forged land deed for Meridian Tower</option><option>Steal antique museum artifacts</option><option>Personal revenge against Kabir Sen</option></select>
          <select id="acc-hideout"><option>Sub-Tunnel Gate 4</option><option>Pier 9 Warehouse</option><option>Silverwood Quarry Mine</option></select>
          <button id="btn-submit-acc" class="btn-primary">SUBMIT FINAL ACCUSATION</button>
          <div id="acc-result">${this.state.endingText || ''}</div>
        </div>
      `;
      document.getElementById('btn-add-hyp').onclick = () => {
        const note = document.getElementById('hyp-note').value.trim();
        if (!note) return this.toast('Enter a theory note first.');
        this.state.hypotheses.unshift({
          id: 'h_' + Date.now(),
          suspect: document.getElementById('hyp-suspect').value,
          evidence: document.getElementById('hyp-ev').value,
          note,
          status: 'unresolved'
        });
        this.syncAndSave();
        this.renderModalTab('board');
      };
      body.querySelectorAll('.hyp-st').forEach((b) => {
        b.onclick = () => {
          const item = this.state.hypotheses.find((x) => x.id === b.dataset.id);
          if (item) { item.status = b.dataset.st; this.syncAndSave(); this.renderModalTab('board'); }
        };
      });
      document.getElementById('btn-submit-acc').onclick = () => {
        const c = document.getElementById('acc-culprit').value;
        const a = document.getElementById('acc-accomplice').value;
        const m = document.getElementById('acc-motive').value;
        const hi = document.getElementById('acc-hideout').value;
        if (c === SOLUTION.culprit && a === SOLUTION.accomplice && m === SOLUTION.motive && hi === SOLUTION.hideout) {
          this.state.completed = true;
          this.sfx.puzzleSolved();
          this.state.endingText = `<div class="success"><strong>CASE CLOSED — TRUE ENDING!</strong> Dr. Elena Vance & Marcus Reed have been arrested, the 1928 Meridian forgery is exposed, and Julian Mercer is rescued from Sub-Tunnel Gate 4!</div>`;
        } else {
          this.state.endingText = `<div class="danger">Incorrect deduction. Cross-check your Evidence, Suspects & Puzzles!</div>`;
        }
        this.syncAndSave();
        this.renderModalTab('board');
      };
    } else if (tab === 'puzzles') {
      body.innerHTML = PUZZLES.map((p) => {
        const solved = this.state.solvedPuzzles.includes(p.id);
        return `
          <div class="card">
            <strong class="gold">${p.title} ${solved ? '✓' : ''}</strong>
            <p>${p.prompt}</p>
            ${solved ? `<p class="success">${p.reward}</p>` : `
              <div class="row-gap" style="margin-top:6px;">
                <input id="ans-${p.id}" placeholder="Enter answer..." />
                <button class="btn-primary solve-btn" data-id="${p.id}">Check</button>
              </div>
              <div class="row-gap" style="margin-top:6px;">
                <button class="btn-secondary btn-sm hint-btn" data-id="${p.id}" data-lvl="0">Hint 1</button>
                <button class="btn-secondary btn-sm hint-btn" data-id="${p.id}" data-lvl="1">Hint 2</button>
                <button class="btn-secondary btn-sm hint-btn" data-id="${p.id}" data-lvl="2">Hint 3</button>
              </div>
              <p id="hint-${p.id}" class="muted" style="margin-top:4px;"></p>
            `}
          </div>`;
      }).join('');
      body.querySelectorAll('.solve-btn').forEach((b) => {
        b.onclick = () => {
          const p = PUZZLES.find((x) => x.id === b.dataset.id);
          const val = document.getElementById('ans-' + p.id).value.trim().toUpperCase();
          if (val === p.answer) {
            this.state.solvedPuzzles.push(p.id);
            this.sfx.puzzleSolved();
            this.logActivity(`${this.net.playerName} solved ${p.title}`);
            this.checkChapterProgress();
            this.syncAndSave();
            this.toast('Puzzle Solved!');
            this.renderModalTab('puzzles');
          } else { this.toast('Incorrect. Use Hints 1-3 if stuck.'); }
        };
      });
      body.querySelectorAll('.hint-btn').forEach((b) => {
        b.onclick = () => {
          const p = PUZZLES.find((x) => x.id === b.dataset.id);
          document.getElementById('hint-' + p.id).textContent = p.hints[b.dataset.lvl];
        };
      });
    } else if (tab === 'map') {
      const sel = this.selectedMapLoc || LOCATIONS[0];
      body.innerHTML = `
        <div class="row-between">
          <strong class="gold">NEW VERIDIA ISLAND MAP</strong>
          <div class="row-gap">
            <button id="map-zoom-in" class="btn-secondary btn-sm">+</button>
            <button id="map-zoom-out" class="btn-secondary btn-sm">-</button>
          </div>
        </div>
        <div class="map-canvas-wrap"><canvas id="full-map-canvas"></canvas></div>
        <div id="map-sel-card" class="card col-gap">
          <div class="row-between">
            <strong class="neon-cyan">${sel.name}</strong>
            <span class="muted-xs">(${sel.x}, ${sel.z})</span>
          </div>
          <p class="muted">${sel.desc}</p>
          <div class="row-gap">
            <button id="btn-set-wp" class="btn-primary btn-sm">Set GPS Waypoint</button>
            <button id="btn-tp-sel" class="btn-secondary btn-sm">Fast Travel</button>
            <button id="btn-clr-wp" class="btn-secondary btn-sm">Clear GPS</button>
          </div>
        </div>
      `;
      const mapCanvas = document.getElementById('full-map-canvas');
      const mapView = new InteractiveMapView(mapCanvas, this.world, (loc) => {
        this.selectedMapLoc = loc;
        this.renderModalTab('map');
      });
      document.getElementById('map-zoom-in').onclick = () => mapView.setZoom(0.22);
      document.getElementById('map-zoom-out').onclick = () => mapView.setZoom(-0.22);
      document.getElementById('btn-set-wp').onclick = () => {
        this.world.setWaypoint(sel.x, sel.z);
        this.toast(`GPS Beam set to ${sel.name}`);
        mapView.draw();
      };
      document.getElementById('btn-clr-wp').onclick = () => {
        this.world.setWaypoint(null, null);
        mapView.draw();
      };
      document.getElementById('btn-tp-sel').onclick = () => {
        const tx = sel.x, tz = sel.z + 6;
        if (this.world.inCar && this.world.activeCar) this.world.activeCar.mesh.position.set(tx, 0, tz);
        this.world.player.position.set(tx, 0, tz);
        document.getElementById('modal-overlay').classList.add('hidden');
        this.toast(`Arrived at ${sel.name}`);
      };
    } else if (tab === 'chat') {
      body.innerHTML = `
        <div class="row-gap">
          <button id="btn-quick-status" class="btn-primary btn-sm">Share My Status</button>
          <button id="btn-quick-loc" class="btn-secondary btn-sm">Share Location</button>
        </div>
        <div id="chat-messages" class="chat-box">
          ${this.state.chat.map((m) => `<div class="chat-msg ${m.isReport ? 'report-msg' : ''}"><strong>${m.sender}</strong> <span class="muted-xs">${m.time || ''}</span><pre>${m.text}</pre></div>`).join('')}
        </div>
        <div class="row-gap" style="margin-top:6px;">
          <input id="chat-input" placeholder="Message partner..." />
          <button id="btn-send-chat" class="btn-primary">Send</button>
        </div>
      `;
      document.getElementById('btn-quick-status').onclick = () => { this.shareMyStatus(); this.renderModalTab('chat'); };
      document.getElementById('btn-quick-loc').onclick = () => {
        const loc = this.world.getCurrentLocationName();
        this.sendQuickShare(`LOCATION PING: ${this.net.playerName} is at ${loc} (${Math.round(this.world.player.position.x)}, ${Math.round(this.world.player.position.z)})`);
        this.renderModalTab('chat');
      };
      document.getElementById('btn-send-chat').onclick = () => {
        const inp = document.getElementById('chat-input');
        const txt = inp.value.trim();
        if (!txt) return;
        const msgObj = { sender: this.net.playerName, text: txt, time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) };
        this.state.chat.push(msgObj);
        this.net.broadcastChat(msgObj);
        this.syncAndSave();
        inp.value = '';
        this.renderModalTab('chat');
      };
    } else if (tab === 'settings') {
      body.innerHTML = `
        <div class="card col-gap">
          <strong class="gold">GRAPHICS, SKY & AUDIO</strong>
          <div class="row-gap">
            <button class="btn-secondary gfx-btn" data-g="low">Low</button>
            <button class="btn-secondary gfx-btn" data-g="medium">Medium</button>
            <button class="btn-secondary gfx-btn" data-g="high">High</button>
          </div>
          <div class="row-gap">
            <button id="btn-weather" class="btn-secondary">Sky/Weather: ${(this.state.weatherMode || 'day').toUpperCase()}</button>
            <button id="btn-sfx" class="btn-secondary">Sound FX: ${this.sfx.enabled ? 'ON' : 'OFF'}</button>
            <button id="btn-voice" class="btn-secondary">Voice: ${this.narratorVoice ? 'ON' : 'OFF'}</button>
          </div>
          <div class="row-gap">
            <button id="btn-fs-set" class="btn-secondary">Toggle Fullscreen ⛶</button>
            <button id="btn-manual-save" class="btn-primary">Save Cloud Progress</button>
          </div>
        </div>
      `;
      body.querySelectorAll('.gfx-btn').forEach((b) => {
        b.onclick = () => { this.world.setGraphicsQuality(b.dataset.g); this.toast('GFX: ' + b.dataset.g); };
      });
      document.getElementById('btn-weather').onclick = () => {
        const next = this.world.cycleWeather();
        this.state.weatherMode = next.toLowerCase();
        this.sfx.setRain(this.state.weatherMode === 'rain');
        this.syncAndSave();
        this.toast('Weather: ' + next);
        this.renderModalTab('settings');
      };
      document.getElementById('btn-sfx').onclick = () => {
        this.sfx.enabled = !this.sfx.enabled;
        this.sfx.setRain(this.sfx.enabled && this.state.weatherMode === 'rain');
        this.renderModalTab('settings');
      };
      document.getElementById('btn-voice').onclick = () => { this.narratorVoice = !this.narratorVoice; this.renderModalTab('settings'); };
      document.getElementById('btn-fs-set').onclick = () => this.requestMobileFullscreen();
      document.getElementById('btn-manual-save').onclick = () => { this.syncAndSave(); this.toast('Cloud Progress Saved!'); };
    }
  }

  toast(msg) {
    const t = document.getElementById('toast');
    t.textContent = msg;
    t.classList.remove('hidden');
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => t.classList.add('hidden'), 2600);
  }

  loop(now) {
    const dt = Math.min((now - this.lastTime) / 1000, 0.05);
    this.lastTime = now;

    if (this.started) {
      this.inGameMinutes += dt * 1.2;
      this.world.update(dt, this.joyX, this.joyY, this.state.collectedEvidence);
      this.sfx.updateEngine(this.world.inCar, this.world.carVel);

      this.net.broadcastMove(
        this.world.player.position,
        this.world.player.rotation.y,
        this.world.inCar,
        this.world.activeCar ? this.world.activeCar.id : null
      );

      this.minimapTimer += dt;
      if (this.minimapTimer > 0.12) {
        this.minimapTimer = 0;
        renderMinimap(document.getElementById('minimap-canvas'), this.world);
        document.getElementById('hud-time').textContent = this.formatGameTime();
      }

      const loc = this.world.getCurrentLocationName();
      if (loc !== this.lastLocText) {
        this.lastLocText = loc;
        document.getElementById('hud-loc').textContent = loc;
      }

      this.activeInteractable = this.world.getNearestInteractable(this.state.collectedEvidence);
      const key = this.activeInteractable ? this.activeInteractable.data.id : '';
      if (key !== this.lastInteractKey) {
        this.lastInteractKey = key;
        const ibtn = document.getElementById('btn-interact');
        if (this.activeInteractable) {
          ibtn.classList.remove('hidden');
          ibtn.textContent = this.activeInteractable.type === 'evidence'
            ? `Inspect: ${this.activeInteractable.data.name}`
            : `Talk: ${this.activeInteractable.data.name}`;
        } else {
          ibtn.classList.add('hidden');
        }
      }
    }
    requestAnimationFrame((t) => this.loop(t));
  }
}

new SherlockGame();
