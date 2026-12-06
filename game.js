// Project Sherlock - Main Game Controller (Mobile-First, Multiplayer, Investigation Engine)
import { World3D } from './world3d.js';
import { NetworkManager } from './network.js';
import { LOCATIONS, CHAPTERS, EVIDENCE, NPCS, PUZZLES, SOLUTION } from './storyData.js';
import { CONFIG, saveCloudConfig } from './config.js';

const DEFAULT_STATE = () => ({
  chapter: 1,
  collectedEvidence: [],
  talkedNpcs: [],
  solvedPuzzles: [],
  theories: [],
  activityFeed: ['Case #409 opened. Welcome to New Veridia.'],
  chat: [],
  completed: false,
  endingText: ''
});

class SherlockGame {
  constructor() {
    this.state = DEFAULT_STATE();
    this.world = new World3D(document.getElementById('canvas-container'));
    this.net = new NetworkManager({
      onPartnerMove: (p) => this.world.updatePartner(p),
      onChatMessage: (m) => this.receiveChat(m),
      onStateSync: (s) => this.applyRemoteState(s),
      onConnected: () => this.toast('Connected to Live 2-Player Room')
    });

    this.joyX = 0;
    this.joyY = 0;
    this.lookTouchId = null;
    this.lastLookX = 0;
    this.lastLookY = 0;
    this.activeInteractable = null;
    this.narratorVoice = false;
    this.started = false;

    this.bindLobby();
    this.bindControls();
    this.bindUI();

    this.lastTime = performance.now();
    requestAnimationFrame((t) => this.loop(t));
  }

