import Phaser from 'phaser';
import type { Manifest } from './assets';

/** Một vòng đi 8 frame ở 10 hình/giây bước được chừng 27 px. Lệch số này thì chân bị trượt. */
const WALK_SPEED = 34;

/** Người đi dạo cho vui mắt trong một đoạn đất, không ảnh hưởng mô phỏng. */
export class Walker {
  private sprite: Phaser.GameObjects.Sprite;
  private shadow: Phaser.GameObjects.Image;
  private target: number;
  private waitMs: number;

  constructor(
    scene: Phaser.Scene,
    manifest: Manifest,
    private key: string,
    private range: [number, number],
    y: number,
    depth: number,
  ) {
    const { anchor, frameW, frameH } = manifest.character;
    const x = Phaser.Math.Between(range[0], range[1]);
    this.shadow = scene.add.image(x, y, 'bong').setOrigin(0.5, 0.5).setAlpha(0.28).setDepth(depth);
    this.sprite = scene.add.sprite(x, y, key).setOrigin(anchor[0] / frameW, anchor[1] / frameH).setDepth(depth);
    this.target = x;
    this.waitMs = Phaser.Math.Between(500, 4000);
    this.sprite.play({ key: `${key}:idle`, startFrame: Phaser.Math.Between(0, 5) });
  }

  update(ms: number): void {
    if (this.waitMs > 0) {
      this.waitMs -= ms;
      if (this.waitMs <= 0) {
        this.target = Phaser.Math.Between(this.range[0], this.range[1]);
        this.sprite.setFlipX(this.target < this.sprite.x);
        this.sprite.play(`${this.key}:walk`);
      }
      return;
    }
    const step = (WALK_SPEED * ms) / 1000;
    const left = this.target - this.sprite.x;
    if (Math.abs(left) <= step) {
      this.waitMs = Phaser.Math.Between(2000, 7000);
      this.sprite.setFlipX(false).play(`${this.key}:idle`);
    } else {
      this.sprite.x += Math.sign(left) * step;
    }
    this.shadow.x = this.sprite.x;
  }
}
