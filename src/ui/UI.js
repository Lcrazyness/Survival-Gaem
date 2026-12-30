// UI — main menu, HUD, panels, tooltip, touch controls.
import { drawIcon } from './ItemIcon.js';
import { ITEMS, RARITY } from '../inventory/Items.js';
import { RECIPES, STATIONS, TIERS, BUILDING_PIECES } from '../crafting/Recipes.js';
import { QuestTracker, QUESTS } from '../progression/Quests.js';
import { BINDING_DEFS, keyLabel, formatCodeList } from '../core/Bindings.js';
import './ui.css';

export class UI {
  constructor(game) {
    this.game = game;
    this._root = document.getElementById('ui');
    this._tooltips = null;
    this.openPanel = null;
    this._notifQueue = [];
    this._noticeTimers = [];
    this._hotbarCache = null;
    this._hudTick = 0;
    this._buildDOM();
    this._bind();
  }

  // ===========================================================
  // DOM CONSTRUCTION
  // ===========================================================
  _buildDOM() {
    this._root.innerHTML = '';
    const root = document.createElement('div'); root.id = 'ui-root';

    // HUD
    const hud = document.createElement('div'); hud.id = 'hud'; hud.className = 'hidden';
    hud.innerHTML = `
      <div class="hud-crosshair hidden" id="crosshair"></div>
      <div class="hud-top-right" style="position:absolute; top: 12px; right: 14px; display:flex; gap:6px; z-index: 20;">
        <button class="btn small" data-panel="inventory" title="Inventory (I)">🎒</button>
        <button class="btn small" data-panel="crafting" title="Crafting (C)">⛏</button>
        <button class="btn small" data-panel="building" title="Build (B)">🏠</button>
        <button class="btn small" data-panel="map" title="Map (M)">🗺</button>
        <button class="btn small" data-panel="quests" title="Quests (Q)">⚔</button>
      </div>
      <div class="hud-top-center">
        <span class="hud-weather" id="hud-weather">☀ Calm</span>
        <span class="hud-clock" id="hud-clock">06:00</span>
        <span class="hud-icons-row" id="hud-icons"></span>
      </div>
      <div class="hud-left">
        <div class="bar-row"><span class="bar-label">❤</span><div class="bar health"><div class="bar-fill" id="bar-health"></div></div></div>
        <div class="bar-row"><span class="bar-label">◉</span><div class="bar hunger"><div class="bar-fill" id="bar-hunger"></div></div></div>
        <div class="bar-row"><span class="bar-label">💧</span><div class="bar thirst"><div class="bar-fill" id="bar-thirst"></div></div></div>
        <div class="bar-row"><span class="bar-label">⚡</span><div class="bar stamina"><div class="bar-fill" id="bar-stamina"></div></div></div>
        <div class="temp-info">🌡 <b id="hud-temp">37.0°</b></div>
      </div>
      <div class="hud-hotbar" id="hotbar"></div>
      <div class="hud-weapon" id="hud-weapon"><div class="wname" id="hud-weapon-name">—</div><div class="wstat" id="hud-weapon-stat"></div></div>
      <div class="hud-tracker" id="hud-tracker">
        <p class="tracker-title">Quests</p>
        <div id="hud-tracker-list"></div>
      </div>
      <div class="hud-prompt hidden" id="hud-prompt"><span class="key">E</span> <span id="hud-prompt-text">Interact</span></div>
      <div class="hud-notif" id="hud-notif"></div>
    `;
    root.appendChild(hud);

    // panels container
    const panel = document.createElement('div'); panel.id = 'panel-root';
    root.appendChild(panel);

    // main menu
    const menu = document.createElement('div'); menu.id = 'main-menu'; menu.className = 'hidden';
    menu.innerHTML = `
      <div class="menu-inner">
        <h1>SURVIVAL <span style="color:#e0a850">GAEM</span></h1>
        <p class="subtitle">A Prehistoric Open-World Survival</p>
        <button class="btn primary menu-btn" id="btn-play">⚔&nbsp;&nbsp;New World</button>
        <button class="btn menu-btn" id="btn-continue">▶&nbsp;&nbsp;Continue</button>
        <button class="btn menu-btn" id="btn-settings">⚙&nbsp;&nbsp;Settings</button>
        <button class="btn menu-btn" id="btn-credits">◆&nbsp;&nbsp;Credits</button>
        <p id="load-slots" style="margin-top:18px; font-size:12px; color:#a89f86;"></p>
      </div>
    `;
    root.appendChild(menu);

    // touch controls container
    const touch = document.createElement('div'); touch.id = 'touch-controls'; touch.className = 'hidden';
    touch.innerHTML = `
      <div class="touch-stick" id="touch-stick"><div class="touch-stick-knob" id="touch-knob"></div></div>
      <div class="touch-left"><button class="touch-btn" id="touch-jump">▲</button></div>
      <div class="touch-buttons">
        <button class="touch-btn" id="touch-sprint">▶▶</button>
        <button class="touch-btn primary" id="touch-attack">⚔</button>
        <button class="touch-btn" id="touch-interact">E</button>
        <button class="touch-btn" id="touch-toggle">≡</button>
      </div>
      <div class="touch-look" id="touch-look"></div>
    `;
    root.appendChild(touch);

    // tooltip
    const tip = document.createElement('div'); tip.id = 'tooltip'; tip.className = 'hidden';
    root.appendChild(tip);

    // death screen
    const death = document.createElement('div'); death.id = 'death-screen'; death.className = 'panel-root hidden';
    death.innerHTML = `
      <div class="panel" style="width: 380px; text-align:center; padding: 30px;">
        <h2 style="color:#e65c4a; letter-spacing: 4px; margin: 0 0 10px;">YOU DIED</h2>
        <p style="color:var(--text-dim)">The wild claimed you. Memory of the dead keeps the tribes...</p>
        <button class="btn primary" id="btn-respawn">⚔ Rise Again</button>
      </div>
    `;
    root.appendChild(death);

    this._root.appendChild(root);
    this._el = {};
    for (const id of ['hud','main-menu','panel-root','tooltip','death-screen','touch-controls','hud-weather','hud-clock','hud-icons','bar-health','bar-hunger','bar-thirst','bar-stamina','hud-temp','hotbar','hud-weapon-name','hud-weapon-stat','hud-tracker-list','hud-prompt','hud-prompt-text','hud-notif','crosshair','load-slots','btn-play','btn-continue','btn-settings','btn-credits','btn-respawn','touch-stick','touch-knob','touch-attack','touch-interact','touch-sprint','touch-jump','touch-toggle','touch-look']) {
      const el = document.getElementById(id);
      if (el) this._el[id] = el;
    }
  }

