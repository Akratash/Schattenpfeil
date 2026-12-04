import type Phaser from 'phaser';

/**
 * Text-Oberflaeche als HTML ueber dem Spiel: Dialoge, Truhenwahl, Banner, Buffs.
 * Schrift ist die Systemschrift (Arial am PC, Roboto auf Android) und wird in voller
 * Bildschirmaufloesung gezeichnet. Groessen sind in Spielpixeln angegeben (var(--u)).
 */
export interface Choice { id: string; name: string; desc: string; level: number; max: number }
export interface Buff { id: string; name: string; level: number }

/** Symbol einer Verbesserung (aus dem Grafikpaket, siehe tools/import-pack.mjs). */
export const iconUrl = (id: string) => `assets/pack/icons/${id}.png`;

const CSS = `
#ui { position: fixed; pointer-events: none; font-family: Arial, Roboto, "Helvetica Neue", sans-serif; color: #fff; overflow: hidden; }
#ui * { box-sizing: border-box; }
#ui .dlg { position: absolute; left: 50%; bottom: calc(var(--u) * 6px); transform: translateX(-50%); width: min(calc(var(--u) * 340px), 96%);
  background: linear-gradient(#211b30f2, #15111ff2); border: calc(var(--u) * 1px) solid #8f7ab8; border-radius: calc(var(--u) * 4px);
  box-shadow: 0 0 0 calc(var(--u) * 1px) #0008, 0 calc(var(--u) * 2px) calc(var(--u) * 8px) #0009;
  padding: calc(var(--u) * 7px) calc(var(--u) * 10px) calc(var(--u) * 9px); font-size: calc(var(--u) * 9px); line-height: 1.4; pointer-events: auto; }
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
#ui .hint { font-size: calc(var(--u) * 7px); color: #8a80a6; margin-top: calc(var(--u) * 5px); }
#ui .banner { position: absolute; left: 0; right: 0; top: 26%; text-align: center; transition: opacity .6s; text-shadow: 0 calc(var(--u) * 1px) calc(var(--u) * 2px) #000c; }
#ui .banner h1 { margin: 0; font-size: calc(var(--u) * 20px); color: #ffe9b0; }
#ui .banner div { font-size: calc(var(--u) * 8px); color: #fff; margin-top: calc(var(--u) * 2px); }
#ui img.icon { image-rendering: pixelated; display: block; }
#ui .buffs { position: absolute; left: calc(var(--u) * 5px); top: calc(var(--u) * 50px); display: flex; flex-wrap: wrap; gap: calc(var(--u) * 2px); width: calc(var(--u) * 96px); }
#ui .buffs div { position: relative; width: calc(var(--u) * 15px); height: calc(var(--u) * 15px); background: #0008; border: calc(var(--u) * .6px) solid #ffffff30; border-radius: calc(var(--u) * 3px); display: flex; align-items: center; justify-content: center; }
#ui .buffs img { height: calc(var(--u) * 12px); }
#ui .buffs span { position: absolute; right: calc(var(--u) * -1.5px); bottom: calc(var(--u) * -2px); font-size: calc(var(--u) * 6px); font-weight: bold; color: #ffd98a; text-shadow: 0 0 calc(var(--u) * 1px) #000, 0 0 calc(var(--u) * 2px) #000; }
#ui .card img { height: calc(var(--u) * 24px); margin: 0 auto; }
#ui .lvl { position: absolute; left: calc(var(--u) * 6px); top: calc(var(--u) * 40px); font-size: calc(var(--u) * 7px); font-weight: bold; color: #b8e0ff; text-shadow: 0 0 calc(var(--u) * 2px) #000; }
#ui .keys { position: absolute; left: calc(var(--u) * 6px); bottom: calc(var(--u) * 4px); font-size: calc(var(--u) * 6.5px); color: #fffc; text-shadow: 0 0 calc(var(--u) * 2px) #000; transition: opacity .8s; }
#ui .over { position: absolute; inset: 0; background: #000; opacity: 0; transition: opacity .9s; display: flex; flex-direction: column; align-items: center; justify-content: center; pointer-events: auto; }
#ui .over h2 { margin: 0; font-size: calc(var(--u) * 16px); color: #e0606a; }
#ui .over div { font-size: calc(var(--u) * 8px); color: #c8c0e0; margin-top: calc(var(--u) * 4px); }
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
  private keysEl!: HTMLDivElement;
  /** Fuer Tipp-Geraeusche (wird von der HUD gesetzt). */
  onType?: () => void;

  attach(game: Phaser.Game) {
    this.game = game;
    const style = document.createElement('style'); style.textContent = CSS; document.head.appendChild(style);
    this.root = document.createElement('div'); this.root.id = 'ui'; document.body.appendChild(this.root);
    this.lvlEl = this.add('lvl'); this.buffsEl = this.add('buffs'); this.keysEl = this.add('keys');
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
  setHud(on: boolean) { for (const el of [this.lvlEl, this.buffsEl, this.keysEl]) el.style.display = on ? '' : 'none'; }

  // ---------- Dialog ----------
  dialog(text: string, onClose?: () => void) {
    this.closeDialog();
    const [first, ...rest] = text.split('\n');
    const title = rest.length ? first : '';
    const full = rest.length ? rest.join('\n') : first;
    const el = this.add('dlg', `${title ? `<b>${esc(title)}</b>` : ''}<span></span><div class="more">▼</div>`);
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
    const veil = this.add('veil', `<h2>${esc(title)}</h2><div class="sub">${esc(sub)}</div><div class="cards"></div><button class="ok" disabled>Bestätigen</button><div class="hint">Karte antippen, dann bestätigen · Tastatur: 1 / 2 / 3, Enter</div>`);
    const cardsEl = veil.querySelector('.cards')!, ok = veil.querySelector('.ok') as HTMLButtonElement;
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
      if (['1', '2', '3'].includes(e.key) && +e.key <= choices.length) select(+e.key - 1);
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
  setLevel(level: number, extra = '') { const t = `Stufe ${level}${extra}`; if (this.lvlEl.textContent !== t) this.lvlEl.textContent = t; }
  setBuffs(list: Buff[]) {
    this.buffsEl.innerHTML = list.map((b) => `<div title="${esc(b.name)}"><img class="icon" src="${iconUrl(b.id)}" alt=""><span>${b.level}</span></div>`).join('');
  }
  setKeys(text: string, visible: boolean) { this.keysEl.textContent = text; this.keysEl.style.opacity = visible ? '1' : '0'; }

  /** Beim Szenenwechsel alles Offene schliessen. */
  reset() {
    if (this.dlg) { clearInterval(this.dlg.timer); this.dlg.el.remove(); this.dlg = undefined; }
    this.root.querySelectorAll('.veil,.banner,.toast,.over').forEach((e) => e.remove());
    this.picker = undefined; this.busy = false;
  }
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));

export const UI = new Overlay();
