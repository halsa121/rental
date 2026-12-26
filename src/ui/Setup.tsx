import { useEffect, useRef, useState } from 'react';
import { CITIES, GROUP_NAMES, LOCATIONS, demandWord, locationById, type Group } from '../data/locations';
import { Scene } from '../renderer/scene';
import { WORLD_W, floorTop } from '../renderer/world';
import { fillDemoTower, newGame } from '../store/gameState';
import { Stat, dong, money } from './common';

export function LocationCard({ id }: { id: string }) {
  const l = locationById(id);
  const total = Object.values(l.groups).reduce((a, b) => a + b, 0);
  return (
    <div className="space-y-1.5">
      <Stat label="Nhu cầu thuê trọ" value={`${l.demand}/100 · ${demandWord(l.demand)}`} />
      <Stat
        label="Khách chủ đạo"
        value={(Object.entries(l.groups) as [Group, number][]).sort((a, b) => b[1] - a[1]).map(([g, w]) => `${GROUP_NAMES[g]} ${Math.round((w / total) * 100)}%`).join(', ')}
      />
      <Stat label="Giá thuê phòng nhỏ cấp 1" value={`${dong(l.baseRent)} / tháng`} />
      <Stat label="Giá mua đất (mở chi nhánh)" value={money(l.landPrice)} />
      <Stat label="Hệ số chi phí xây" value={`x${l.buildCoef}`} />
      <Stat label="Tiện ích xung quanh" value={l.nearby.join(', ')} />
    </div>
  );
}

/** Cửa sổ xem trước: một xóm trọ 5 tầng đang sinh hoạt */
function Preview() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const demo = newGame('hn-caugiay');
    fillDemoTower(demo);
    demo.branches[0].name = 'Xóm trọ mẫu';
    demo.branches[0].floors.forEach((f, i) => f.rooms.forEach((r, k) => (r.level = 3 + ((i * 2 + k * 3) % 8))));
    demo.branches[0].floors.forEach((f) => (f.laundryLevel = 6));
    Object.assign(demo.branches[0].ground, { gate: 7, parking: 6, trash: 6 });
    const scene = new Scene();
    scene.actors.hour = 8;
    let raf = 0;
    let last = performance.now();
    let drawn = 0;
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      scene.update(dt, demo, 1);
      scene.actors.hour = 9 + ((now / 1000) % 6);
      if (now - drawn < 66) return;
      drawn = now;
      const world = scene.render(demo, null);
      const cv = ref.current;
      if (!cv) return;
      const c = cv.getContext('2d')!;
      c.imageSmoothingQuality = 'high';
      const sy = floorTop(3, 5) - 20;
      const sh = (cv.height * WORLD_W) / cv.width;
      c.drawImage(world, 0, sy, WORLD_W, sh, 0, 0, cv.width, cv.height);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);
  return <canvas ref={ref} width={1110} height={650} className="w-full rounded-lg border-2 border-ink" aria-label="Xem trước xóm trọ đang sinh hoạt" />;
}

export function Setup({ onPick }: { onPick: (id: string) => void }) {
  const [city, setCity] = useState(CITIES[0]);
  const [area, setArea] = useState(LOCATIONS[0].id);
  return (
    <main className="h-full overflow-y-auto">
      <div className="mx-auto grid max-w-6xl gap-4 p-4 lg:grid-cols-[1.25fr_1fr]">
        <section className="space-y-3">
          <h1 className="font-display text-6xl leading-none text-paper">Xóm Trọ</h1>
          <p className="max-w-xl text-paper">Bắt đầu với hai phòng trọ cũ. Sửa sang, tìm khách, xây thêm tầng, rồi nhìn con cái của khách lớn lên và quay lại thuê phòng.</p>
          <Preview />
        </section>
        <section className="panel space-y-3 p-4">
          <h2 className="h">Chọn nơi đặt móng</h2>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Tỉnh thành">
            {CITIES.map((c) => (
              <button key={c} className={`btn ${c === city ? 'btn-on' : ''}`} aria-pressed={c === city} onClick={() => { setCity(c); setArea(LOCATIONS.find((l) => l.city === c)!.id); }}>
                {c}
              </button>
            ))}
          </div>
          <div className="grid gap-2" role="group" aria-label="Khu vực">
            {LOCATIONS.filter((l) => l.city === city).map((l) => (
              <button key={l.id} className={`btn justify-between! ${l.id === area ? 'btn-on' : ''}`} aria-pressed={l.id === area} onClick={() => setArea(l.id)}>
                <span>{l.area}</span>
                <span className="num">{l.demand}/100</span>
              </button>
            ))}
          </div>
          <LocationCard id={area} />
          <button className="btn btn-primary w-full text-base" onClick={() => onPick(area)}>
            Xây xóm trọ ở đây
          </button>
          <p className="label">Vốn khởi đầu 150 triệu. Game tự lưu trên trình duyệt này.</p>
        </section>
      </div>
    </main>
  );
}