  _bind() {
    this._capturingBind = false;
    this._captureCtx = null;
    window.addEventListener('keydown', (e) => {
      if (!this._capturingBind) return;
      e.preventDefault(); e.stopImmediatePropagation();
      if (e.repeat) return;
      const ctx = this._captureCtx;
      this._releaseCapture();
      if (e.code === 'Escape') { this.showPanel('settings'); return; }
      if (ctx) this.game.setBinding(ctx.actionId, e.code);
      this.showPanel('settings');
    }, true);
    this._el['btn-play']?.addEventListener('click', () => { this.game.audio?.ui_click(); this.game.showNewWorld(); });
    this._el['btn-continue']?.addEventListener('click', () => { this.game.audio?.ui_click(); this.game.showSaveSlots(); });
    this._el['btn-settings']?.addEventListener('click', () => { this.game.audio?.ui_click(); this.showPanel('settings'); });
    this._el['btn-credits']?.addEventListener('click', () => { this.game.audio?.ui_click(); this.showPanel('credits'); });
    this._el['btn-respawn']?.addEventListener('click', () => { this.game.audio?.ui_click(); this.game.respawn(); });
    // touch
    this._el['touch-attack']?.addEventListener('pointerdown', (e) => { e.preventDefault(); this.game._touchAttack(); });
    this._el['touch-interact']?.addEventListener('pointerdown', (e) => { e.preventDefault(); this.game.tryInteract(); });
    this._el['touch-sprint']?.addEventListener('pointerdown', (e) => { e.preventDefault(); this.game.touchSprint(true); });
    this._el['touch-sprint']?.addEventListener('pointerup', () => this.game.touchSprint(false));
    this._el['touch-sprint']?.addEventListener('pointerleave', () => this.game.touchSprint(false));
    this._el['touch-jump']?.addEventListener('pointerdown', (e) => { e.preventDefault(); this.game._touchJump(); });
    this._el['touch-toggle']?.addEventListener('pointerdown', (e) => { e.preventDefault(); this.game.toggleMenu(); });
    this._setupTouchStick();
    this._setupTouchLook();
    this._root.querySelectorAll('button[data-panel]').forEach(btn => {
      btn.addEventListener('click', () => {
        this.game.audio?.ui_click();
        this.game.togglePanel(btn.dataset.panel);
      });
    });
  }

  _setupTouchStick() {
    const stick = this._el['touch-stick'], knob = this._el['touch-knob'];
    if (!stick) return;
    let active = false, id = null, cx = 0, cy = 0;
    const press = (e) => {
      active = true; id = e.pointerId;
      const r = stick.getBoundingClientRect();
      cx = r.left + r.width / 2; cy = r.top + r.height / 2;
      stick.setPointerCapture(id);
    };
    const move = (e) => {
      if (!active || e.pointerId !== id) return;
      const dx = e.clientX - cx, dy = e.clientY - cy;
      const max = 44;
      const d = Math.hypot(dx, dy), clamped = Math.min(d, max);
      const nx = d > 0 ? (dx / d) * clamped : 0;
      const ny = d > 0 ? (dy / d) * clamped : 0;
      knob.style.transform = `translate(calc(-50% + ${nx}px), calc(-50% + ${ny}px))`;
      this.game._touchStick = { x: nx / max, y: ny / max };
    };
    const release = (e) => {
      if (e.pointerId !== id) return;
      active = false; id = null;
      knob.style.transform = 'translate(-50%, -50%)';
      this.game._touchStick = { x: 0, y: 0 };
    };
    stick.addEventListener('pointerdown', press);
    stick.addEventListener('pointermove', move);
    stick.addEventListener('pointerup', release);
    stick.addEventListener('pointercancel', release);
  }

  _setupTouchLook() {
    const look = this._el['touch-look'];
    if (!look) return;
    let active = false, id = null, lastX = 0, lastY = 0;
    const press = (e) => {
      active = true; id = e.pointerId;
      lastX = e.clientX; lastY = e.clientY;
      look.setPointerCapture(id);
    };
    const move = (e) => {
      if (!active || e.pointerId !== id) return;
      const dx = e.clientX - lastX, dy = e.clientY - lastY;
      this.game.rotateCamera(dx * 1.4, dy * 1.4);
      lastX = e.clientX; lastY = e.clientY;
    };
    const release = (e) => { if (e.pointerId === id) { active = false; id = null; } };
    look.addEventListener('pointerdown', press);
    look.addEventListener('pointermove', move);
    look.addEventListener('pointerup', release);
    look.addEventListener('pointercancel', release);
  }

  // ===========================================================
  // SCREENS
  // ===========================================================
  showMainMenu() {
    document.getElementById('vignette')?.classList.add('hidden');
    document.getElementById('grain')?.classList.add('hidden');
    this._el['main-menu'].classList.remove('hidden');
    this._el['hud'].classList.add('hidden');
    this._el['death-screen'].classList.add('hidden');
    this._el['touch-controls'].classList.add('hidden');
    this.hidePanel();
    if (this.isTouch) this._el['touch-controls'].classList.add('hidden');
  }

  hideMainMenu() {
    this._el['main-menu']?.classList.add('hidden');
    document.getElementById('vignette')?.classList.remove('hidden');
    document.getElementById('grain')?.classList.remove('hidden');
  }

  showGame() {
    document.getElementById('vignette')?.classList.remove('hidden');
    document.getElementById('grain')?.classList.remove('hidden');
    this._el['main-menu'].classList.add('hidden');
    this._el['hud'].classList.remove('hidden');
    this._el['death-screen'].classList.add('hidden');
    if (this.isTouch) this._el['touch-controls'].classList.remove('hidden');
    else this._el['touch-controls'].classList.add('hidden');
  }

