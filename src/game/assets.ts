import type Phaser from 'phaser';

export interface SpriteInfo {
  file: string;
  /** Kích thước theo đơn vị cảnh. */
  w: number;
  h: number;
  sign?: { x: number; y: number; w: number; h: number };
  lamp?: [number, number];
  /** Giữa lối ra vào của hình phòng. */
  door?: number;
  /** Chỗ khách nấu ăn, học, ngủ… trong phòng, hoặc chỗ giặt phơi ở khu chung. */
  spots?: Spot[];
  /** Chỗ ghế khách của quán nước. */
  seats?: number[];
  /** Chỗ người bán đứng, và ghế khách kèm hướng nhìn, trong hình một tiện ích. */
  shop?: { seller?: [number, number]; seats?: [number, number, 1 | -1][] };
}

/** Giải thích từng mục ở `Spot` trong art/ve/phong.ts. */
export interface Spot {
  do: 'sleep' | 'baby' | 'cook' | 'desk' | 'study' | 'sofa' | 'wash' | 'hang';
  at: [number, number];
  via?: [number, number];
  turn?: boolean;
  crop?: [number, number];
  spare?: boolean;
}

type Anims = Record<string, { from: number; frames: number; fps: number }>;
/** Dải khung hình; kích thước và điểm chân tính bằng điểm ảnh. */
export interface Strip {
  frameW: number;
  frameH: number;
  anchor: [number, number];
  anims: Anims;
}

export interface Manifest {
  /** Số điểm ảnh trên mỗi đơn vị cảnh. */
  density: number;
  sprites: Record<string, SpriteInfo>;
  character: Strip & { people: Record<string, string> };
  /** Người đi xe, gánh hàng: người và đồ vẽ liền một hình. */
  movers: Record<string, Strip & { file: string }>;
}

/** Tên hình kèm dải khung hình của một người hoặc một xe. */
export function stripOf(manifest: Manifest, name: string): { key: string; strip: Strip } {
  const strip = manifest.movers[name] ?? (manifest.character.people[name] ? manifest.character : null);
  if (!strip) throw new Error(`Manifest thiếu nhân vật ${name}`);
  return { key: personKey(name), strip };
}

export const ASSET_DIR = 'assets/';

export function preloadAll(scene: Phaser.Scene, manifest: Manifest): void {
  scene.load.setPath(ASSET_DIR);
  for (const [key, info] of Object.entries(manifest.sprites)) scene.load.image(key, info.file);
  const { frameW: frameWidth, frameH: frameHeight, people } = manifest.character;
  for (const [name, file] of Object.entries(people)) scene.load.spritesheet(personKey(name), file, { frameWidth, frameHeight });
  for (const [name, mover] of Object.entries(manifest.movers)) scene.load.spritesheet(personKey(name), mover.file, { frameWidth: mover.frameW, frameHeight: mover.frameH });
}

export const personKey = (name: string): string => `nguoi:${name}`;

/** Tạo hoạt ảnh `nguoi:<tên>:<tư thế>` cho mọi người và xe. */
export function createPeopleAnims(scene: Phaser.Scene, manifest: Manifest): void {
  for (const name of [...Object.keys(manifest.character.people), ...Object.keys(manifest.movers)]) {
    const { key, strip } = stripOf(manifest, name);
    for (const [pose, { from, frames, fps }] of Object.entries(strip.anims)) {
      scene.anims.create({
        key: `${key}:${pose}`,
        frames: scene.anims.generateFrameNumbers(key, { start: from, end: from + frames - 1 }),
        frameRate: fps,
        repeat: -1,
      });
    }
  }
}

/** Tên hình của cấp gần nhất từ `level` trở xuống, ví dụ cấp 7 chưa vẽ thì lấy cấp 5. */
export function levelTexture(manifest: Manifest, prefix: string, level: number): string {
  for (let i = level; i >= 1; i--) if (manifest.sprites[`${prefix}-${i}`]) return `${prefix}-${i}`;
  throw new Error(`Thiếu hình ${prefix}-1`);
}

export const PIXEL_FONT = 'VT323';

const GLYPH = 8;

/** Bề ngang của chữ khi chưa phải xích lại, tính bằng điểm ảnh. */
export const pixelTextWidth = (text: string): number => [...text.normalize('NFC')].length * GLYPH + 1;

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
