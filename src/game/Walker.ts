import Phaser from 'phaser';
import { stripOf, type Manifest, type Strip } from './assets';
import { depthAt } from './layout';
import { LIFT, type Waypoint } from './routes';
import type { Outdoors } from './Weather';

/** Việc làm khi tới nơi. */
export interface Act {
  pose: string;
  /** Rời lối đi để ngồi hoặc nằm hẳn vào chỗ này. */
  at?: readonly [number, number];
  /** Nằm ngang, đầu quay sang trái. */
  turn?: boolean;
  /** Phần hình còn thấy khi nằm trên giường, ngồi sofa: nửa bề ngang và chiều cao, tính bằng điểm ảnh. */
  crop?: readonly [number, number];
  left?: boolean;
  /** Hơi nóng bốc lên từ bếp. */
  steam?: boolean;
  /** Gọi khi vừa tới nơi. */
  then?: () => void;
}
/** Món đồ bê theo khi đi. */
export type Load = 'gio-do' | 'thung-do' | 'do-nem' | 'do-noi' | 'do-giuong' | 'do-tu' | 'do-ban' | 'do-quat' | 'do-trang-tri';
/** Món cao hơn mức này thì ôm lệch sang bên khi đi xuống và ló ra sau lưng khi đi lên. */
const BULKY = 24;

/** Đơn vị cảnh mỗi giây, khớp với sải chân của 8 khung hình đi ở 10 hình/giây. Lệch số này thì chân bị trượt. */
const WALK_SPEED = 27;
const STAIR_SPEED = 21;
/** Thang máy qua một tầng mất chừng hai giây. */
const LIFT_SPEED = 100;

/** Hoạt ảnh không chạy nhanh quá mấy lần bình thường, vì hơn nữa thì chân nhảy loạn. */
const MAX_STRIDE = 3.5;

const UMBRELLAS = ['o-do', 'o-xanh', 'o-vang'] as const;

const heads = new Map<string, number>();
/** Người cao bao nhiêu điểm ảnh, đo từ khung hình đầu. */
function headOf(scene: Phaser.Scene, key: string, { frameH, anchor: [middle, foot] }: Strip): number {
  let height = heads.get(key);
  if (height === undefined) {
    let top = 0;
    while (top < frameH && !scene.textures.getPixelAlpha(Math.round(middle), top, key, 0)) top++;
    heads.set(key, (height = foot - top));
  }
  return height;
}

/** Một người (hoặc gánh hàng) đi theo các điểm mốc. Chỉ để ngắm, không ảnh hưởng mô phỏng. */
export class Walker {
  private sprite: Phaser.GameObjects.Sprite;
  private shadow: Phaser.GameObjects.Image | null;
  /** Món đồ đang bê, hoặc hơi nóng trên bếp. */
  private prop: Phaser.GameObjects.Image;
  /** Ô che khi mưa, và vòng nước quanh chân khi ngập. */
  private cover: Phaser.GameObjects.Image | null = null;
  private ripple: Phaser.GameObjects.Image | null = null;
  private head = 0;
  private route: Waypoint[] = [];
  private act: Act | null = null;
  private load: Load | null = null;
  /** Chỗ chân trên lối đi, khác vị trí hình khi đang nằm hoặc ngồi. */
  private foot: [number, number] = [0, 0];
  private zone = '';
  private key = '';
  private pose = '';
  /** Số khung hình của từng tư thế. */
  private poses: ReadonlyMap<string, number> = new Map();
  /** Đi và làm nhanh gấp mấy lần bình thường. */
  private rush = 1;
  /** Còn đứng yên bao lâu nữa. */
  waitMs = 0;

