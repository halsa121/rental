import Phaser from 'phaser';

export interface SpriteInfo {
  file: string;
  w: number;
  h: number;
  temp?: boolean;
  sign?: { x: number; y: number; w: number; h: number };
}

type Material = 'toc' | 'da' | 'ao' | 'tay' | 'quan' | 'giay';
type Layer = 'than' | 'quan' | 'giay' | 'ao' | 'toc';

/** Ngoại hình một người: [kiểu, màu] cho từng món. */
export interface LookSpec {
  toc: [string, string];
  ao: [string, string];
  quan: [string, string];
  giay: [string, string];
  tay: string;
  da: string;
}

export interface Manifest {
  sprites: Record<string, SpriteInfo>;
  character: {
    frameW: number;
    frameH: number;
    anchor: [number, number];
    anims: Record<string, { from: number; frames: number; fps: number }>;
    order: Layer[];
    layers: Record<Layer, Record<string, string>>;
    baseRamps: Record<Material, string[]>;
    ramps: Record<Material, Record<string, string[]>>;
    samples: Record<string, LookSpec>;
  };
}

export const ASSET_DIR = 'assets/';
const BODY = 'nguoi-lon';

export function preloadAll(scene: Phaser.Scene, manifest: Manifest): void {
  scene.load.setPath(ASSET_DIR);
  for (const [key, info] of Object.entries(manifest.sprites)) scene.load.image(key, info.file);
  for (const [layer, styles] of Object.entries(manifest.character.layers)) {
    for (const [style, file] of Object.entries(styles)) scene.load.image(`lop:${layer}:${style}`, file);
  }
}

/** Trả về `key` nếu đã có hình, nếu chưa thì vẽ một ô tạm cùng kích thước để game vẫn chạy. */
export function textureOr(scene: Phaser.Scene, key: string, w: number, h: number): string {
  if (scene.textures.exists(key)) return key;
  const texture = scene.textures.createCanvas(key, w, h);
  if (!texture) throw new Error(`Không tạo được hình tạm ${key}`);
  const ctx = texture.context;
  ctx.fillStyle = '#8a7358';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#e6d3a9';
  ctx.fillRect(2, 2, w - 4, h - 16);
  ctx.fillStyle = '#bf6a48';
  ctx.fillRect(2, h - 14, w - 4, 14);
  texture.refresh();
  return key;
}

const toRgb = (hex: string) => Number.parseInt(hex.slice(1), 16);

/** Ghép các lớp thành một texture đã đổi màu, kèm hoạt ảnh `${key}:idle` và `${key}:walk`. */
export function createCharacter(scene: Phaser.Scene, manifest: Manifest, key: string, look: LookSpec): void {
  if (scene.textures.exists(key)) return;
  const c = manifest.character;
  const chosen: Record<Material, string> = {
    toc: look.toc[1], da: look.da, ao: look.ao[1], tay: look.tay, quan: look.quan[1], giay: look.giay[1],
  };
  const swap = new Map<number, number>();
  for (const material of Object.keys(c.baseRamps) as Material[]) {
    const ramp = c.ramps[material][chosen[material]];
    if (!ramp) throw new Error(`Không có màu ${material}/${chosen[material]}`);
    c.baseRamps[material].forEach((hex, i) => swap.set(toRgb(hex), toRgb(ramp[i] as string)));
  }

  const frameCount = Object.values(c.anims).reduce((max, a) => Math.max(max, a.from + a.frames), 0);
  const texture = scene.textures.createCanvas(key, c.frameW * frameCount, c.frameH);
  if (!texture) throw new Error(`Không tạo được nhân vật ${key}`);
  for (const layer of c.order) {
    const style = layer === 'than' ? BODY : look[layer][0];
    const source = scene.textures.get(`lop:${layer}:${style}`).getSourceImage() as HTMLImageElement;
    texture.context.drawImage(source, 0, 0);
  }
  const image = texture.context.getImageData(0, 0, texture.width, texture.height);
  const px = image.data;
  for (let i = 0; i < px.length; i += 4) {
    if (px[i + 3] === 0) continue;
    const to = swap.get(((px[i] as number) << 16) | ((px[i + 1] as number) << 8) | (px[i + 2] as number));
    if (to === undefined) continue;
    px[i] = to >> 16;
    px[i + 1] = (to >> 8) & 0xff;
    px[i + 2] = to & 0xff;
  }
  texture.context.putImageData(image, 0, 0);
  texture.refresh();
  for (let f = 0; f < frameCount; f++) texture.add(f, 0, f * c.frameW, 0, c.frameW, c.frameH);
  for (const [name, anim] of Object.entries(c.anims)) {
    scene.anims.create({
      key: `${key}:${name}`,
      frames: scene.anims.generateFrameNumbers(key, { start: anim.from, end: anim.from + anim.frames - 1 }),
      frameRate: anim.fps,
      repeat: -1,
    });
  }
}

export const PIXEL_FONT = 'VT323';

const GLYPH = 8;

/**
 * Chữ pixel không nhoè. Điểm của VT323 cao 1/16 em nhưng chỉ rộng 1/20 em,
 * nên kéo ngang 1,25 lần thì mỗi điểm của chữ rơi đúng vào một pixel.
 * Dài quá `maxWidth` thì xích các chữ lại gần 1 px, vẫn dài thì cắt và thêm dấu ba chấm.
 */
export function createPixelText(scene: Phaser.Scene, key: string, text: string, color: string, maxWidth = 400): string {
  const ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('Trình duyệt không vẽ được chữ');
  let chars = [...text.normalize('NFC')];
  const advance = chars.length * GLYPH <= maxWidth ? GLYPH : GLYPH - 1;
  const fits = Math.floor((maxWidth - 1) / advance);
  if (chars.length > fits) chars = [...chars.slice(0, fits - 1).join('').trimEnd(), '…'];
  const w = chars.length * advance + 1;
  const h = 18;
  ctx.canvas.width = w;
  ctx.canvas.height = h;
  ctx.font = `16px ${PIXEL_FONT}`;
  ctx.fillStyle = color;
  chars.forEach((char, i) => {
    ctx.setTransform(1.25, 0, 0, 1, i * advance, 0);
    ctx.fillText(char, 0, 13);
  });
  const image = ctx.getImageData(0, 0, w, h);
  for (let i = 3; i < image.data.length; i += 4) image.data[i] = (image.data[i] as number) >= 128 ? 255 : 0;
  ctx.putImageData(image, 0, 0);
  if (scene.textures.exists(key)) scene.textures.remove(key);
  scene.textures.addCanvas(key, ctx.canvas);
  return key;
}
