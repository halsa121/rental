import type Phaser from 'phaser';

export interface SpriteInfo {
  file: string;
  /** Kích thước theo đơn vị cảnh. */
  w: number;
  h: number;
  sign?: { x: number; y: number; w: number; h: number };
  lamp?: [number, number];
  /** Góc trên trái của miếng hình đặt chồng lên hình phòng. */
  at?: [number, number];
  /** Bốn đợt đồ khuân vào phòng: chỗ đặt trong hình phòng (đơn vị cảnh) và khung trong hình gộp (điểm ảnh). Khung thứ n tên là `${n}`. */
  loads?: { at: [number, number]; frame: [number, number, number, number] }[];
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
  do: 'sleep' | 'baby' | 'crib' | 'play' | 'cook' | 'desk' | 'study' | 'sofa' | 'wash' | 'hang';
  at: [number, number];
  via?: [number, number];
  turn?: boolean;
  crop?: [number, number];
  spare?: boolean;
  /** Chỗ này thuộc món đồ sắm cho con, xem `Goods` trong Haulage.ts. */
  goods?: string;
  /** Đồ chưa khuân tới nên chưa dùng được. */
  waiting?: boolean;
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

const ASSET_DIR = 'assets/';
/** Bản đăng lên claude.ai (`npm run artifact`): hình gộp trong vài file, `__ART_PACKS__` là số file. */
export const IS_ARTIFACT = import.meta.env.MODE === 'artifact';
declare const __ART_PACKS__: number;
const packed = new Map<string, string>();

/** Địa chỉ của một hình trong `public/assets/`. */
export const assetUrl = (file: string): string => packed.get(file) ?? ASSET_DIR + file;

async function fetchJson<T>(url: string): Promise<T> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Không tải được ${url} (${response.status})`);
  return response.json() as Promise<T>;
}

/** Tải danh sách hình. `onShare` nhận phần đã tải, từ 0 đến 1. */
export async function loadManifest(onShare: (share: number) => void): Promise<Manifest> {
  if (!IS_ARTIFACT) return fetchJson(`${ASSET_DIR}manifest.json`);
  let done = 0;
  await Promise.all(Array.from({ length: __ART_PACKS__ }, async (_, i) => {
    for (const [file, png] of await fetchJson<[string, string][]>(`./hinh-${i + 1}.json`)) packed.set(file, `data:image/png;base64,${png}`);
    onShare(++done / __ART_PACKS__);
  }));
  return fetchJson('./manifest.json');
}

export function preloadAll(scene: Phaser.Scene, manifest: Manifest): void {
  for (const [key, info] of Object.entries(manifest.sprites)) scene.load.image(key, assetUrl(info.file));
  const { frameW: frameWidth, frameH: frameHeight, people } = manifest.character;
  for (const [name, file] of Object.entries(people)) scene.load.spritesheet(personKey(name), assetUrl(file), { frameWidth, frameHeight });
  for (const [name, mover] of Object.entries(manifest.movers)) scene.load.spritesheet(personKey(name), assetUrl(mover.file), { frameWidth: mover.frameW, frameHeight: mover.frameH });
}

/** Cắt các hình gộp thành từng khung. */
export function cutLoads(scene: Phaser.Scene, manifest: Manifest): void {
  for (const [key, { loads = [] }] of Object.entries(manifest.sprites)) loads.forEach(({ frame: [x, y, w, h] }, i) => scene.textures.get(key).add(`${i}`, 0, x, y, w, h));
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