  constructor(
    private scene: Phaser.Scene,
    private manifest: Manifest,
    name: string,
    x: number,
    y: number,
    private pace = 1,
    private outdoors: Outdoors | null = null,
  ) {
    // Gánh hàng và xe đã có bóng vẽ sẵn trong hình
    this.shadow = manifest.movers[name] ? null : scene.add.image(x, y, 'bong').setScale(0.42, 0.5);
    this.sprite = scene.add.sprite(x, y, stripOf(manifest, name).key);
    this.prop = scene.add.image(x, y, 'hoi-nuoc').setVisible(false);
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

  /** Đang đứng yên, chưa đi đâu. */
  get resting(): boolean {
    return this.route.length === 0;
  }

  /** Điểm (x, y) có trúng người không. Ai đang trong thang máy thì không bấm được. */
  hit(x: number, y: number): boolean {
    if (!this.sprite.visible || !this.sprite.alpha) return false;
    const { x: fx, y: fy } = this.sprite;
    if (this.act?.turn && this.resting) return x > fx - 37 && x < fx + 1 && Math.abs(y - fy) < 11;
    const low = this.act?.crop && this.resting ? 19 : 0;
    return Math.abs(x - fx) < 10 && y > fy - this.head - 4 && y < fy - low + 1;
  }

  /** Đổi sang người khác, dùng khi đã ra khỏi màn hình. */
  become(name: string): void {
    const { key, strip } = stripOf(this.manifest, name);
    this.key = key;
    this.poses = new Map(Object.entries(strip.anims).map(([pose, { frames }]) => [pose, frames]));
    this.pose = '';
    this.sprite.setTexture(key).setOrigin(strip.anchor[0] / strip.frameW, strip.anchor[1] / strip.frameH).setScale(1 / this.manifest.density);
    this.head = headOf(this.scene, key, strip) / this.manifest.density;
    this.play('idle', true);
  }

  go(route: Waypoint[], act: Act | null = null, load: Load | null = null): void {
    this.stopAct();
    this.route = [...route];
    this.act = act;
    this.load = load;
    if (load) this.prop.setTexture(load).setOrigin(0.5, 1).setScale(1 / this.manifest.density).setAlpha(1);
    if (this.route.length === 0) this.arrive();
  }

  /** Bắt đầu làm một việc ngay tại chỗ. */
  start(act: Act): void {
    this.stopAct();
    this.act = act;
    this.arrive();
  }

  /** Trở lại dáng đứng bình thường, chân về lại lối đi. */
  private stopAct(): void {
    this.prop.setVisible(false);
    this.scene.tweens.killTweensOf(this.prop);
    if (!this.act) return;
    this.act = null;
    this.sprite.setAngle(0).setCrop();
    this.moveTo(this.foot[0], this.foot[1]);
    this.flip(false).play('idle');
  }

  private arrive(): void {
    this.prop.setVisible(false);
    this.load = null;
    const { act } = this;
    if (!act) return this.play('idle');
    this.play(act.pose, true);
    if (act.left !== undefined) this.flip(act.left);
    if (act.at) {
      const [x, y] = act.at, depth = depthAt(x, y);
      this.sprite.setPosition(x, y).setDepth(depth).setAngle(act.turn ? -90 : 0);
      this.shadow?.setVisible(false);
    }
    if (act.crop) {
      const [half, height] = act.crop, middle = this.sprite.width * this.sprite.originX;
      this.sprite.setCrop(middle - half, 0, half * 2, height);
    }
    if (act.steam) {
      const top = this.y - 44;
      this.prop.setTexture('hoi-nuoc').setOrigin(0.5, 1).setScale(1).setPosition(this.x + 10, top + 12).setDepth(this.sprite.depth + 0.000001).setAlpha(0.8).setVisible(true);
      this.scene.tweens.add({ targets: this.prop, y: top, alpha: 0, duration: 1400, repeat: -1, ease: 'Stepped', easeParams: [7] });
    }
    act.then?.();
  }

  /** Đặt thẳng tới một chỗ, bỏ đường đang đi. */
  warp(x: number, y: number): void {
    this.stopAct();
    this.route = [];
    this.zone = '';
    this.moveTo(x, y);
    this.play('idle');
  }

  destroy(): void {
    this.scene.tweens.killTweensOf(this.prop);
    this.prop.destroy();
    this.sprite.destroy();
    this.shadow?.destroy();
    this.cover?.destroy();
    this.ripple?.destroy();
  }

  /** Không hiện trong cảnh, ví dụ em bé đang được bế. */
  conceal(hidden: boolean): void {
    this.sprite.setAlpha(hidden ? 0 : 1);
    this.shadow?.setAlpha(hidden ? 0 : 1);
  }

  flip(left: boolean): this {
    this.sprite.setFlipX(left);
    return this;
  }

  play(pose: string, anyFrame = false): void {
    const next = this.poses.has(pose) ? pose : 'walk';
    if (next === this.pose) return;
    this.pose = next;
    this.sprite.play({ key: `${this.key}:${next}`, startFrame: anyFrame ? Phaser.Math.Between(0, this.poses.get(next)! - 1) : 0 });
  }

  /** Vội thì chân cũng bước nhanh theo, nhưng chỉ tới mức mắt còn nhìn kịp. */
  hurry(times: number): void {
    this.rush = times;
    this.sprite.anims.timeScale = Math.min(times, MAX_STRIDE);
  }

  update(ms: number): void {
    this.move(ms);
    this.dress();
  }

  /** Ở ngoài trời thì che ô khi mưa, lội nước khi ngập. Trong nhà (y âm) thì thôi. */
  dress(): void {
    const outside = this.sprite.visible && this.y > 2 && !this.act?.turn, { x, y } = this, depth = this.sprite.depth;
    const umbrella = outside && !!this.outdoors?.rain && this.shadow !== null, wading = outside && !!this.outdoors?.flood;
    if (umbrella && !this.cover) this.cover = this.scene.add.image(x, y, UMBRELLAS[Math.floor(x + y) % UMBRELLAS.length] ?? UMBRELLAS[0]).setOrigin(0.5, 0).setScale(1 / this.manifest.density);
    if (wading && !this.ripple) this.ripple = this.scene.add.image(x, y, 'gon-nuoc').setOrigin(0.5, 0.75);
    this.cover?.setVisible(umbrella).setPosition(x + (this.sprite.flipX ? -8 : 8), y - this.head - 8).setDepth(depth + 0.000002);
    this.ripple?.setVisible(wading).setPosition(x, y).setDepth(depth + 0.000003);
  }

  private move(ms: number): void {
    ms *= this.rush;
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
      if (this.route.length === 0) this.arrive();
      return;
    }
    if (Math.abs(dx) >= Math.abs(dy)) {
      this.flip(dx < 0).play(this.load ? 'hold' : 'walk');
    } else {
      this.flip(false).play(dy < 0 ? 'up' : 'down');
    }
    this.moveTo(this.x + (dx / left) * step, this.y + (dy / left) * step);
    this.sprite.setVisible(!riding);
    this.shadow?.setVisible(!climbing && !riding);
    if (this.load) {
      // Đi ngang thì đồ ở trước ngực, đi xuống thì ở giữa người, đi lên thì lưng che mất
      const { displayWidth: w, displayHeight: h } = this.prop, bulky = h > BULKY, reach = Math.max(9, w / 2 + 3), up = this.pose === 'up';
      const ahead = this.pose === 'hold' ? (dx < 0 ? -reach : reach) : bulky && !up ? reach - 2 : 0;
      this.prop.setPosition(this.x + ahead, this.y - (bulky ? 5 : 9)).setDepth(this.sprite.depth + (up ? -0.000001 : 0.000001)).setVisible(!riding && (bulky || !up));
    }
  }

  private moveTo(x: number, y: number): void {
    this.foot = [x, y];
    const depth = depthAt(x, y);
    this.sprite.setPosition(x, y).setDepth(depth).setVisible(true);
    this.shadow?.setPosition(x, y - 0.5).setDepth(depth - 0.000001).setVisible(true);
  }
}