  showDeath() { this._el['death-screen'].classList.remove('hidden'); }
  hideDeath() { this._el['death-screen'].classList.add('hidden'); }

  setLoadSlots(slots) {
    const el = this._el['load-slots'];
    if (!el) return;
    if (!slots || slots.length === 0) { el.textContent = ''; return; }
    el.innerHTML = slots.map(s => `<button class="btn small" style="margin:3px 4px" data-slot="${s.slot}" data-empty="${s.empty}">${s.empty ? '— empty —' : ('📅 ' + new Date(s.date || 0).toLocaleDateString() + ' ' + (s.name || ''))}</button>`).join('');
    el.querySelectorAll('button').forEach(btn => btn.addEventListener('click', () => {
      const slot = +btn.dataset.slot;
      if (btn.dataset.empty === 'true') { this.game.newWorld(slot); }
      else { this.game.continueGame(slot); }
    }));
  }

  // ===========================================================
  // HUD UPDATE
  // ===========================================================
  updateHUD(game) {
    if (!game.world || !game.survivalStats) return;
    this._hudTick++;
    if (this._hudTick % 3 === 0) this._updateTracker(); // tracker at ~20fps
    this._updateHotbar();
    const s = game.survivalStats;
    this._el['bar-health'].style.width = s.health + '%';
    this._el['bar-hunger'].style.width = s.hunger + '%';
    this._el['bar-thirst'].style.width = s.thirst + '%';
    this._el['bar-stamina'].style.width = s.stamina + '%';
    this._el['hud-temp'].textContent = s.temperature.toFixed(1) + '°';
    const env = game.environment;
    const weatherIcon = { calm: '☀', wind: '🌪', rain: '🌧', storm: '⚡' }[env.weather] ?? '☀';
    this._el['hud-weather'].textContent = `${weatherIcon} ${env.weather[0].toUpperCase() + env.weather.slice(1)}`;
    this._el['hud-clock'].textContent = formatClock(env.hour);
    // weapon display
    const w = game.inventory.equipment.weapon;
    if (w) {
      const def = ITEMS[w.id];
      const dur = w.durability; const maxDur = def.durability ?? 1;
      this._el['hud-weapon-name'].textContent = def.name;
      this._el['hud-weapon-stat'].textContent = `${def.damage ?? def.power ?? ''} · ${dur ?? '—'}/${maxDur}`;
    } else {
      this._el['hud-weapon-name'].textContent = '—';
      this._el['hud-weapon-stat'].textContent = '';
    }
  }

  _updateHotbar() {
    const game = this.game;
    const bar = this._el['hotbar'];
    const key = this._hotbarKey(game);
    if (key === this._hotbarCache) return;
    this._hotbarCache = key;
    const sel = game.selectedHotbar ?? 0;
    let html = '';
    for (let i = 0; i < 9; i++) {
      const s = game.inventory.hotbar[i];
      if (s) {
        const def = ITEMS[s.id];
        const icon = drawIcon(s.id);
        const durPct = s.durability != null ? Math.max(0, s.durability / (def.durability ?? 1)) : 0;
        html += `<div class="hotbar-slot ${i === sel ? 'active' : ''}" data-i="${i}" title="${def.name}">
          <img src="${icon}" style="width:42px;height:42px;image-rendering:pixelated"/>
          ${s.qty > 1 ? `<span class="item-count">${s.qty}</span>` : ''}
          ${s.durability != null ? `<div class="item-dur"><div class="item-dur-fill" style="width:${durPct * 100}%"></div></div>` : ''}
        </div>`;
      } else {
        html += `<div class="hotbar-slot ${i === sel ? 'active' : ''}" data-i="${i}"></div>`;
      }
    }
    bar.innerHTML = html;
    bar.querySelectorAll('.hotbar-slot').forEach(el => {
      el.addEventListener('click', () => {
        const i = +el.dataset.i;
        this.game.selectedHotbar = i;
        this.game.audio?.ui_click();
        this._hotbarCache = null;
      });
      el.addEventListener('dblclick', () => { this.game.useHotbarSlot(+el.dataset.i); });
      el.addEventListener('mouseenter', (e) => this._showTooltip(e, game.inventory.hotbar[+el.dataset.i]));
      el.addEventListener('mouseleave', () => this.hideTooltip());
      el.addEventListener('contextmenu', (e) => { e.preventDefault(); this.game.dropHotbarSlot(+el.dataset.i); });
    });
  }

  _hotbarKey(game) {
    const inv = game.inventory;
    const parts = [game.selectedHotbar, (inv.equipment.weapon?.id ?? '') + (inv.equipment.weapon?.durability ?? 0)];
    for (let i = 0; i < 9; i++) {
      const s = inv.hotbar[i];
      parts.push(s ? `${s.id}:${s.qty}:${s.durability ?? 0}` : '-');
    }
    return parts.join('|');
  }

  _updateTracker() {
    const list = this._el['hud-tracker-list'];
    const quests = this.game.quests.list();
    const active = quests.filter(q => !q.completed && !q.claimed).slice(0, 4);
    list.innerHTML = active.map(q => `
      <div class="tracker-item ${q.done ? 'done' : ''}">
        <div class="qname">${q.name}</div>
        <div class="qdesc">${q.desc}</div>
        <div class="qdesc">${Math.min(q.progress, q.target)}/${q.target}</div>
      </div>`).join('');
  }

  setPrompt(text) {
    const p = this._el['hud-prompt'];
    if (!text) { p.classList.add('hidden'); return; }
    this._el['hud-prompt-text'].textContent = text;
    p.classList.remove('hidden');
  }

  setCrosshair(visible) { this._el['crosshair'].classList.toggle('hidden', !visible); }

