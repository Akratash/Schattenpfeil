import type Phaser from 'phaser';

/**
 * Text-Oberflaeche als HTML ueber dem Spiel: Dialoge, Truhenwahl, Banner, Buffs.
 * Schrift ist die Systemschrift (Arial am PC, Roboto auf Android) und wird in voller
 * Bildschirmaufloesung gezeichnet. Groessen sind in Spielpixeln angegeben (var(--u)).
 */
export interface Choice { id: string; name: string; desc: string; level: number; max: number }
export interface Buff { id: string; name: string; level: number }

/** Symbol einer Verbesserung (aus dem Grafikpaket, siehe tools/import-pack.mjs). */
export interface ShopItem { id: string; name: string; desc: string; price: number; icon: string; soldOut?: string }
export interface TouchButton { id: string; label: string; icon: string; iconH: number; rotate?: number; x: number; y: number; r: number; usable: boolean; down?: boolean; cooldown?: number }
export interface TouchView { buttons: TouchButton[]; stick: { ox: number; oy: number; kx: number; ky: number } | null }

export const iconUrl = (id: string) => `assets/pack/icons/${id}.png`;

const CSS = `
#ui { position: fixed; pointer-events: none; font-family: Arial, Roboto, "Helvetica Neue", sans-serif; color: #fff; overflow: hidden; }
#ui * { box-sizing: border-box; }
#ui .dlg { position: absolute; left: 50%; bottom: calc(var(--u) * 6px); transform: translateX(-50%); width: min(calc(var(--u) * 340px), 96%);
  background: linear-gradient(#211b30f2, #15111ff2); border: calc(var(--u) * 1px) solid #8f7ab8; border-radius: calc(var(--u) * 4px);
  box-shadow: 0 0 0 calc(var(--u) * 1px) #0008, 0 calc(var(--u) * 2px) calc(var(--u) * 8px) #0009;
  padding: calc(var(--u) * 7px) calc(var(--u) * 10px) calc(var(--u) * 9px); font-size: calc(var(--u) * 9px); line-height: 1.4; pointer-events: auto; }
#ui .dlg.withface { padding-left: calc(var(--u) * 54px); min-height: calc(var(--u) * 52px); }
#ui .dlg img.face { position: absolute; left: calc(var(--u) * 8px); top: calc(var(--u) * 7px); height: calc(var(--u) * 38px); border-radius: calc(var(--u) * 3px); background: #0006; }
#ui .dlg b { display: block; color: #ffd98a; font-size: calc(var(--u) * 9.5px); margin-bottom: calc(var(--u) * 2px); }
#ui .dlg .more { position: absolute; right: calc(var(--u) * 7px); bottom: calc(var(--u) * 3px); color: #b8a6e0; font-size: calc(var(--u) * 7px); animation: bob .8s ease-in-out infinite; }
@keyframes bob { 50% { transform: translateY(calc(var(--u) * 1.5px)); } }
#ui .veil { position: absolute; inset: 0; background: radial-gradient(#140e22d8, #07040ef0); display: flex; flex-direction: column; align-items: center; justify-content: center; pointer-events: auto; animation: fade .2s; }
@keyframes fade { from { opacity: 0; } }
#ui .veil h2 { margin: 0; font-size: calc(var(--u) * 13px); color: #ffd98a; letter-spacing: .02em; text-shadow: 0 calc(var(--u) * 1px) 0 #000; }
#ui .veil .sub { font-size: calc(var(--u) * 8px); color: #b8aed0; margin: calc(var(--u) * 2px) 0 calc(var(--u) * 10px); }
#ui .cards { display: flex; gap: calc(var(--u) * 8px); }
#ui .card { width: calc(var(--u) * 106px); min-height: calc(var(--u) * 104px); padding: calc(var(--u) * 9px) calc(var(--u) * 8px); border-radius: calc(var(--u) * 5px);
  background: linear-gradient(#2c2342, #1d1730); border: calc(var(--u) * 1px) solid #5a4a7a; text-align: center; cursor: pointer;
  display: flex; flex-direction: column; gap: calc(var(--u) * 5px); transition: transform .12s, border-color .12s, box-shadow .12s; }
#ui .card.sel { border-color: #ffd98a; transform: translateY(calc(var(--u) * -3px)); box-shadow: 0 0 calc(var(--u) * 8px) #ffd98a66; background: linear-gradient(#3a2e58, #261d3e); }
#ui .card .key { font-size: calc(var(--u) * 7px); color: #8a7ab0; }
#ui .card .name { font-size: calc(var(--u) * 10px); font-weight: bold; color: #fff; }
#ui .card .desc { font-size: calc(var(--u) * 8px); color: #cfc6e6; line-height: 1.35; flex: 1; }
#ui .pips { display: flex; gap: calc(var(--u) * 2px); justify-content: center; }
#ui .pips i { width: calc(var(--u) * 5px); height: calc(var(--u) * 5px); border-radius: 50%; background: #3e3458; border: calc(var(--u) * .7px) solid #6a5a8e; }
#ui .pips i.on { background: #ffd98a; border-color: #ffd98a; }
#ui .pips i.new { background: #8be0a0; border-color: #8be0a0; }
#ui .ok { margin-top: calc(var(--u) * 12px); font: bold calc(var(--u) * 9px) Arial, Roboto, sans-serif; color: #1a1228; background: #ffd98a; border: 0;
  border-radius: calc(var(--u) * 4px); padding: calc(var(--u) * 5px) calc(var(--u) * 18px); cursor: pointer; }
#ui .ok:disabled { background: #4a4060; color: #8a80a0; cursor: default; }
#ui .ok.alt { background: #b89cff; }
#ui .hint { font-size: calc(var(--u) * 7px); color: #8a80a6; margin-top: calc(var(--u) * 5px); }
#ui .banner { position: absolute; left: 0; right: 0; top: 26%; text-align: center; transition: opacity .6s; text-shadow: 0 calc(var(--u) * 1px) calc(var(--u) * 2px) #000c; }
#ui .banner h1 { margin: 0; font-size: calc(var(--u) * 20px); color: #ffe9b0; }
#ui .banner div { font-size: calc(var(--u) * 8px); color: #fff; margin-top: calc(var(--u) * 2px); }
#ui img.icon { image-rendering: pixelated; display: block; }
#ui .goal { position: absolute; left: calc(var(--u) * 6px); top: calc(var(--u) * 49px); max-width: calc(var(--u) * 150px); font-size: calc(var(--u) * 6.5px); color: #ffe9a0; text-shadow: 0 0 calc(var(--u) * 2px) #000, 0 0 calc(var(--u) * 1px) #000; line-height: 1.25; }
#ui .goal:empty { display: none; }
#ui .goal { white-space: pre-line; }
#ui .err { position: absolute; left: 50%; top: calc(var(--u) * 4px); transform: translateX(-50%); max-width: 92%; background: #400c14ee; border: calc(var(--u) * 1px) solid #e05060; border-radius: calc(var(--u) * 3px); padding: calc(var(--u) * 3px) calc(var(--u) * 6px); font-size: calc(var(--u) * 6px); color: #ffd0d0; z-index: 20; }
#ui .buffs { position: absolute; left: calc(var(--u) * 5px); top: calc(var(--u) * 62px); display: flex; flex-wrap: wrap; gap: calc(var(--u) * 2px); width: calc(var(--u) * 96px); }
#ui .buffs div { position: relative; width: calc(var(--u) * 15px); height: calc(var(--u) * 15px); background: #0008; border: calc(var(--u) * .6px) solid #ffffff30; border-radius: calc(var(--u) * 3px); display: flex; align-items: center; justify-content: center; }
#ui .buffs img { height: calc(var(--u) * 12px); }
#ui .buffs span { position: absolute; right: calc(var(--u) * -1.5px); bottom: calc(var(--u) * -2px); font-size: calc(var(--u) * 6px); font-weight: bold; color: #ffd98a; text-shadow: 0 0 calc(var(--u) * 1px) #000, 0 0 calc(var(--u) * 2px) #000; }
#ui .card img { height: calc(var(--u) * 24px); margin: 0 auto; }
#ui .cards.many { gap: calc(var(--u) * 5px); }
#ui .cards.many .card { width: calc(var(--u) * 84px); padding: calc(var(--u) * 8px) calc(var(--u) * 5px); }
#ui .cards.many .card .desc { font-size: calc(var(--u) * 7.5px); }
#ui .lvl { position: absolute; left: calc(var(--u) * 6px); top: calc(var(--u) * 40px); font-size: calc(var(--u) * 7px); font-weight: bold; color: #b8e0ff; text-shadow: 0 0 calc(var(--u) * 2px) #000; }
#ui .keys { position: absolute; left: calc(var(--u) * 6px); bottom: calc(var(--u) * 4px); font-size: calc(var(--u) * 6.5px); color: #fffc; text-shadow: 0 0 calc(var(--u) * 2px) #000; transition: opacity .8s; }
#ui .boss { position: absolute; left: 50%; top: calc(var(--u) * 5px); transform: translateX(-50%); width: calc(var(--u) * 180px); text-align: center; text-shadow: 0 0 calc(var(--u) * 2px) #000; }
#ui .boss b { font-size: calc(var(--u) * 8px); color: #ffd0b0; letter-spacing: .05em; }
#ui .boss .bar { margin-top: calc(var(--u) * 2px); height: calc(var(--u) * 6px); background: #1a0e14d0; border: calc(var(--u) * 1px) solid #000; border-radius: calc(var(--u) * 2px); overflow: hidden; box-shadow: 0 0 0 calc(var(--u) * .6px) #a06060; }
#ui .boss .bar i { display: block; height: 100%; background: linear-gradient(#ff7060, #b02030); transition: width .15s; }
#ui .opts { display: flex; flex-direction: column; gap: calc(var(--u) * 9px); width: calc(var(--u) * 210px); margin-top: calc(var(--u) * 6px); }
#ui .opt { display: grid; grid-template-columns: calc(var(--u) * 62px) 1fr calc(var(--u) * 30px); align-items: center; gap: calc(var(--u) * 6px);
  padding: calc(var(--u) * 5px) calc(var(--u) * 7px); border-radius: calc(var(--u) * 4px); border: calc(var(--u) * 1px) solid transparent; }
#ui .opt.sel { border-color: #ffd98a; background: #ffffff0d; }
#ui .opt label { font-size: calc(var(--u) * 9px); font-weight: bold; }
#ui .opt output { font-size: calc(var(--u) * 8px); color: #ffd98a; text-align: right; }
#ui .opt input { width: 100%; accent-color: #ffd98a; height: calc(var(--u) * 10px); margin: 0; touch-action: none; }
#ui .over { position: absolute; inset: 0; background: #000; opacity: 0; transition: opacity .9s; display: flex; flex-direction: column; align-items: center; justify-content: center; pointer-events: auto; }
#ui .over h2 { margin: 0; font-size: calc(var(--u) * 16px); color: #e0606a; }
#ui .over div { font-size: calc(var(--u) * 8px); color: #c8c0e0; margin-top: calc(var(--u) * 4px); }
#ui .tbtn { position: absolute; border-radius: 50%; transform: translate(-50%, -50%); display: flex; flex-direction: column; align-items: center; justify-content: center;
  background: radial-gradient(circle at 50% 35%, #ffffff2e, #ffffff10 60%, #00000030); border: calc(var(--u) * .8px) solid #ffffff55;
  box-shadow: 0 calc(var(--u) * 1px) calc(var(--u) * 4px) #0006, inset 0 0 calc(var(--u) * 3px) #ffffff22; backdrop-filter: blur(2px); -webkit-backdrop-filter: blur(2px); transition: opacity .15s, transform .08s; }
#ui .tbtn img { image-rendering: pixelated; filter: drop-shadow(0 calc(var(--u) * .7px) 0 #0008); }
#ui .tbtn b { font-size: calc(var(--u) * 4.6px); color: #ffffffd0; font-weight: bold; margin-top: calc(var(--u) * .6px); letter-spacing: .03em; text-shadow: 0 0 calc(var(--u) * 1.5px) #000; }
#ui .tbtn.off { opacity: .38; }
#ui .tbtn.down { transform: translate(-50%, -50%) scale(.92); background: radial-gradient(circle at 50% 35%, #ffffff55, #ffffff22 60%, #00000030); }
#ui .tbtn .cd { position: absolute; inset: 0; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: calc(var(--u) * 7px); font-weight: bold; color: #fff; background: #0008; }
#ui .stick { position: absolute; border-radius: 50%; transform: translate(-50%, -50%); background: radial-gradient(#ffffff10, #ffffff22); border: calc(var(--u) * .8px) solid #ffffff40; }
#ui .knob { position: absolute; border-radius: 50%; transform: translate(-50%, -50%); background: radial-gradient(circle at 50% 35%, #ffffffaa, #ffffff55); box-shadow: 0 calc(var(--u) * 1px) calc(var(--u) * 3px) #0006; }
#ui .shop .card { cursor: default; min-height: calc(var(--u) * 96px); width: calc(var(--u) * 86px); }
#ui .shop .card .name { font-size: calc(var(--u) * 8.5px); }
#ui .shop .card .desc { font-size: calc(var(--u) * 7px); }
#ui .buy { font: bold calc(var(--u) * 7.5px) Arial, Roboto, sans-serif; color: #1a1228; background: #ffd98a; border: 0; border-radius: calc(var(--u) * 3px); padding: calc(var(--u) * 3px) calc(var(--u) * 6px); cursor: pointer; }
#ui .buy:disabled { background: #4a4060; color: #8a80a0; cursor: default; }
#ui .gold { font-size: calc(var(--u) * 9px); color: #ffd98a; font-weight: bold; margin: calc(var(--u) * 2px) 0 calc(var(--u) * 8px); }
#ui .toast { position: absolute; left: 50%; top: calc(var(--u) * 18px); transform: translateX(-50%); font-size: calc(var(--u) * 9px); font-weight: bold; color: #ffd98a; text-shadow: 0 0 calc(var(--u) * 3px) #000; transition: opacity .5s; }
`;

