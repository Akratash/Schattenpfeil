import Phaser from 'phaser';

/**
 * Fasst Tastatur, Gamepad und Touch zu einem Zustand zusammen.
 * Szenen lesen nur noch `move`, `shoot`, `roll`, `volley`.
 */
export class Controls {
  move = new Phaser.Math.Vector2();
  shoot = false;
  /** Einmal-Ausloeser: werden nach dem Lesen zurueckgesetzt. */
  roll = false;
  volley = false;
  /** Vom Touch-Overlay gesetzt. */
  touchMove = new Phaser.Math.Vector2();
  touchShoot = false;
  usingTouch = false;

  private keys: Record<string, Phaser.Input.Keyboard.Key>;
  private prevPad = { roll: false, volley: false };

  constructor(private scene: Phaser.Scene) {
    const kb = scene.input.keyboard!;
    this.keys = kb.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT,SPACE,J,K,L,SHIFT') as Record<string, Phaser.Input.Keyboard.Key>;
    kb.on('keydown-L', () => (this.roll = true));
    kb.on('keydown-SHIFT', () => (this.roll = true));
    kb.on('keydown-K', () => (this.volley = true));
  }

  update() {
    const k = this.keys;
    let x = (k.D.isDown || k.RIGHT.isDown ? 1 : 0) - (k.A.isDown || k.LEFT.isDown ? 1 : 0);
    let y = (k.S.isDown || k.DOWN.isDown ? 1 : 0) - (k.W.isDown || k.UP.isDown ? 1 : 0);
    let shoot = k.SPACE.isDown || k.J.isDown;

    const pad = this.scene.input.gamepad?.getPad(0);
    if (pad) {
      const ax = pad.leftStick.x, ay = pad.leftStick.y;
      if (Math.hypot(ax, ay) > 0.2) { x = ax; y = ay; }
      if (pad.left) x = -1; if (pad.right) x = 1; if (pad.up) y = -1; if (pad.down) y = 1;
      shoot = shoot || pad.A || pad.R2 > 0.3;
      const roll = pad.B || pad.L1 > 0, volley = pad.X || pad.Y;
      if (roll && !this.prevPad.roll) this.roll = true;
      if (volley && !this.prevPad.volley) this.volley = true;
      this.prevPad = { roll: !!roll, volley: !!volley };
    }

    if (this.touchMove.lengthSq() > 0.01) { x = this.touchMove.x; y = this.touchMove.y; }
    shoot = shoot || this.touchShoot;

    this.move.set(x, y);
    if (this.move.lengthSq() > 1) this.move.normalize();
    this.shoot = shoot;
  }

  consumeRoll() { const r = this.roll; this.roll = false; return r; }
  consumeVolley() { const v = this.volley; this.volley = false; return v; }
}