  // ===========================================================
  // TOOLTIP
  // ===========================================================
  _showTooltip(e, item) {
    const tip = this._el['tooltip'];
    if (!item) { this.hideTooltip(); return; }
    const def = ITEMS[item.id];
    if (!def) { this.hideTooltip(); return; }
    const r = RARITY[def.rarity];
    const stats = [];
    if (def.damage) stats.push('DMG ' + def.damage);
    if (def.defense) stats.push('DEF ' + def.defense);
    if (def.power) stats.push('PWR ' + def.power);
    if (def.durability) stats.push(`DUR ${item.durability ?? def.durability}/${def.durability}`);
    if (def.hunger) stats.push(`HUNGER +${def.hunger}`);
    if (def.thirst) stats.push(`THIRST +${def.thirst}`);
    if (def.heal) stats.push(`HEAL +${def.heal}`);
    const rarityClass = 'rarity-' + (def.rarity || 'common');
    tip.innerHTML = `
      <div class="${rarityClass}" style="color:${r?.color ?? '#fff'}"><span class="t-name">${def.name}</span></div>
      <div class="t-type">${def.type}${r ? ' · ' + r.label : ''}</div>
      <div class="t-desc">${def.desc ?? ''}</div>
      ${stats.length ? `<div class="t-stats">${stats.join(' · ')}</div>` : ''}
      ${item.qty > 1 ? `<div class="t-req">Stack: ${item.qty}</div>` : ''}
    `;
    tip.classList.remove('hidden');
    const x = e.clientX + 14, y = e.clientY + 10;
    tip.style.left = Math.min(x, window.innerWidth - 300) + 'px';
    tip.style.top = Math.min(y, window.innerHeight - 130) + 'px';
  }

  hideTooltip() { this._el['tooltip'].classList.add('hidden'); }

  // ===========================================================
  // NOTIFICATIONS
  // ===========================================================
  toast(msg, type = 'info') {
    const n = document.createElement('div');
    n.className = 'notif ' + (type === 'good' ? 'good' : type === 'bad' ? 'bad' : '');
    n.textContent = msg;
    this._el['hud-notif'].appendChild(n);
    setTimeout(() => {
      n.classList.add('notif-fade-out');
      setTimeout(() => n.remove(), 700);
    }, 3500);
  }

  // ===========================================================
  // PANELS
  // ===========================================================
  showPanel(name) {
    this.hidePanel();
    this.openPanel = name;
    const root = this._el['panel-root'];
    root.classList.remove('hidden');
    root.innerHTML = '';
    const panel = document.createElement('div'); panel.className = 'panel-root';
    const panelBox = document.createElement('div'); panelBox.className = 'panel';
    panelBox.style.width = 'min(720px, 94vw)';
    panelBox.style.maxHeight = '84vh';
    const head = document.createElement('div'); head.className = 'panel-head';
    const title = document.createElement('h2'); title.textContent = panelTitle(name);
    const close = document.createElement('button'); close.className = 'panel-close'; close.textContent = '✕';
    close.addEventListener('click', () => this.hidePanel());
    head.append(title, close);
    const body = document.createElement('div'); body.className = 'panel-body';
    panelBox.append(head, body);
    panel.append(panelBox);
    root.append(panel);

    if (name === 'inventory') this._renderInventory(body);
    else if (name === 'crafting') this._renderCrafting(body);
    else if (name === 'building') this._renderBuilding(body);
    else if (name === 'character') this._renderCharacter(body);
    else if (name === 'map') this._renderMap(body);
    else if (name === 'quests') this._renderQuests(body);
    else if (name === 'settings') this._renderSettings(body);
    else if (name === 'credits') this._renderCredits(body);
    else if (name === 'trade') this._renderTrade(body);
    else if (name === 'chest') this._renderChest(body);
    else if (name === 'saves') this._renderSaves(body);
    else if (name === 'help') this._renderHelp(body);
    else this.hidePanel();
  }

  hidePanel() {
    this.openPanel = null;
    const root = this._el['panel-root'];
    root.innerHTML = '';
    this._el['tooltip'].classList.add('hidden');
  }

  // ---------- inventory ----------
  _renderInventory(body) {
    const inv = this.game.inventory;
    body.innerHTML = `
      <div class="equip-row" id="equip-row"></div>
      <div class="inv-hint" style="font-size:11px;color:var(--text-dim);margin:0 0 8px;">🎒 Weight <b id="inv-weight"></b> / ${inv.capacity} kg &nbsp;·&nbsp; Drag is not available — click to equip/use/drop.</div>
      <div class="inv-grid" id="inv-grid"></div>
    `;
    const slots = ['head','chest','shoulders','legs','feet','hands','back','accessory'];
    const row = body.querySelector('#equip-row');
    const slotLabels = { head: '👑', chest: '🛡', shoulders: '🔶', legs: '🦵', feet: '🦶', hands: '✋', back: '🎒', accessory: '📿' };
    for (const slot of slots) {
      const s = document.createElement('div');
      s.className = 'equip-slot';
      const item = inv.equipment[slot];
      const def = item ? ITEMS[item.id] : null;
      s.innerHTML = `<span class="label">${slotLabels[slot]} ${slot}</span><div class="slot-img">${def ? `<img src="${drawIcon(item.id)}" style="width:34px;height:34px;image-rendering:pixelated"/>` : ''}</div>`;
      if (def) s.classList.add('filled');
      s.addEventListener('click', () => {
        if (item) this.game.unequip(slot);
        this._renderInventory(body);
      });
      s.addEventListener('mouseenter', (e) => item && this._showTooltip(e, item));
      s.addEventListener('mouseleave', () => this.hideTooltip());
      row.appendChild(s);
    }
    // tool + weapon row
    for (const slot of ['weapon', 'tool']) {
      const s = document.createElement('div');
      s.className = 'equip-slot';
      const item = inv.equipment[slot];
      const def = item ? ITEMS[item.id] : null;
      s.innerHTML = `<span class="label">${slot === 'weapon' ? '⚔️' : '⚒'} ${slot}</span><div class="slot-img">${def ? `<img src="${drawIcon(item.id)}" style="width:34px;height:34px;image-rendering:pixelated"/>` : ''}</div>`;
      if (def) s.classList.add('filled');
      s.addEventListener('click', () => { this.game.unequip(slot); this._renderInventory(body); });
      s.addEventListener('mouseenter', (e) => item && this._showTooltip(e, item));
      s.addEventListener('mouseleave', () => this.hideTooltip());
      row.appendChild(s);
    }

    const grid = body.querySelector('#inv-grid');
    const slotsGrid = [];
    for (let i = 0; i < 120; i++) {
      const slot = inv.slots[i];
      if (slot) slotsGrid.push({ i, slot });
    }
    for (const { i, slot } of slotsGrid) {
      const def = ITEMS[slot.id];
      const r = RARITY[def.rarity];
      const cell = document.createElement('div');
      cell.className = 'item-cell';
      cell.style.borderColor = r?.color ?? 'rgba(255,255,255,0.1)';
      cell.innerHTML = `<img src="${drawIcon(slot.id)}" style="width:38px;height:38px;image-rendering:pixelated"/>${slot.qty > 1 ? `<span class="count">${slot.qty}</span>` : ''}${slot.durability != null ? `<div class="dur"><div style="width:${(slot.durability / (def.durability ?? 1)) * 100}%"></div></div>` : ''}`;
      cell.addEventListener('click', () => { this.game.useInventorySlot(i); this._renderInventory(body); });
      cell.addEventListener('mouseenter', (e) => this._showTooltip(e, slot));
      cell.addEventListener('mouseleave', () => this.hideTooltip());
      cell.addEventListener('contextmenu', (e) => { e.preventDefault(); this.game.dropInventorySlot(i); this._renderInventory(body); });
      grid.appendChild(cell);
    }
    body.querySelector('#inv-weight').textContent = inv.totalWeight().toFixed(1) + ' kg';
  }

