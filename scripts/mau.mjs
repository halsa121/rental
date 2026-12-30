// Dựng bảng mẫu phong cách để chủ dự án duyệt. Chạy: npm run mau → art/mau/
import { mkdirSync } from 'node:fs';
import { sheet, withArt } from './nap-ve.mjs';

const OUT = new URL('../art/mau/', import.meta.url);
const to = (name) => new URL(name, OUT);

await withArt(async (load) => {
  const { paintPerson, fitPerson, fullSize } = await load('nguoi');
  const { SAMPLES } = await load('mau-nguoi');
  const { smallLevel1, smallLevel5, mediumLevel1 } = await load('phong');
  mkdirSync(OUT, { recursive: true });
  const people = Object.values(SAMPLES), BG = 0x96a89cff;
  const guest = (n, pose, f, x, depth, flip = false) => ({ who: fitPerson(people[n], pose, f), x, depth, flip });
  const full = (...a) => fullSize(paintPerson(...a)), asleep = (size, ...who) => who.map((n) => size(people[n], 'sleep', 0));
  const rooms = {
    'phong-nho-cap-1': [smallLevel1, [], asleep(fitPerson, 1)],
    'phong-nho-cap-5': [smallLevel5, [], asleep(fitPerson, 0, 1)],
    'phong-vua-cap-1': [mediumLevel1, [], asleep(fitPerson, 0, 2)],
  };

  // Hàng trên: ban ngày có người đi lại. Hàng dưới: hai người nằm ngủ. Mỗi đơn vị cảnh là 4 điểm trên bảng.
  const board = sheet(1680, 1420, BG), day = { 'phong-nho-cap-1': [guest(1, 'walk', 2, 60, 80)], 'phong-nho-cap-5': [guest(1, 'walk', 2, 58, 84), guest(0, 'idle', 0, 32, 70)], 'phong-vua-cap-1': [guest(0, 'idle', 0, 84, 66), guest(2, 'walk', 2, 150, 88, true)] };
  Object.entries(rooms).forEach(([name, [paint, guests, sleepers]], i) => {
    const x = 32 + i * 416, empty = paint();
    board.put(paint(day[name]), x, 32, 2); board.put(paint(guests, sleepers), x, 726, 2);
    const file = sheet(empty.pw, empty.ph);
    file.put(empty, 0, 0); file.save(to(`${name}.png`));
  });
  board.save(to('bang-mau.png'));

  // So cỡ người trên cùng một chiếc giường: cỡ cũ bên trái, cỡ 80% bên phải.
  const compare = sheet(1600, 1392, BG);
  [[full, 0], [fitPerson, 1]].forEach(([size, i]) => compare.put(mediumLevel1([{ who: size(people[1], 'idle', 0), x: 72, depth: 66 }], asleep(size, 0, 2)), 32 + i * 800, 32, 4));
  compare.save(to('so-co-nguoi.png'));
});
