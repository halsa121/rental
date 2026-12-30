import Phaser from 'phaser';
import { stripOf, type Manifest } from './assets';
import { depthAt } from './layout';
import { LIFT, type Waypoint } from './routes';

/** Đơn vị cảnh mỗi giây, khớp với sải chân của 8 khung hình đi ở 10 hình/giây. Lệch số này thì chân bị trượt. */
const WALK_SPEED = 27;
const STAIR_SPEED = 21;
/** Thang máy qua một tầng mất chừng hai giây. */
const LIFT_SPEED = 100;

/** Một người (hoặc gánh hàng) đi theo các điểm mốc. Chỉ để ngắm, không ảnh hưởng mô phỏng. */
export class Walker {
  private sprite: Phaser.GameObjects.Sprite;
  private shadow: Phaser.GameObjects.Image | null;
  private route: Waypoint[] = [];
  private zone = '';
  private key = '';
  private pose = '';
  private poses: ReadonlySet<string> = new Set();
  /** Còn đứng yên bao lâu nữa. */
  waitMs = 0;

  constructor(
    scene: Phaser.Scene,
    private manifest: Manifest,
    name: string,
    x: number,
    y: number,
    private pace = 1,
  ) {
    // Gánh hàng và xe đã có bóng vẽ sẵn trong hình
    this.shadow = manifest.movers[name] ? null : scene.add.image(x, y, 'bong').setScale(0.42, 0.5);
    this.sprite = scene.add.sprite(x, y, stripOf(manifest, name).key);
    this.become(name);
    this.moveTo(x, y);
  }

  get x(): number {
    return this.sprite.x;
  }

  get y(): number {
    return this.sprite.y;
  }

  /** Đi hết đường và đứng xong. */
  get free(): boolean {
    return this.route.length === 0 && this.waitMs <= 0;
  }

  /** Đổi sang người khác, dùng khi đã ra khỏi màn hình. */
  become(name: string): void {
    const { key, strip } = stripOf(this.manifest, name);
    this.key = key;
    this.poses = new Set(Object.keys(strip.anims));
    this.pose = '';
    this.sprite.setTexture(key).setOrigin(strip.anchor[0] / strip.frameW, strip.anchor[1] / strip.frameH).setScale(1 / this.manifest.density);
    this.play('idle', true);
  }

  go(route: Waypoint[]): void {
    this.route = [...route];
  }

  /** Đặt thẳng tới một chỗ, bỏ đường đang đi. */
  warp(x: number, y: number): void {
    this.route = [];
    this.zone = '';
    this.moveTo(x, y);
    this.play('idle');
  }

  destroy(): void {
    this.sprite.destroy();
    this.shadow?.destroy();
  }

  flip(left: boolean): this {
    this.sprite.setFlipX(left);
    return this;
  }

  play(pose: string, anyFrame = false): void {
    const next = this.poses.has(pose) ? pose : 'walk';
    if (next === this.pose) return;
    this.pose = next;
    this.sprite.play({ key: `${this.key}:${next}`, startFrame: anyFrame ? Phaser.Math.Between(0, 5) : 0 });
  }

  update(ms: number): void {
    const target = this.route[0];
    if (!target) {
      this.waitMs -= ms;
      return;
    }
    const dx = target.x - this.x, dy = target.y - this.y, left = Math.hypot(dx, dy);
    const climbing = target.zone === this.zone && target.zone.startsWith('stair');
    const riding = target.zone === this.zone && target.zone.startsWith(LIFT);
    const step = ((riding ? LIFT_SPEED : climbing ? STAIR_SPEED : WALK_SPEED) * this.pace * ms) / 1000;
    if (left <= step) {
      this.moveTo(target.x, target.y);
      this.zone = target.zone;
      this.route.shift();
      if (this.route.length === 0) this.play('idle');
      return;
    }
    if (Math.abs(dx) >= Math.abs(dy)) {
      this.flip(dx < 0).play('walk');
    } else {
      this.flip(false).play(dy < 0 ? 'up' : 'down');
    }
    this.moveTo(this.x + (dx / left) * step, this.y + (dy / left) * step);
    this.sprite.setVisible(!riding);
    this.shadow?.setVisible(!climbing && !riding);
  }

  private moveTo(x: number, y: number): void {
    const depth = depthAt(x, y);
    this.sprite.setPosition(x, y).setDepth(depth).setVisible(true);
    this.shadow?.setPosition(x, y - 0.5).setDepth(depth - 0.000001).setVisible(true);
  }
}