  // ---------- crafting ----------
  _renderCrafting(body) {
    const game = this.game;
    body.innerHTML = `
      <div class="tabs" id="craft-tabs">
        ${TIERS.map((t, i) => `<div class="tab ${i === 0 ? 'active' : ''}" data-tier="${t.tier}">${t.name}</div>`).join('')}
      </div>
      <div id="craft-list"></div>
    `;
    const tabs = body.querySelector('#craft-tabs');
    const listEl = body.querySelector('#craft-list');
    const renderTier = (tier) => {
      listEl.innerHTML = '';
      const matching = RECIPES.filter(r => r.tier === tier && !r.hidden);
      if (matching.length === 0) listEl.innerHTML = '<div class="empty-note">No recipes at this tier.</div>';
      for (const r of matching) {
        const def = ITEMS[r.result.id];
        const available = game.canCraft(r);
        const locked = !game.stationUnlocked(STATIONS[r.station]);
        const card = document.createElement('div');
        card.className = 'recipe-card ' + (available ? 'available' : 'locked');
        const ingredients = Object.entries(r.ingredients).map(([item, qty]) => {
          const have = game.inventory.countItem(item);
          const ok = have >= qty;
          return `<span class="${ok ? 'ok' : 'no'}"><img src="${drawIcon(item)}" style="width:16px;height:16px;image-rendering:pixelated"/>${have}/${qty}</span>`;
        }).join('');
        const rarity = ITEMS[r.result.id].rarity;
        card.innerHTML = `
          <div class="recipe-icon" style="border: 1px solid ${RARITY[rarity]?.color ?? '#888'}"><img src="${drawIcon(r.result.id)}" style="width:36px;height:36px;image-rendering:pixelated"/></div>
          <div class="recipe-body">
            <div class="recipe-name" style="color:${RARITY[rarity]?.color ?? '#ddd'}">${def.name}</div>
            <div class="recipe-desc">${STATIONS[r.station].name}${r.result.qty > 1 ? ' ×' + r.result.qty : ''} · ${r.desc}</div>
            <div class="recipe-req">${ingredients}</div>
          </div>
          <button class="btn small primary" ${available ? '' : 'disabled'} data-id="${r.id}">${locked ? '(station)' : 'Craft'}</button>
        `;
        card.querySelector('button').addEventListener('click', () => { game.craft(r.id); this._renderCrafting(body); });
        listEl.appendChild(card);
      }
    };
    body.querySelectorAll('.tab').forEach(tab => tab.addEventListener('click', () => {
      body.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      renderTier(+tab.dataset.tier);
    }));
    renderTier(0);
  }

  // ---------- building ----------
  _renderBuilding(body) {
    const game = this.game;
    body.innerHTML = `
      <div class="empty-note" style="font-size:12px; padding: 2px 2px 8px;">🌱 Place pieces with E (aim at the ground) — R rotates, ESC cancels.</div>
      <div class="inv-grid" id="build-grid"></div>
    `;
    const grid = body.querySelector('#build-grid');
    for (const piece of BUILDING_PIECES) {
      const def = ITEMS[piece.id];
      const card = document.createElement('div');
      card.className = 'recipe-card';
      const can = game.canPlaceBuilding ? game.canPlaceBuilding(piece.id) : false;
      const cost = Object.entries(piece.cost).map(([item, qty]) => {
        const have = game.inventory.countItem(item);
        return `<span class="${have >= qty ? 'ok' : 'no'}"><img src="${drawIcon(item)}" style="width:16px;height:16px;image-rendering:pixelated"/>${have}/${qty}</span>`;
      }).join('');
      card.innerHTML = `
        <div class="recipe-icon" style="border: 1px solid ${RARITY.uncommon.color}"><img src="${drawIcon(piece.id)}" style="width:36px;height:36px;image-rendering:pixelated"/></div>
        <div class="recipe-body">
          <div class="recipe-name" style="color:${RARITY.uncommon.color}">${def?.name ?? piece.name}</div>
          <div class="recipe-desc">Durability ${piece.damaged} · Walls/roofs need a base</div>
          <div class="recipe-req">${cost}</div>
        </div>
        <button class="btn small primary" ${can ? '' : 'disabled'}>Place</button>
      `;
      card.querySelector('button').addEventListener('click', () => { game.enterBuildMode(piece.id); this.hidePanel(); });
      grid.appendChild(card);
    }
  }