class Overlay {
  private game?: Phaser.Game;
  private root!: HTMLDivElement;
  private dlg?: { el: HTMLDivElement; body: HTMLSpanElement; full: string; shown: number; opened: number; timer: number; onClose?: () => void };
  private picker?: { advance: () => void };
  private busy = false;
  private buffsEl!: HTMLDivElement;
  private lvlEl!: HTMLDivElement;
  private goalEl!: HTMLDivElement;
  private keysEl!: HTMLDivElement;
  /** Fuer Tipp-Geraeusche (wird von der HUD gesetzt). */
  onType?: () => void;

  attach(game: Phaser.Game) {
    this.game = game;
    const style = document.createElement('style'); style.textContent = CSS; document.head.appendChild(style);
    this.root = document.createElement('div'); this.root.id = 'ui'; document.body.appendChild(this.root);
    this.lvlEl = this.add('lvl'); this.goalEl = this.add('goal'); this.buffsEl = this.add('buffs'); this.keysEl = this.add('keys');
    // Buffs immer unter dem Ziel (mit Nebenaufgaben ist das Ziel mehrzeilig)
    new ResizeObserver(() => {
      const g = this.goalEl;
      this.buffsEl.style.top = g.textContent ? `calc(${g.offsetTop + g.offsetHeight}px + var(--u) * 3px)` : '';
    }).observe(this.goalEl);
    this.setHud(false);
    this.layout();
    game.scale.on('resize', () => this.layout());
  }

