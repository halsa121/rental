/** Các tab: Tổng quan, Xây dựng, Sổ sách, Chi nhánh, Thử nghiệm */
import { useState } from 'react';
import { AMENITIES, FLOOR_ORDER, FLOOR_TYPES, MAX_FLOORS, ROOM_GRADES, UNIT_CELLS, type FloorTypeId } from '../data/config';
import { CITIES, LOCATIONS, locationById } from '../data/locations';
import { buildAmenity, buildFloor, builtRooms, floorBuildCost, makeBranch, occupancy, vacantRooms } from '../engine/building';
import { rollEvent } from '../engine/events';
import { advanceWeek } from '../engine/sim';
import { formatDate, dateOf } from '../engine/time';
import type { Branch, GameState } from '../engine/types';
import type { Scene, Selection } from '../renderer/scene';
import { fillDemoTower, store } from '../store/gameState';
import { Bar, Modal, Stat, dong, money } from './common';
import { ElevatorBox } from './Inspector';
import { LocationCard } from './Setup';

type Select = (s: Selection | null) => void;

export function Overview({ s, b, onSelect }: { s: GameState; b: Branch; onSelect: Select }) {
  const vacant = vacantRooms(b);
  return (
    <div className="space-y-3">
      <div>
        <h3 className="h">{b.name}</h3>
        <p className="label">{locationById(b.locationId).city} · {builtRooms(b).length} phòng · {b.floors.length} tầng phòng</p>
      </div>
      <div><Stat label="Lấp đầy" value={`${Math.round(occupancy(b) * 100)}%`} /><Bar value={occupancy(b) * 100} /></div>
      <div><Stat label="Uy tín khu trọ" value={`${Math.round(b.reputation)}/100`} /><Bar value={b.reputation} /></div>
      {vacant.length > 0 && (
        <section className="space-y-1">
          <h4 className="font-bold">Phòng đang trống</h4>
          {vacant.map(({ room, floorNo }) => {
            const n = b.applicants.filter((a) => a.roomId === room.id).length;
            const state = n ? `${n} người hỏi thuê` : b.ads.some((a) => a.roomId === room.id) ? 'đang đăng tin' : 'chưa đăng tin';
            return (
              <button key={room.id} className={`btn w-full justify-between! ${n ? 'btn-primary' : ''}`} onClick={() => onSelect({ type: 'room', id: room.id, floorNo })}>
                <span>{room.code} · {ROOM_GRADES[room.grade].name}</span><span className="label">{state}</span>
              </button>
            );
          })}
        </section>
      )}
      <section>
        <h4 className="font-bold">Chuyện trong xóm</h4>
        <ul className="space-y-1">
          {s.log.slice(0, 14).map((l, i) => (
            <li key={i} className="border-l-4 pl-2" style={{ borderColor: l.tone === 'good' ? 'var(--color-moss)' : l.tone === 'bad' ? 'var(--color-brick)' : 'var(--color-line)' }}>
              <span className="label block">T{dateOf(l.week).week}/{dateOf(l.week).month}, năm {dateOf(l.week).year}</span>
              {l.text}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function MiniPlan({ type }: { type: FloorTypeId }) {
  const t = FLOOR_TYPES[type];
  return (
    <div className="flex h-12 w-full border-2 border-ink text-center text-[10px] leading-tight">
      <div className="flex flex-col items-center justify-center border-r-2 border-ink bg-[#d3dfdb]" style={{ flex: 1 }}>
        <span aria-hidden="true">≋</span>{t.column === 'laundry' ? 'Khu giặt' : 'Sảnh'}
      </div>
      {t.rooms.map((g, i) => {
        const own = ROOM_GRADES[g].hasPrivateLaundry;
        return (
          <div key={i} className={`flex min-w-0 flex-col items-center justify-center overflow-hidden border-r border-ink last:border-r-0 ${own ? 'bg-mustard' : 'bg-paper'}`} style={{ flex: ROOM_GRADES[g].cells / UNIT_CELLS }}>
            <b>{ROOM_GRADES[g].cells} ô</b>
            {own ? 'Riêng' : 'Chung'}
          </div>
        );
      })}
    </div>
  );
}

export function FloorDialog({ s, b, onClose }: { s: GameState; b: Branch; onClose: () => void }) {
  return (
    <Modal title={`Xây tầng ${b.floors.length + 1}`} onClose={onClose} wide>
      <p className="mb-3">Càng ít phòng càng đắt. Tầng càng cao, móng và kết cấu càng tốn. Nhãn trên sơ đồ cho biết phòng giặt chung hay giặt riêng.</p>
      <div className="grid gap-3 sm:grid-cols-2">
        {FLOOR_ORDER.map((id) => {
          const t = FLOOR_TYPES[id];
          const cost = floorBuildCost(b, id);
          return (
            <div key={id} className="flex flex-col gap-2 border-2 border-ink bg-paper p-2">
              <div className="row"><h3 className="h">{t.name}</h3><span className="num font-bold">x{t.buildCoef}</span></div>
              <MiniPlan type={id} />
              <p className="flex-1">{t.blurb}</p>
              <button className="btn btn-primary" disabled={s.money < cost || b.floors.length >= MAX_FLOORS} onClick={() => store.act((st) => buildFloor(st, b, id), `Đã xây xong tầng ${b.floors.length + 1}.`) && onClose()}>
                Xây · {money(cost)}
              </button>
            </div>
          );
        })}
      </div>
    </Modal>
  );
}

export function BuildPanel({ s, b }: { s: GameState; b: Branch }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="space-y-4">
      <section className="space-y-2">
        <h3 className="h">Thêm tầng</h3>
        <p>Đang có {b.floors.length}/{MAX_FLOORS} tầng phòng. Chọn một trong 5 mặt bằng.</p>
        <button className="btn btn-primary w-full" disabled={b.floors.length >= MAX_FLOORS} onClick={() => setOpen(true)}>Xem 5 mặt bằng sàn</button>
      </section>
      <ElevatorBox s={s} b={b} />
      <section className="space-y-2">
        <h3 className="h">Tiện ích quanh trọ</h3>
        {AMENITIES.map((a) => {
          const own = b.amenities.includes(a.id);
          return (
            <div key={a.id} className="border border-line bg-paper p-2">
              <div className="row"><b>{a.name}</b><span className="label">{a.income ? `thu ${money(a.income)}/tháng` : 'không thu phí'}</span></div>
              <p className="label">{a.blurb} Nhu cầu thuê +{a.demand}, giá thuê +{Math.round(a.rentBonus * 100)}%.</p>
              {own ? <p className="font-medium text-moss">Đã xây</p> : (
                <button className="btn mt-1 w-full" disabled={s.money < a.cost} onClick={() => store.act((st) => buildAmenity(st, b, a.id), `Đã mở ${a.name}.`)}>Xây · {money(a.cost)}</button>
              )}
            </div>
          );
        })}
      </section>
      {open && <FloorDialog s={s} b={b} onClose={() => setOpen(false)} />}
    </div>
  );
}

export function LedgerPanel({ s, b }: { s: GameState; b: Branch }) {
  const price = (key: 'elec' | 'water' | 'service', label: string, unit: string, step: number, cost: number) => (
    <label className="block" htmlFor={`price-${key}`}>
      <span className="label">{label} ({unit}) · giá vốn {dong(cost)}</span>
      <input id={`price-${key}`} className="field" type="number" min={0} step={step} value={b.pricing[key]} onChange={(e) => store.act(() => void (b.pricing[key] = Math.max(0, Number(e.target.value))))} />
    </label>
  );
  return (
    <div className="space-y-4">
      <section className="space-y-2">
        <h3 className="h">Bảng giá</h3>
        {price('elec', 'Điện', 'đ/kWh', 100, 2600)}
        {price('water', 'Nước', 'đ/m³', 1000, 14000)}
        {price('service', 'Dịch vụ: rác, vệ sinh, Wi-Fi, gửi xe', 'đ/người', 10000, 70000)}
        <p className="label">Đặt giá điện trên 3.800 đ hoặc nước trên 25.000 đ sẽ làm khách bực. Giá phòng chỉnh trong bảng từng phòng.</p>
      </section>
      <section className="space-y-1">
        <h3 className="h">Sổ thu chi</h3>
        {!s.reports.length && <p>Sổ sẽ có dòng đầu tiên khi hết Tuần 4. Bấm x4 hoặc x8 để tới nhanh.</p>}
        {s.reports.slice(0, 12).map((r) => (
          <details key={r.week} className="border border-line bg-paper px-2 py-1">
            <summary className="row cursor-pointer">
              <span>Tháng {dateOf(r.week - 1).month}, năm {dateOf(r.week - 1).year}</span>
              <span className="num font-bold" style={{ color: r.net >= 0 ? 'var(--color-moss)' : 'var(--color-brick)' }}>{money(r.net)}</span>
            </summary>
            <Stat label="Tiền phòng" value={dong(r.rent)} />
            <Stat label="Điện, nước, dịch vụ" value={dong(r.utilities)} />
            <Stat label="Thu phụ" value={dong(r.extra)} />
            <Stat label="Giá vốn và bảo trì" value={`-${dong(r.costs)}`} />
          </details>
        ))}
      </section>
    </div>
  );
}

export function BranchPanel({ s }: { s: GameState }) {
  const [city, setCity] = useState(CITIES[0]);
  const [pick, setPick] = useState(LOCATIONS[0].id);
  const l = locationById(pick);
  const cost = l.landPrice + Math.round(120_000_000 * l.buildCoef);
  return (
    <div className="space-y-4">
      <section className="space-y-1">
        <h3 className="h">Khu trọ của bạn</h3>
        {s.branches.map((b, i) => (
          <button key={b.id} className={`btn w-full justify-between! ${i === s.active ? 'btn-on' : ''}`} aria-pressed={i === s.active} onClick={() => store.act((st) => void (st.active = i))}>
            <span className="truncate">{b.name}</span><span className="num">{Math.round(occupancy(b) * 100)}%</span>
          </button>
        ))}
        <p className="label">Khu không mở vẫn thu tiền và khách vẫn sống bình thường.</p>
      </section>
      <section className="space-y-2">
        <h3 className="h">Mua đất, mở khu mới</h3>
        <label htmlFor="branch-city"><span className="label">Tỉnh, thành</span>
          <select id="branch-city" className="field" value={city} onChange={(e) => { setCity(e.target.value); setPick(LOCATIONS.find((x) => x.city === e.target.value)!.id); }}>
            {CITIES.map((c) => <option key={c}>{c}</option>)}
          </select>
        </label>
        <label htmlFor="branch-area"><span className="label">Khu vực</span>
          <select id="branch-area" className="field" value={pick} onChange={(e) => setPick(e.target.value)}>
            {LOCATIONS.filter((x) => x.city === city).map((x) => <option key={x.id} value={x.id}>{x.area}</option>)}
          </select>
        </label>
        <LocationCard id={pick} />
        <button className="btn btn-primary w-full" disabled={s.money < cost} onClick={() => store.act((st) => {
          st.money -= cost;
          const b = makeBranch(st, pick);
          if (st.branches.some((x) => x.locationId === pick)) b.name += ` ${st.branches.length + 1}`;
          st.branches.push(b);
          st.active = st.branches.length - 1;
        }, 'Đã khai trương khu trọ mới.')}>
          Mua đất và xây · {money(cost)}
        </button>
      </section>
    </div>
  );
}

function Slider({ id, label, value, min = 1, max = 10, onChange }: { id: string; label: string; value: number; min?: number; max?: number; onChange: (v: number) => void }) {
  return (
    <label className="block" htmlFor={id}>
      <span className="row"><span>{label}</span><span className="num font-bold">{value}</span></span>
      <input id={id} type="range" className="w-full accent-[#a8434a]" min={min} max={max} value={value} onChange={(e) => onChange(Number(e.target.value))} />
    </label>
  );
}

export function DebugPanel({ s, b, scene }: { s: GameState; b: Branch; scene: Scene }) {
  const [, bump] = useState(0);
  const d = scene.debug;
  const view = (patch: Partial<typeof d>) => {
    Object.assign(d, patch);
    bump((n) => n + 1);
  };
  const run = (f: () => void) => {
    f();
    if (!store.ui.speed) store.setSpeed(1);
  };
  const residentsNow = () => scene.actors.residentAdults().filter((a) => !a.away && a.home);
  return (
    <div className="space-y-4">
      <p className="label">Công cụ kiểm thử. Thay đổi ở đây không tốn tiền.</p>
      <section className="space-y-2">
        <h3 className="h">Dựng nhanh</h3>
        <button className="btn btn-primary w-full" onClick={() => store.act((st) => fillDemoTower(st), 'Đã dựng tòa 5 tầng đủ 5 kiểu sàn.')}>Tòa 5 tầng đủ 5 kiểu sàn</button>
        <div className="grid grid-cols-2 gap-2">
          <button className="btn" onClick={() => store.act((st) => void (st.money += 1_000_000_000))}>+1 tỷ</button>
          <button className="btn" onClick={() => store.act((st) => { for (let i = 0; i < 4; i++) advanceWeek(st); })}>Qua 1 tháng</button>
          <button className="btn" onClick={() => store.act((st) => { for (let i = 0; i < 48; i++) { advanceWeek(st); st.events = []; } })}>Qua 1 năm</button>
          <button className="btn" onClick={() => store.act((st) => rollEvent(st, st.branches[st.active], true))}>Gọi sự kiện</button>
        </div>
        <p className="label">{formatDate(s.week)}</p>
      </section>
      <section className="space-y-1">
        <h3 className="h">Cấp phòng và khu giặt</h3>
        {(Object.keys(ROOM_GRADES) as (keyof typeof ROOM_GRADES)[]).map((g) => {
          const rooms = b.floors.flatMap((f) => f.rooms.filter((r) => r.grade === g && r.built));
          return rooms.length ? (
            <Slider key={g} id={`dbg-${g}`} label={`${ROOM_GRADES[g].name} (${ROOM_GRADES[g].cells} ô)`} value={rooms[0].level} onChange={(v) => store.act(() => rooms.forEach((r) => (r.level = v)))} />
          ) : (
            <p key={g} className="label">{ROOM_GRADES[g].name}: chưa có. Dựng tòa 5 tầng để thử.</p>
          );
        })}
        <Slider id="dbg-laundry" label="Khu giặt phơi chung" value={b.floors[0].laundryLevel} onChange={(v) => store.act(() => b.floors.forEach((f) => (f.laundryLevel = v)))} />
      </section>
      <section className="space-y-1">
        <h3 className="h">Tầng trệt</h3>
        <Slider id="dbg-gate" label="Cổng trọ" value={b.ground.gate} onChange={(v) => store.act(() => void (b.ground.gate = v))} />
        <Slider id="dbg-parking" label="Nhà để xe" value={b.ground.parking} onChange={(v) => store.act(() => void (b.ground.parking = v))} />
        <Slider id="dbg-trash" label="Khu tập kết rác" value={b.ground.trash} onChange={(v) => store.act(() => void (b.ground.trash = v))} />
        <Slider id="dbg-pfill" label="Độ đầy nhà xe (%)" min={0} max={120} value={Math.round((d.parkingFill ?? 0.5) * 100)} onChange={(v) => view({ parkingFill: v / 100 })} />
        <Slider id="dbg-tfill" label="Độ đầy khu rác (%)" min={0} max={100} value={Math.round((d.trashFill ?? 0.3) * 100)} onChange={(v) => view({ trashFill: v / 100 })} />
        <button className="btn w-full" onClick={() => view({ parkingFill: null, trashFill: null })}>Trả độ đầy về số liệu thật</button>
      </section>
      <section className="space-y-2">
        <h3 className="h">Thời tiết và giờ</h3>
        <div className="grid grid-cols-3 gap-2">
          <button className={`btn ${d.hour === 12 ? 'btn-on' : ''}`} onClick={() => view({ hour: 12 })}>Ngày</button>
          <button className={`btn ${d.hour === 22 ? 'btn-on' : ''}`} onClick={() => view({ hour: 21 })}>Đêm</button>
          <button className={`btn ${d.rain ? 'btn-on' : ''}`} onClick={() => view({ rain: d.rain ? null : true })}>Mưa</button>
        </div>
        <button className="btn w-full" onClick={() => view({ hour: null, rain: null })}>Trả giờ và thời tiết về tự động</button>
      </section>
      <section className="grid gap-2">
        <h3 className="h">Hoạt cảnh</h3>
        <button className="btn" onClick={() => run(() => {
          const list = residentsNow();
          const small = list.find((a) => !ROOM_GRADES[a.home!.room.grade].hasPrivateLaundry);
          const big = list.find((a) => ROOM_GRADES[a.home!.room.grade].hasPrivateLaundry);
          if (small) scene.actors.laundry(small, b);
          if (big) scene.actors.laundry(big, b);
          if (!small || !big) store.toast('Cần cả khách phòng nhỏ và phòng to. Dựng tòa 5 tầng trước.');
        })}>Giặt chung và giặt riêng song song</button>
        <button className="btn" onClick={() => run(() => { const a = residentsNow()[0]; if (a) scene.actors.goOut(a, scene.rainy(s, b)); })}>Khách dắt xe ra cổng</button>
        <button className="btn" onClick={() => run(() => { view({ hour: null }); scene.actors.hour = 23.5; const a = scene.actors.residentAdults()[0]; if (a) scene.actors.comeHome(a, b.ground.gate, scene.rainy(s, b)); })}>Khách về khuya 23:30</button>
        <button className="btn" onClick={() => run(() => scene.actors.shipper(b))}>Shipper giao hàng</button>
        <button className="btn" onClick={() => run(() => scene.actors.collectTrash(() => { b.ground.trashFill = 0; view({ trashFill: null }); }))}>Thu gom rác</button>
        <button className="btn" onClick={() => run(() => { const a = residentsNow()[0]; if (a) scene.actors.takeTrash(a, b.ground.trash); })}>Khách đi đổ rác</button>
      </section>
    </div>
  );
}