  // ---------- character ----------
  _renderCharacter(body) {
    const inv = this.game.inventory;
    const defs = ['head','chest','shoulders','legs','feet','hands','back','accessory'];
    let html = '<div class="equip-row" style="margin: 6px 0 14px; justify-content: center;">';
    const slotLabels = { head: '👑 Helm', chest: '🛡 Chest', shoulders: '🔶 Shoulders', legs: '🦵 Legs', feet: '🦶 Feet', hands: '✋ Hands', back: '🎒 Back', accessory: '📿' };
    for (const slot of defs) {
      const item = inv.equipment[slot];
      const def = item ? ITEMS[item.id] : null;
      html += `<div class="equip-slot ${item ? 'filled' : ''}" data-slot="${slot}" style="width:76px;height:76px;cursor:pointer">
        <span class="label">${slotLabels[slot]}</span>
        <div class="slot-img">${def ? `<img src="${drawIcon(item.id)}" style="width:40px;height:40px;image-rendering:pixelated"/>` : '<span style="font-size:18px;opacity:.4">?</span>'}</div>
        ${def ? `<div style="font-size:8px;color:${RARITY[def.rarity]?.color ?? '#fff'};margin-top:2px">DEF ${def.defense}</div>` : ''}
      </div>`;
    }
    html += '</div><p class="empty-note" style="font-size:11px">Click a slot to unequip. Equip gear from the Inventory (I). Armor visibly appears on the player model.</p>';
    body.innerHTML = html;
    body.querySelectorAll('.equip-slot').forEach(el => el.addEventListener('click', () => {
      this.game.unequip(el.dataset.slot);
      this._renderCharacter(body);
    }));
  }