  /** Legt die HTML-Ebene genau ueber das Spielbild. */
  layout() {
    if (!this.game) return;
    const r = this.game.canvas.getBoundingClientRect();
    Object.assign(this.root.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` });
    this.root.style.setProperty('--u', String(r.width / this.game.scale.width));
  }

  get blocking() { return !!this.dlg || !!this.picker || this.busy; }

  private add(cls: string, html = '', parent: HTMLElement = this.root) {
    const el = document.createElement('div'); el.className = cls; el.innerHTML = html; parent.appendChild(el); return el;
  }

  /** HUD-Teile (Stufe, Buffs, Tastenhilfe) im Titelbild aus-, im Spiel einblenden. */
  setHud(on: boolean) { for (const el of [this.lvlEl, this.goalEl, this.buffsEl, this.keysEl]) el.style.display = on ? '' : 'none'; }

  // ---------- Dialog ----------
  dialog(text: string, onClose?: () => void, face?: string) {
    this.closeDialog();
    const [first, ...rest] = text.split('\n');
    const title = rest.length ? first : '';
    const full = rest.length ? rest.join('\n') : first;
    const el = this.add('dlg', `${face ? `<img class="icon face" src="${face}" alt="">` : ''}${title ? `<b>${esc(title)}</b>` : ''}<span></span><div class="more">▼</div>`);
    if (face) el.classList.add('withface');
    const body = el.querySelector('span')!;
    body.style.whiteSpace = 'pre-line';
    const d = { el, body, full, shown: 0, opened: performance.now(), timer: 0, onClose };
    d.timer = window.setInterval(() => {
      if (d.shown >= d.full.length) { clearInterval(d.timer); return; }
      d.shown++; body.textContent = d.full.slice(0, d.shown);
      if (d.shown % 3 === 0) this.onType?.();
    }, 22);
    el.addEventListener('pointerdown', (e) => { e.stopPropagation(); this.advance(); });
    this.dlg = d;
  }

  private closeDialog() {
    if (!this.dlg) return;
    clearInterval(this.dlg.timer); this.dlg.el.remove();
    const cb = this.dlg.onClose; this.dlg = undefined; cb?.();
  }

  /** Weiter: Text ganz zeigen, Dialog schliessen oder Auswahl bestaetigen. */
  advance() {
    if (this.picker) { this.picker.advance(); return; }
    const d = this.dlg; if (!d || performance.now() - d.opened < 250) return;
    if (d.shown < d.full.length) { d.shown = d.full.length; d.body.textContent = d.full; return; }
    this.closeDialog();
  }

  // ---------- Truhe: Karte waehlen, dann bestaetigen ----------
  choose(title: string, sub: string, choices: Choice[], onPick: (id: string) => void) {
    const veil = this.add('veil', `<h2>${esc(title)}</h2><div class="sub">${esc(sub)}</div><div class="cards"></div><button class="ok" disabled>Bestätigen</button><div class="hint">Karte antippen, dann bestätigen · Tastatur: ${choices.map((_, i) => i + 1).join(' / ')}, Enter</div>`);
    const cardsEl = veil.querySelector('.cards')!, ok = veil.querySelector('.ok') as HTMLButtonElement;
    if (choices.length >= 4) cardsEl.classList.add('many');
    let sel = -1;
    const opened = performance.now();
    const cards = choices.map((c, i) => {
      const pips = Array.from({ length: c.max }, (_, k) => `<i class="${k < c.level ? 'on' : k === c.level ? 'new' : ''}"></i>`).join('');
      const el = this.add('card', `<div class="key">${i + 1}</div><img class="icon" src="${iconUrl(c.id)}" alt=""><div class="name">${esc(c.name)}</div><div class="desc">${esc(c.desc)}</div><div class="pips">${pips}</div>`, cardsEl as HTMLElement);
      el.addEventListener('pointerdown', (e) => { e.stopPropagation(); select(i); });
      return el;
    });
    const select = (i: number) => { sel = i; cards.forEach((c, k) => c.classList.toggle('sel', k === i)); ok.disabled = false; };
    const confirm = () => {
      if (sel < 0 || performance.now() - opened < 400) return;
      window.removeEventListener('keydown', keys, true);
      veil.remove(); this.picker = undefined; onPick(choices[sel].id);
    };
    const keys = (e: KeyboardEvent) => {
      if (['1', '2', '3', '4', '5'].includes(e.key) && +e.key <= choices.length) select(+e.key - 1);
      else if (e.key === 'ArrowLeft' || e.key === 'a') select(sel <= 0 ? choices.length - 1 : sel - 1);
      else if (e.key === 'ArrowRight' || e.key === 'd') select((sel + 1) % choices.length);
      else return;
      e.stopPropagation();
    };
    window.addEventListener('keydown', keys, true);
    ok.addEventListener('pointerdown', (e) => { e.stopPropagation(); confirm(); });
    veil.addEventListener('pointerdown', (e) => e.stopPropagation());
    this.picker = { advance: confirm };
  }

  // ---------- Haendler ----------
  shop(title: string, greeting: string, getState: () => { gold: number; items: ShopItem[] }, onBuy: (id: string) => void, onClose: () => void) {
    const veil = this.add('veil shop', `<h2>${esc(title)}</h2><div class="sub">${esc(greeting)}</div><div class="gold"></div><div class="cards"></div><button class="ok">Fertig</button>`);
    const cardsEl = veil.querySelector('.cards') as HTMLElement, goldEl = veil.querySelector('.gold') as HTMLElement;
    const opened = performance.now();
    const render = () => {
      const st = getState();
      goldEl.textContent = `Dein Gold: ${st.gold}`;
      cardsEl.innerHTML = '';
      for (const it of st.items) {
        const el = this.add('card', `<img class="icon" src="${it.icon}" alt=""><div class="name">${esc(it.name)}</div><div class="desc">${esc(it.desc)}</div><button class="buy">${it.soldOut ? esc(it.soldOut) : `Kaufen · ${it.price} Gold`}</button>`, cardsEl);
        const btn = el.querySelector('.buy') as HTMLButtonElement;
        btn.disabled = !!it.soldOut || st.gold < it.price;
        btn.addEventListener('pointerdown', (e) => { e.stopPropagation(); if (!btn.disabled) { onBuy(it.id); render(); } });
      }
    };
    render();
    const close = () => { if (performance.now() - opened < 400) return; veil.remove(); this.picker = undefined; onClose(); };
    (veil.querySelector('.ok') as HTMLElement).addEventListener('pointerdown', (e) => { e.stopPropagation(); close(); });
    veil.addEventListener('pointerdown', (e) => e.stopPropagation());
    this.picker = { advance: close };
  }

  // ---------- Optionen ----------
  /** Lautstaerke-Regler (0-100 %). Tastatur: hoch/runter waehlen, links/rechts aendern, Enter/Esc zurueck. */
  options(values: { music: number; sfx: number }, onChange: (kind: 'music' | 'sfx', v: number) => void, onClose: () => void) {
    const rows: { id: 'music' | 'sfx'; name: string }[] = [{ id: 'music', name: 'Musik' }, { id: 'sfx', name: 'Effekte' }];
    const veil = this.add('veil', `<h2>Optionen</h2><div class="sub">Lautstärke</div><div class="opts">${rows.map((r) =>
      `<div class="opt" data-id="${r.id}"><label>${r.name}</label><input type="range" min="0" max="100" step="5" value="${Math.round(values[r.id] * 100)}"><output>${Math.round(values[r.id] * 100)} %</output></div>`).join('')}</div>
      <button class="ok">Zurück</button><div class="hint">Regler ziehen · Tastatur: ↑ ↓ wählen, ← → ändern, Enter zurück</div>`);
    let sel = 0;
    const els = Array.from(veil.querySelectorAll<HTMLDivElement>('.opt'));
    const set = (i: number, v: number) => {
      const inp = els[i].querySelector('input')!, out = els[i].querySelector('output')!;
      v = Math.max(0, Math.min(100, Math.round(v / 5) * 5));
      inp.value = String(v); out.textContent = `${v} %`;
      onChange(rows[i].id, v / 100);
    };
    const hl = () => els.forEach((e, i) => e.classList.toggle('sel', i === sel));
    els.forEach((e, i) => {
      const inp = e.querySelector('input')!;
      inp.addEventListener('input', () => { sel = i; hl(); set(i, Number(inp.value)); });
      e.addEventListener('pointerdown', () => { sel = i; hl(); });
    });
    hl();
    const close = () => { window.removeEventListener('keydown', key, true); veil.remove(); this.picker = undefined; onClose(); };
    const key = (ev: KeyboardEvent) => {
      const k = ev.key;
      if (k === 'ArrowUp' || k === 'w' || k === 'W') { sel = (sel + els.length - 1) % els.length; hl(); }
      else if (k === 'ArrowDown' || k === 's' || k === 'S') { sel = (sel + 1) % els.length; hl(); }
      else if (k === 'ArrowLeft' || k === 'a' || k === 'A') set(sel, Number(els[sel].querySelector('input')!.value) - 10);
      else if (k === 'ArrowRight' || k === 'd' || k === 'D') set(sel, Number(els[sel].querySelector('input')!.value) + 10);
      else if (k === 'Enter' || k === 'Escape' || k === ' ') close();
      else return;
      ev.preventDefault(); ev.stopImmediatePropagation();
    };
    window.addEventListener('keydown', key, true);
    (veil.querySelector('.ok') as HTMLButtonElement).onclick = close;
    this.picker = { advance: close };
  }

  banner(title: string, sub: string) {
    const el = this.add('banner', `<h1>${esc(title)}</h1><div>${esc(sub)}</div>`);
    el.style.opacity = '0';
    requestAnimationFrame(() => (el.style.opacity = '1'));
    setTimeout(() => (el.style.opacity = '0'), 2800);
    setTimeout(() => el.remove(), 3500);
  }

  toast(text: string) {
    const el = this.add('toast', esc(text));
    setTimeout(() => (el.style.opacity = '0'), 1600);
    setTimeout(() => el.remove(), 2200);
  }

  gameOver(then: () => void) {
    this.busy = true;
    const el = this.add('over', '<h2>Nyra ist gefallen</h2><div>Die Hälfte des Goldes ist verloren.</div>');
    requestAnimationFrame(() => (el.style.opacity = '0.9'));
    setTimeout(() => { el.remove(); this.busy = false; then(); }, 2600);
  }

  // ---------- Dauerhafte Anzeigen ----------
  setGoal(text: string) { const t = text ? `Ziel: ${text}` : ''; if (this.goalEl.textContent !== t) this.goalEl.textContent = t; }
  /** Fehlermeldung oben einblenden, damit Tester sie fotografieren koennen. */
  error(text: string) {
    if (!this.root) return;
    const el = this.add('err', esc(text));
    setTimeout(() => el.remove(), 8000);
  }
  /** Grosse Abschlusstafel mit Knopf. */
  /** Abschlusstafel. Mit alt gibt es einen zweiten Knopf (z. B. New Game+). */
  ending(title: string, text: string, onClose: () => void, alt?: { label: string; onClick: () => void }) {
    const veil = this.add('veil', `<h2>${esc(title)}</h2><div class="sub" style="max-width:80%;text-align:center;white-space:pre-line">${esc(text)}</div><div style="display:flex;gap:calc(var(--u)*10px)">${alt ? `<button class="ok alt">${esc(alt.label)}</button>` : ''}<button class="ok main">Weiter</button></div>`);
    const close = () => { veil.remove(); this.picker = undefined; onClose(); };
    (veil.querySelector('.main') as HTMLButtonElement).onclick = close;
    if (alt) (veil.querySelector('.alt') as HTMLButtonElement).onclick = () => { veil.remove(); this.picker = undefined; alt.onClick(); };
    this.picker = { advance: close };
  }
  setLevel(level: number, extra = '') { const t = `Stufe ${level}${extra}`; if (this.lvlEl.textContent !== t) this.lvlEl.textContent = t; }
  setBuffs(list: Buff[]) {
    this.buffsEl.innerHTML = list.map((b) => `<div title="${esc(b.name)}"><img class="icon" src="${iconUrl(b.id)}" alt=""><span>${b.level}</span></div>`).join('');
  }
  setKeys(text: string, visible: boolean) { this.keysEl.textContent = text; this.keysEl.style.opacity = visible ? '1' : '0'; }

  /** Lebensbalken des Bosses oben in der Mitte; null blendet ihn aus. */
  private bossEl?: HTMLDivElement;
  setBoss(name: string | null, frac = 1) {
    if (!name) { this.bossEl?.remove(); this.bossEl = undefined; return; }
    if (!this.bossEl) this.bossEl = this.add('boss', `<b>${esc(name)}</b><div class="bar"><i></i></div>`);
    (this.bossEl.querySelector('i') as HTMLElement).style.width = `${Math.max(0, Math.min(1, frac)) * 100}%`;
  }

  // ---------- Touch-Steuerung (nur Anzeige; Eingaben verarbeitet die HUD-Szene) ----------
  private touchEls = new Map<string, HTMLDivElement>();
  private touchKey = '';
  setTouch(t: TouchView | null) {
    const key = JSON.stringify(t);
    if (key === this.touchKey) return;
    this.touchKey = key;
    const seen = new Set<string>();
    const el = (id: string, cls: string, html = '') => {
      seen.add(id);
      let e = this.touchEls.get(id);
      if (!e) { e = this.add(cls, html); this.touchEls.set(id, e); }
      return e;
    };
    const px = (v: number) => `calc(var(--u) * ${v}px)`;
    if (t) {
      for (const b of t.buttons) {
        const e = el(`b-${b.id}`, 'tbtn', `<img src="${b.icon}" alt="" style="height:${px(b.iconH)};${b.rotate ? `transform:rotate(${b.rotate}deg);margin:${px(3)} 0 ${px(1)}` : ''}"><b>${esc(b.label)}</b><div class="cd" style="display:none"></div>`);
        Object.assign(e.style, { left: px(b.x), top: px(b.y), width: px(b.r * 2), height: px(b.r * 2) });
        e.classList.toggle('off', !b.usable); e.classList.toggle('down', !!b.down);
        const cd = e.querySelector('.cd') as HTMLDivElement;
        cd.style.display = b.cooldown ? '' : 'none'; cd.textContent = b.cooldown ? String(b.cooldown) : '';
      }
      if (t.stick) {
        Object.assign(el('stick', 'stick').style, { left: px(t.stick.ox), top: px(t.stick.oy), width: px(44), height: px(44) });
        Object.assign(el('knob', 'knob').style, { left: px(t.stick.kx), top: px(t.stick.ky), width: px(18), height: px(18) });
      }
    }
    for (const [id, e] of this.touchEls) if (!seen.has(id)) { e.remove(); this.touchEls.delete(id); }
  }

  /** Beim Szenenwechsel alles Offene schliessen. */
  reset() {
    if (this.dlg) { clearInterval(this.dlg.timer); this.dlg.el.remove(); this.dlg = undefined; }
    this.root.querySelectorAll('.veil,.banner,.toast,.over').forEach((e) => e.remove());
    this.picker = undefined; this.busy = false;
    this.setBoss(null);
  }
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));

export const UI = new Overlay();