  bindLobby() {
    const sbUrl = document.getElementById('sb-url');
    const sbKey = document.getElementById('sb-key');
    sbUrl.value = CONFIG.SUPABASE_URL;
    sbKey.value = CONFIG.SUPABASE_ANON_KEY;

    document.getElementById('btn-save-cloud').onclick = () => {
      saveCloudConfig(sbUrl.value, sbKey.value);
      this.toast('Cloud Sync Saved! Ready for 2-Player Online.');
    };

    document.getElementById('btn-create-room').onclick = async () => {
      const name = document.getElementById('inp-name').value.trim() || 'Detective A';
      const code = (document.getElementById('inp-room').value.trim() || Math.random().toString(36).substring(2, 7)).toUpperCase();
      document.getElementById('inp-room').value = code;
      try {
        const res = await this.net.createRoom(code, name, DEFAULT_STATE());
        this.startSession(res.state, code, res.resumed);
      } catch (e) { this.toast(e.message); }
    };

    document.getElementById('btn-join-room').onclick = async () => {
      const name = document.getElementById('inp-name').value.trim() || 'Detective B';
      const code = document.getElementById('inp-room').value.trim().toUpperCase();
      if (!code) return this.toast('Enter the Room Code from your partner.');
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
    document.getElementById('hud-room-code').textContent = `ROOM: ${roomCode} (${this.net.online ? 'ONLINE' : 'LOCAL'})`;
    this.refreshChapterUI();
    this.showNarrator(this.getCurrentChapter().narrator);
    this.toast(resumed ? 'Investigation Resumed!' : 'New Investigation Started!');

    setInterval(() => {
      if (this.started) this.net.saveProgress(this.state);
    }, CONFIG.AUTOSAVE_INTERVAL_MS);
  }

  bindControls() {
    // Virtual Joystick (Touch)
    const zone = document.getElementById('joystick-zone');
    const knob = document.getElementById('joystick-knob');
    let joyTouchId = null;
    const maxR = 42;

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

    // Right-Side Touch Drag for Camera Look
    const canvas = document.getElementById('canvas-container');
    canvas.addEventListener('touchstart', (e) => {
      for (const t of e.changedTouches) {
        if (t.clientX > window.innerWidth * 0.35 && this.lookTouchId === null) {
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
          this.world.yaw -= dx * 0.006;
          this.world.pitch = Math.max(-0.55, Math.min(0.45, this.world.pitch - dy * 0.004));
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

    // Keyboard fallback (if tested on PC)
    const keys = {};
    window.addEventListener('keydown', (e) => { keys[e.key.toLowerCase()] = true; this.syncKeys(keys); });
    window.addEventListener('keyup', (e) => { keys[e.key.toLowerCase()] = false; this.syncKeys(keys); });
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
    document.getElementById('btn-cam').onclick = () => {
      const m = this.world.toggleCamera();
      this.toast(`Camera: ${m === 'first' ? 'First-Person' : 'Third-Person'}`);
    };
    document.getElementById('btn-car').onclick = () => {
      const res = this.world.toggleCar();
      if (res.msg) this.toast(res.msg);
      else this.toast(res.inCar ? `Driving ${res.carName}` : 'Exited Vehicle');
    };
    document.getElementById('btn-interact').onclick = () => this.handleInteract();
    document.getElementById('btn-share-status').onclick = () => this.shareMyStatus();
    document.getElementById('btn-open-menu').onclick = () => this.openModal('journal');
    document.getElementById('btn-open-chat').onclick = () => this.openModal('chat');
    document.getElementById('btn-close-modal').onclick = () => document.getElementById('modal-overlay').classList.add('hidden');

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
        this.logActivity(`${this.net.playerName} collected evidence: ${data.name}`);
        this.toast(`Evidence Found: ${data.name}`);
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
      <h3 class="gold">${npc.name} <span class="muted">(${npc.role})</span></h3>
      <div id="npc-answer" class="card">Tap a question below to interrogate ${npc.name}.</div>
      <div class="col-gap">
        ${npc.dialogue.map((d, i) => `<button class="btn-secondary q-btn" data-idx="${i}">"${d.q}"</button>`).join('')}
      </div>
    `;
    body.querySelectorAll('.q-btn').forEach((b) => {
      b.onclick = () => {
        const d = npc.dialogue[b.dataset.idx];
        document.getElementById('npc-answer').innerHTML = `<strong>${npc.name}:</strong> "${d.a}"`;
      };
    });
  }

  shareMyStatus() {
    const chap = this.getCurrentChapter();
    const loc = this.world.getCurrentLocationName();
    const hr = Math.floor(this.world.timeOfDay).toString().padStart(2, '0');
    const min = Math.floor((this.world.timeOfDay % 1) * 60).toString().padStart(2, '0');
    const report =
`[STATUS REPORT]
PLAYER: ${this.net.playerName}
LOCATION: ${loc} (${Math.round(this.world.player.position.x)}, ${Math.round(this.world.player.position.z)})
TIME: ${hr}:${min}
CHAPTER: ${chap.title}
TASK: ${chap.objective}
EVIDENCE: ${this.state.collectedEvidence.length}/${EVIDENCE.length} | PUZZLES: ${this.state.solvedPuzzles.length}/${PUZZLES.length}
NEXT LEAD: ${chap.lead}`;

    const msgObj = { sender: this.net.playerName, text: report, isReport: true, time: `${hr}:${min}` };
    this.state.chat.push(msgObj);
    this.logActivity(`${this.net.playerName} shared a full Status Report from ${loc}.`);
    this.net.broadcastChat(msgObj);
    this.syncAndSave();
    this.toast('Status Report sent to Partner!');
  }

  receiveChat(msgObj) {
    this.state.chat.push(msgObj);
    this.toast(`New message from ${msgObj.sender}`);
    const chatBox = document.getElementById('chat-messages');
    if (chatBox) this.renderModalTab('chat');
  }

  applyRemoteState(remote) {
    this.state = { ...this.state, ...remote };
    this.refreshChapterUI();
  }

  syncAndSave() {
    this.net.broadcastState(this.state);
    this.net.saveProgress(this.state);
  }

  logActivity(text) {
    this.state.activityFeed.unshift(text);
    if (this.state.activityFeed.length > 30) this.state.activityFeed.pop();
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
    const chap = this.getCurrentChapter();
    document.getElementById('hud-chapter').textContent = chap.title;
    document.getElementById('hud-objective').textContent = chap.lead;
  }

  showNarrator(text) {
    const bar = document.getElementById('narrator-bar');
    bar.textContent = `NARRATOR: ${text}`;
    bar.classList.remove('hidden');
    if (this.narratorVoice && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(new SpeechSynthesisUtterance(text));
    }
    clearTimeout(this.narratorTimer);
    this.narratorTimer = setTimeout(() => bar.classList.add('hidden'), 11000);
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
      const known = this.state.collectedEvidence.map((id) => EVIDENCE.find((e) => e.id === id)?.summary).filter(Boolean);
      body.innerHTML = `
        <h3 class="gold">${chap.title}</h3>
        <div class="card"><strong>WHAT WE KNOW (${known.length}/${EVIDENCE.length}):</strong><ul>${known.length ? known.map((k) => `<li>${k}</li>`).join('') : '<li>No forensic facts confirmed yet.</li>'}</ul></div>
        <div class="card"><strong>WHAT REMAINS UNKNOWN:</strong><p>Who orchestrated Julian Mercer's abduction, who assisted them, and what motive ties back to 1928?</p></div>
        <div class="card"><strong>OUR NEXT LEAD:</strong><p class="gold">${chap.lead}</p></div>
        <div class="card"><strong>ACTIVITY FEED:</strong><ul>${this.state.activityFeed.slice(0, 8).map((a) => `<li>${a}</li>`).join('')}</ul></div>
      `;
    } else if (tab === 'evidence') {
      const items = EVIDENCE.filter((e) => this.state.collectedEvidence.includes(e.id));
      body.innerHTML = items.length ? items.map((e) => `
        <div class="card"><strong class="gold">${e.name}</strong><p>${e.summary}</p><p class="muted">${e.detail}</p></div>
      `).join('') : '<div class="card">No evidence collected yet. Look for glowing gold crystals at city landmarks!</div>';
    } else if (tab === 'puzzles') {
      body.innerHTML = PUZZLES.map((p) => {
        const solved = this.state.solvedPuzzles.includes(p.id);
        return `
          <div class="card">
            <strong class="gold">${p.title} ${solved ? '(SOLVED)' : ''}</strong>
            <p>${p.prompt}</p>
            ${solved ? `<p class="success">${p.reward}</p>` : `
              <div class="row-gap">
                <input id="ans-${p.id}" placeholder="Enter answer..." />
                <button class="btn-primary solve-btn" data-id="${p.id}">Verify</button>
              </div>
              <div class="row-gap" style="margin-top:6px;">
                <button class="btn-secondary hint-btn" data-id="${p.id}" data-lvl="0">Hint 1</button>
                <button class="btn-secondary hint-btn" data-id="${p.id}" data-lvl="1">Hint 2</button>
                <button class="btn-secondary hint-btn" data-id="${p.id}" data-lvl="2">Hint 3</button>
              </div>
              <p id="hint-${p.id}" class="muted"></p>
            `}
          </div>`;
      }).join('');
      body.querySelectorAll('.solve-btn').forEach((b) => {
        b.onclick = () => {
          const p = PUZZLES.find((x) => x.id === b.dataset.id);
          const val = document.getElementById('ans-' + p.id).value.trim().toUpperCase();
          if (val === p.answer) {
            this.state.solvedPuzzles.push(p.id);
            this.logActivity(`${this.net.playerName} solved ${p.title}!`);
            this.checkChapterProgress();
            this.syncAndSave();
            this.toast('Cipher Solved!');
            this.renderModalTab('puzzles');
          } else {
            this.toast('Incorrect deduction. Try a Hint if stuck.');
          }
        };
      });
      body.querySelectorAll('.hint-btn').forEach((b) => {
        b.onclick = () => {
          const p = PUZZLES.find((x) => x.id === b.dataset.id);
          document.getElementById('hint-' + p.id).textContent = p.hints[b.dataset.lvl];
        };
      });
    } else if (tab === 'deduction') {
      body.innerHTML = `
        <div class="card">
          <strong class="gold">FINAL ACCUSATION BOARD</strong>
          <p>When you and your partner are ready to close Case #409, submit your final deduction below.</p>
          <label>Mastermind Culprit:</label>
          <select id="acc-culprit">
            <option>Dr. Elena Vance</option>
            <option>Arthur Blackwood</option>
            <option>Night Supervisor Rao</option>
            <option>Marcus Reed</option>
          </select>
          <label>Accomplice:</label>
          <select id="acc-accomplice">
            <option>Marcus Reed</option>
            <option>Kabir Sen</option>
            <option>Prof. Mira Deshmukh</option>
            <option>Arthur Blackwood</option>
          </select>
          <label>Primary Motive:</label>
          <select id="acc-motive">
            <option>Hide the 1928 forged land deed for Meridian Tower</option>
            <option>Steal antique museum artifacts</option>
            <option>Personal revenge against Kabir Sen</option>
          </select>
          <button id="btn-submit-acc" class="btn-primary" style="margin-top:10px;width:100%;">SUBMIT FINAL ACCUSATION</button>
          <div id="acc-result" style="margin-top:10px;">${this.state.endingText || ''}</div>
        </div>
      `;
      document.getElementById('btn-submit-acc').onclick = () => {
        const c = document.getElementById('acc-culprit').value;
        const a = document.getElementById('acc-accomplice').value;
        const m = document.getElementById('acc-motive').value;
        if (c === SOLUTION.culprit && a === SOLUTION.accomplice && m === SOLUTION.motive) {
          this.state.completed = true;
          this.state.endingText = `<div class="success"><strong>CASE CLOSED — TRUE ENDING!</strong><br/>Brilliant deduction, Detectives! Dr. Elena Vance orchestrated Julian Mercer's abduction with Marcus Reed to bury the 1928 forged land deed for Meridian Tower while framing Arthur Blackwood. Both have been arrested and Mercer is safe.</div>`;
        } else {
          this.state.endingText = `<div class="danger"><strong>INCOMPLETE DEDUCTION:</strong> One or more conclusions contradict the forensic evidence. Review your Evidence & Suspects and try again!</div>`;
        }
        this.syncAndSave();
        this.renderModalTab('deduction');
      };
    } else if (tab === 'map') {
      const px = Math.round(this.world.player.position.x);
      const pz = Math.round(this.world.player.position.z);
      body.innerHTML = `
        <div class="card"><strong>Your Coordinates:</strong> (${px}, ${pz}) — ${this.world.getCurrentLocationName()}</div>
        ${LOCATIONS.map((l) => `
          <div class="card row-between">
            <div><strong class="gold">${l.name}</strong><br/><span class="muted">(${l.x}, ${l.z}) — ${l.desc}</span></div>
            <button class="btn-secondary tp-btn" data-x="${l.x}" data-z="${l.z}">Fast Travel</button>
          </div>
        `).join('')}
      `;
      body.querySelectorAll('.tp-btn').forEach((b) => {
        b.onclick = () => {
          const tx = Number(b.dataset.x), tz = Number(b.dataset.z) + 5;
          if (this.world.inCar && this.world.activeCar) {
            this.world.activeCar.mesh.position.set(tx, 0, tz);
          }
          this.world.player.position.set(tx, 0, tz);
          document.getElementById('modal-overlay').classList.add('hidden');
          this.toast('Arrived at destination');
        };
      });
    } else if (tab === 'chat') {
      body.innerHTML = `
        <div id="chat-messages" class="chat-box">
          ${this.state.chat.map((m) => `<div class="chat-msg ${m.isReport ? 'report-msg' : ''}"><strong>${m.sender}</strong> <span class="muted">${m.time || ''}</span><pre>${m.text}</pre></div>`).join('')}
        </div>
        <div class="row-gap" style="margin-top:8px;">
          <input id="chat-input" placeholder="Message your partner..." />
          <button id="btn-send-chat" class="btn-primary">Send</button>
        </div>
      `;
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
        <div class="card">
          <strong class="gold">GRAPHICS & ENVIRONMENT</strong>
          <div class="row-gap" style="margin-top:8px;">
            <button class="btn-secondary gfx-btn" data-g="low">Low FPS</button>
            <button class="btn-secondary gfx-btn" data-g="medium">Medium</button>
            <button class="btn-secondary gfx-btn" data-g="high">High</button>
          </div>
          <div class="row-gap" style="margin-top:10px;">
            <button id="btn-weather" class="btn-secondary">Cycle Weather (${this.world.weather})</button>
            <button id="btn-voice" class="btn-secondary">Narrator Voice: ${this.narratorVoice ? 'ON' : 'OFF'}</button>
          </div>
          <button id="btn-manual-save" class="btn-primary" style="margin-top:10px;width:100%;">Save Progress Now</button>
        </div>
      `;
      body.querySelectorAll('.gfx-btn').forEach((b) => {
        b.onclick = () => { this.world.setGraphicsQuality(b.dataset.g); this.toast('Graphics: ' + b.dataset.g); };
      });
      document.getElementById('btn-weather').onclick = () => { this.toast('Weather: ' + this.world.cycleWeather()); this.renderModalTab('settings'); };
      document.getElementById('btn-voice').onclick = () => { this.narratorVoice = !this.narratorVoice; this.renderModalTab('settings'); };
      document.getElementById('btn-manual-save').onclick = () => { this.syncAndSave(); this.toast('Investigation Saved!'); };
    }
  }

  toast(msg) {
    const t = document.getElementById('toast');
    t.textContent = msg;
    t.classList.remove('hidden');
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => t.classList.add('hidden'), 3200);
  }

  loop(now) {
    const dt = Math.min((now - this.lastTime) / 1000, 0.05);
    this.lastTime = now;

    if (this.started) {
      this.world.update(dt, this.joyX, this.joyY, this.state.collectedEvidence);
      this.net.broadcastMove(this.world.player.position, this.world.player.rotation.y, this.world.inCar);

      this.activeInteractable = this.world.getNearestInteractable(this.state.collectedEvidence);
      const ibtn = document.getElementById('btn-interact');
      if (this.activeInteractable) {
        ibtn.classList.remove('hidden');
        ibtn.textContent = this.activeInteractable.type === 'evidence'
          ? `Inspect: ${this.activeInteractable.data.name}`
          : `Talk: ${this.activeInteractable.data.name}`;
      } else {
        ibtn.classList.add('hidden');
      }
      document.getElementById('hud-loc').textContent = this.world.getCurrentLocationName();
    }
    requestAnimationFrame((t) => this.loop(t));
  }
}

new SherlockGame();