  // ---------- map ----------
  _renderMap(body) {
    const game = this.game;
    body.innerHTML = `<canvas id="map-canvas" width="560" height="560"></canvas><div class="empty-note" style="font-size:11px">Your map reveals as you explore. Landmarks appear once discovered.</div>`;
    const canvas = body.querySelector('#map-canvas');
    const ctx = canvas.getContext('2d');
    const world = game.world;
    const N = world.cells, cs = world.cellSize;
    const size = canvas.width;
    const scaleX = size / N;

    // 1. terrain base
    for (let y = 0; y < N; y += 2) {
      for (let x = 0; x < N; x += 2) {
        const h = world.heights[y * N + x];
        const biome = world.biomes[y * N + x];
        if (h < world.waterLevel) {
          ctx.fillStyle = this._waterColor(h, world.waterLevel);
        } else {
          ctx.fillStyle = biomeColors[biome] ?? '#666';
        }
        ctx.fillRect(x * scaleX, y * scaleY, scaleX + 2, scaleX + 2);
      }
    }

    // 2. fog layer
    const fog = document.createElement('canvas');
    fog.width = fog.height = size;
    const fctx = fog.getContext('2d');
    fctx.fillStyle = 'rgba(4,6,5,0.84)';
    fctx.fillRect(0, 0, size, size);
    fctx.globalCompositeOperation = 'destination-out';
    for (const key of (game.discoveredCells ?? [])) {
      const [cx, cz] = key.split(',').map(Number);
      if (Number.isNaN(cx) || Number.isNaN(cz)) continue;
      const g = fctx.createRadialGradient((cx + 0.5) * scaleX, (cz + 0.5) * scaleX, 0, (cx + 0.5) * scaleX, (cz + 0.5) * scaleX, scaleX * 6);
      g.addColorStop(0, 'rgba(0,0,0,1)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      fctx.fillStyle = g;
      fctx.beginPath();
      fctx.arc((cx + 0.5) * scaleX, (cz + 0.5) * scaleX, scaleX * 6, 0, Math.PI * 2);
      fctx.fill();
    }
    ctx.drawImage(fog, 0, 0);

    // 3. discovered landmarks
    for (const lm of world.landmarks) {
      if (!game.discoveredLandmarks[lm.id]) continue;
      const ix = (lm.x / (N * cs)) * size, iy = (lm.y / (N * cs)) * size;
      ctx.fillStyle = '#e0a850';
      ctx.beginPath(); ctx.arc(ix, iy, 5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#0a0a0a'; ctx.font = 'bold 9px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('◆', ix, iy + 3);
    }

    // 4. player
    const px = (game.player.position.x / (N * cs)) * size;
    const py = (game.player.position.z / (N * cs)) * size;
    ctx.fillStyle = '#e65c4a';
    ctx.beginPath(); ctx.arc(px, py, 5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.stroke();
  }

  _waterColor(h, level) {
    const d = clamp01((level - h) / 6);
    const c = `rgba(10,40,${60 + d * 40},0.9)`;
    return c;
  }

  // ---------- quests ----------
  _renderQuests(body) {
    const game = this.game;
    const list = game.quests.list();
    let html = '';
    for (const q of list) {
      const done = q.done || q.completed;
      html += `<div class="recipe-card ${done ? 'available' : ''}">
        <div class="recipe-body">
          <div class="recipe-name">${done ? '✓ ' : ''}${q.name}</div>
          <div class="recipe-desc">${q.desc}</div>
          <div class="recipe-req"><span class="${done ? 'ok' : 'no'}">${Math.min(q.progress, q.target)}/${q.target}</span> <span class="${done ? 'ok' : 'no'}" style="color:var(--text-dim)">${q.reward.label}</span></div>
        </div>
        ${done ? '' : `<button class="btn small" disabled>${game.quests.state.completed[q.id] ? 'Claimed' : 'In progress'}</button>`}
        ${q.done && !game.quests.state.completed[q.id] && !game.quests.state.questsClaimed[q.id] ? `<button class="btn small primary" data-q="${q.id}">Claim</button>` : ''}
      </div>`;
    }
    body.innerHTML = html;
    body.querySelectorAll('button[data-q]').forEach(b => b.addEventListener('click', () => {
      game.claimQuest(b.dataset.q);
      this._renderQuests(body);
    }));
  }

  // ---------- settings ----------
  beginCapture(actionId, btn) {
    this._capturingBind = true;
    this._captureCtx = { actionId };
    if (btn) { btn.textContent = 'Press a key…'; btn.classList.add('kb-key--capturing'); btn.setAttribute('aria-busy', 'true'); }
  }
  _releaseCapture() {
    this._capturingBind = false;
    this._captureCtx = null;
  }

  _renderSettings(body) {
    const game = this.game;
    const cfg = game.settings;
    const bindings = game._bindings;

    let html = `
      <div class="set-section">General</div>
      <div class="set-grid">
        <label>Camera sensitivity
          <input type="range" min="0.5" max="3" step="0.1" value="${cfg.sensitivity}" id="set-sens" />
          <span class="set-val" id="set-sens-val">${cfg.sensitivity.toFixed(1)}</span>
        </label>
        <label>Graphics quality
          <select id="set-quality" class="btn" style="padding:6px"><option value="low" ${cfg.quality === 'low' ? 'selected' : ''}>Low</option><option value="medium" ${cfg.quality === 'medium' ? 'selected' : ''}>Medium</option><option value="high" ${cfg.quality === 'high' ? 'selected' : ''}>High</option></select>
        </label>
        <label>Camera mode
          <button class="btn small" id="set-cam">${cfg.camera === 'first' ? 'First-person' : 'Third-person'}</button>
        </label>
        <label>Sound
          <button class="btn small" id="set-sound">${cfg.sound ? 'On' : 'Off'}</button>
        </label>
        <label>Show quest tracker
          <input type="checkbox" id="set-tracker" ${cfg.tracker ? 'checked' : ''}/>
        </label>
        <label>Invert mouse Y
          <input type="checkbox" id="set-invert" ${cfg.invertLook ? 'checked' : ''}/>
        </label>
        <label>Fullscreen
          <button class="btn small" id="set-fullscreen">${cfg.fullscreen ? 'On' : 'Off'}</button>
        </label>
      </div>
      <div class="set-section">Keybinds</div>
      <div class="kb-list">`;

    for (const def of BINDING_DEFS) {
      const codes = bindings[def.id] ?? def.codes;
      const inUse = codes.length > 1 ? 'all' : 'one';
      html += `<div class="kb-row">
        <span class="kb-label">${def.label}</span>
        <button class="kb-key" data-action="${def.id}" title="Click to rebind">${formatCodeList(codes)}${inUse === 'all' && codes.length > 1 ? '<span class="kb-alt">+</span>' : ''}</button>
      </div>`;
    }
    html += `</div>
      <div class="kb-footer">
        <button class="btn small danger" id="set-kb-reset">Reset to default bindings</button>
      </div>
      <div class="kb-note">Click a key badge, then press the new key. Press <b>Esc</b> to cancel. Bindings are saved automatically.</div>
    `;

    body.innerHTML = html;

    body.querySelector('#set-sens').addEventListener('input', (e) => {
      cfg.sensitivity = +e.target.value;
      const v = body.querySelector('#set-sens-val'); if (v) v.textContent = (+e.target.value).toFixed(1);
      if (game.cameraRig) game.cameraRig.sensitivity = 0.0028 * cfg.sensitivity;
      game._saveSettings();
    });
    body.querySelector('#set-quality').value = cfg.quality;
    body.querySelector('#set-quality').addEventListener('change', (e) => game.setQuality(e.target.value));
    body.querySelector('#set-fullscreen')?.addEventListener('click', () => { game.toggleFullscreen(); this.showPanel('settings'); });
    body.querySelector('#set-cam').addEventListener('click', () => { game.toggleCamera(); this.showPanel('settings'); });
    body.querySelector('#set-sound').addEventListener('click', () => { cfg.sound = !cfg.sound; game._saveSettings(); this.showPanel('settings'); });
    const tracker = body.querySelector('#set-tracker');
    tracker.checked = cfg.tracker;
    tracker.addEventListener('change', (e) => { cfg.tracker = e.target.checked; game._saveSettings(); });
    const invert = body.querySelector('#set-invert');
    invert.checked = !!cfg.invertLook;
    invert.addEventListener('change', (e) => { cfg.invertLook = e.target.checked; game._saveSettings(); });

    body.querySelectorAll('button[data-action]').forEach(btn => {
      btn.addEventListener('click', () => this.beginCapture(btn.dataset.action, btn));
    });
    body.querySelector('#set-kb-reset')?.addEventListener('click', () => { game.resetBindings(); this.showPanel('settings'); });
  }

  _renderCredits(body) {
    body.innerHTML = `
      <div style="text-align:center;padding:12px;font-size:14px;line-height:1.8">
        <h3 style="color:var(--gold);letter-spacing:3px;margin:0 0 14px">CREDITS</h3>
        <p>A Stone Age survival experience built from primitives and code.</p>
        <p style="color:var(--text-dim)">World generation, physics and rendering written from scratch. No external assets.</p>
        <p style="margin-top:18px">Built for Arena.ai — Survival Gaem</p>
      </div>
    `;
  }

  // ---------- trade ----------
  _renderTrade(body) {
    const game = this.game;
    const npc = game.tradeNpc;
    if (!npc) { this.hidePanel(); return; }
    const tribe = game.tribes.tribes[npc.tribeId];
    let html = `<h3 style="color:${tribe.color};letter-spacing:1px">${npc.name} — ${npc.role}</h3>
      <p style="font-size:12px;color:var(--text-dim)">${tribe.name} · Rep: <b style="color:${game.tribes.getRep(npc.tribeId) >= 0 ? '#6ec86e' : '#e65c4a'}">${game.tribes.getRep(npc.tribeId)}</b></p>`;
    html += '<div>';
    for (const [i, t] of npc.trades.entries()) {
      const inTxt = Object.entries(t.in).map(([k, v]) => `${v} ${ITEMS[k]?.name ?? k}`).join(', ');
      const outTxt = Object.entries(t.out).map(([k, v]) => `${v} ${ITEMS[k]?.name ?? k}`).join(', ');
      html += `<div class="trade-item"><span class="trade-arrow">→</span><span style="flex:1;font-size:12px">${inTxt} <b style="color:var(--text-dim)">for</b> ${outTxt}</span><button class="btn small" data-t="${i}">Trade</button></div>`;
    }
    html += '</div>'
      + `<div class="empty-note" style="font-size:12px"><button class="btn small" id="trade-join">🤝 Join this tribe</button></div>`;
    body.innerHTML = html;
    body.querySelectorAll('button[data-t]').forEach(b => b.addEventListener('click', () => {
      game.tradeWithNpc(npc, +b.dataset.t);
      this._renderTrade(body);
    }));
    body.querySelector('#trade-join')?.addEventListener('click', () => { game.joinTribe(npc); this.hidePanel(); });
  }

  // ---------- chest ----------
  _renderChest(body) {
    const game = this.game;
    const chest = game.currentChest;
    if (!chest) { this.hidePanel(); return; }
    let html = '<p style="font-size:12px;color:var(--text-dim)">Chest storage: (click to take)</p><div class="inv-grid">';
    for (let i = 0; i < 8; i++) {
      const slot = chest.chest?.slots?.[i];
      const def = slot ? ITEMS[slot.id] : null;
      html += `<div class="item-cell" data-i="${i}" title="${def ? def.name : ''}">${def ? `<img src="${drawIcon(slot.id)}" style="width:36px;height:36px;image-rendering:pixelated"/>${slot.qty > 1 ? `<span class="count">${slot.qty}</span>` : ''}` : ''}</div>`;
    }
    html += '</div>';
    // inventory side — deposit
    html += '<p style="font-size:12px;color:var(--text-dim);margin-top:10px">Your inventory: (click to deposit)</p><div class="inv-grid">';
    for (let i = 0; i < game.inventory.slots.length; i++) {
      const slot = game.inventory.slots[i];
      if (!slot) continue;
      const def = ITEMS[slot.id];
      html += `<div class="item-cell" data-dep="${i}" title="${def ? def.name : ''}"><img src="${drawIcon(slot.id)}" style="width:36px;height:36px;image-rendering:pixelated"/>${slot.qty > 1 ? `<span class="count">${slot.qty}</span>` : ''}</div>`;
    }
    html += '</div><p class="empty-note" style="font-size:11px">Click a chest item to take it. Click an inventory item to deposit it.</p>';
    body.innerHTML = html;
    body.querySelectorAll('.item-cell[data-i]').forEach(el => el.addEventListener('click', () => {
      game.takeFromChest(+el.dataset.i);
      this._renderChest(body);
    }));
    body.querySelectorAll('.item-cell[data-dep]').forEach(el => el.addEventListener('click', () => {
      game.depositToChest(+el.dataset.dep);
      this._renderChest(body);
    }));
  }

  // ---------- saves ----------
  _renderSaves(body) {
    const game = this.game;
    const slots = game.saveManager.list();
    let html = '<div style="display:flex;flex-direction:column;gap:8px;">';
    for (const s of slots) {
      html += `<div class="trade-item"><span style="flex:1">Slot ${s.slot}${s.empty ? ' — empty' : ' — ' + s.name + ' · ' + new Date(s.date || 0).toLocaleDateString()}</span><button class="btn small primary" data-act="load" data-slot="${s.slot}" ${s.empty ? 'disabled' : ''}>Load</button><button class="btn small danger" data-act="delete" data-slot="${s.slot}" ${s.empty ? 'disabled' : ''}>Delete</button></div>`;
    }
    html += '</div><p class="empty-note" style="font-size:11px">New world starts in the first empty slot.</p>';
    body.innerHTML = html;
    body.querySelectorAll('button[data-act="load"]').forEach(b => b.addEventListener('click', () => { this.game.continueGame(+b.dataset.slot); }));
    body.querySelectorAll('button[data-act="delete"]').forEach(b => b.addEventListener('click', () => {
      if (confirm('Delete this save slot?')) { this.game.saveManager.delete(+b.dataset.slot); this._renderSaves(body); }
    }));
  }

  // ---------- help ----------
  _renderHelp(body) {
    const b = this.game._bindings;
    const key = (id) => formatCodeList(this.game._actionCodes(id));
    body.innerHTML = `
      <div style="font-size:13px;line-height:1.9">
        <p><b style="color:var(--gold)">Goal:</b> Survive, thrive and build a settlement in this ancient world.</p>
        <ul style="padding-left:18px;line-height:1.8">
          <li>🌾 Gather: trees → wood · rocks → stone/flint · bushes → berries · herbs → herbs · swamp → clay · river → fish</li>
          <li>⚔️ Craft tools & weapons — they consume durability per use</li>
          <li>🛠 Build campfires, chests and workbenches — a chest stores your inventory</li>
          <li>🦌 Hunt animals — carcass is harvestable to meat, hide, bone</li>
          <li>🤝 Meet tribes — talk, trade, join. Reputation matters.</li>
          <li>🌙 Night is dangerous — campfires ward off darkness, armor protects you</li>
          <li>💾 Progress autosaves every 30 seconds</li>
        </ul>
        <p style="color:var(--text-dim)">
          ${key('moveForward')} move · ${key('sprint')} sprint · ${key('jump')} jump · ${key('crouch')} crouch · LMB attack · ${key('interact')} interact · ${key('building')} build · ${key('crafting')} craft · ${key('inventory')} inventory · ${key('map')} map · 1–9 hotbar
        </p>
      </div>
    `;
  }
}

function panelTitle(name) {
  const titles = { inventory: 'Inventory', crafting: 'Crafting', building: 'Build', character: 'Character', map: 'Map', quests: 'Quests', settings: 'Settings', credits: 'Credits', trade: 'Trading', chest: 'Storage Chest', saves: 'Save Slots', help: 'Help' };
  return titles[name] ?? name;
}

function formatClock(hours) {
  const h = Math.floor(hours) % 24;
  const m = Math.floor((hours % 1) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function clamp01(v) { return Math.max(0, Math.min(1, v)); }

const biomeColors = {
  deep_water: '#0e2a44', shallow_water: '#2f6b7a', beach: '#d9c98a', grassland: '#7aa35c', forest: '#3f7a44', birch: '#4d7a4a', jungle: '#2f7a3d', swamp: '#3e5c44', riverbank: '#6f9a58', rocky: '#7d7a72', volcanic: '#3a3a3d', snow: '#e6ecf0',
};
