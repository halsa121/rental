/** Bảng Xây dựng: thêm tầng, nâng cấp phòng, tiện ích và hạng mục tầng trệt */
import { useState } from 'react';
import {
  AMENITIES, FLOOR_TYPES, GATE_LEVELS, MAX_FLOORS, PARKING_LEVELS, ROOM_GRADES, TRASH_LEVELS, type Level,
} from '../data/config';
import {
  buildAmenity, buildSlot, groundUpgradeCost, laundryUpgradeCost, roomUpgradeCost, slotBuildCost, upgradeGround, upgradeLaundry, upgradeRoom,
  type GroundPart,
} from '../engine/building';
import type { Branch, GameState } from '../engine/types';
import type { Selection } from '../renderer/scene';
import { store } from '../store/gameState';
import { money } from './common';
import { ElevatorBox } from './Inspector';
import { FloorDialog, MiniPlan } from './Panels';

export type BuildTab = 'floor' | 'room' | 'amenity';
const SUBTABS: [BuildTab, string][] = [['floor', 'Tầng'], ['room', 'Phòng'], ['amenity', 'Tiện ích']];

export interface Focus {
  room: (roomId: string, floorNo: number) => void;
  amenity: (index: number) => void;
  select: (s: Selection) => void;
}

const Levels = ({ level }: { level: number }) => (
  <div className="flex gap-0.5" aria-hidden="true">
    {Array.from({ length: 10 }, (_, i) => <span key={i} className={`h-1.5 flex-1 rounded-sm ${i < level ? 'bg-mustard' : 'bg-line/40'}`} />)}
  </div>
);

function UpgradeRow({ title, note, level, cost, money: cash, onUpgrade, onView }: {
  title: string; note: string; level: number; cost: number; money: number; onUpgrade: () => void; onView: () => void;
}) {
  return (
    <div className="card space-y-1.5">
      <button className="row w-full cursor-pointer text-left" onClick={onView}>
        <b>{title}</b>
        <span className="label text-right">{note} · cấp {level}/10</span>
      </button>
      <Levels level={level} />
      {level >= 10 ? <p className="font-medium text-moss">Đã đạt cấp cao nhất</p> : (
        <button className="btn btn-primary w-full" disabled={cash < cost} onClick={onUpgrade}>
          Nâng lên cấp {level + 1} · {money(cost)}
        </button>
      )}
    </div>
  );
}

function FloorsTab({ s, b, focus }: { s: GameState; b: Branch; focus: Focus }) {
  const [open, setOpen] = useState(false);
  const full = b.floors.length >= MAX_FLOORS;
  return (
    <div className="space-y-3">
      <button className="btn btn-primary w-full text-base" disabled={full} onClick={() => setOpen(true)}>
        {full ? 'Đã xây hết số tầng' : `Xây tầng ${b.floors.length + 1}`}
      </button>
      <p className="label">Đang có {b.floors.length}/{MAX_FLOORS} tầng phòng. Có 5 mặt bằng sàn để chọn.</p>
      <ElevatorBox s={s} b={b} />
      <h3 className="h">Các tầng hiện có</h3>
      {b.floors.map((_, i) => b.floors.length - i).map((n) => {
        const f = b.floors[n - 1];
        return (
          <button key={f.id} className="card w-full cursor-pointer space-y-1.5 text-left" onClick={() => focus.room(f.rooms[0].id, n)}>
            <span className="row">
              <b>Tầng {n} · {FLOOR_TYPES[f.type].name}</b>
              <span className="label">{f.rooms.filter((r) => r.tenantIds.length).length}/{f.rooms.length} phòng có khách</span>
            </span>
            <MiniPlan type={f.type} />
          </button>
        );
      })}
      {open && (
        <FloorDialog
          s={s} b={b} onClose={() => setOpen(false)}
          onBuilt={() => focus.room(b.floors[b.floors.length - 1].rooms[0].id, b.floors.length)}
        />
      )}
    </div>
  );
}

function RoomsTab({ s, b, focus }: { s: GameState; b: Branch; focus: Focus }) {
  return (
    <div className="space-y-3">
      <p className="label">Nâng cấp thêm đồ đạc, tăng giá thuê hợp lý và làm khách đang ở vui hơn. Bấm tên phòng để xem tận nơi.</p>
      {b.floors.map((f, i) => (
        <section key={f.id} className="space-y-2">
          <h3 className="h">Tầng {i + 1}</h3>
          {FLOOR_TYPES[f.type].column === 'laundry' && (
            <UpgradeRow
              title="Khu giặt chung" note="Dùng cho phòng nhỏ" level={f.laundryLevel} cost={laundryUpgradeCost(f.laundryLevel)} money={s.money}
              onUpgrade={() => store.act((st) => upgradeLaundry(st, b, f.id), 'Đã nâng cấp khu giặt.')}
              onView={() => focus.select({ type: 'laundry', floorNo: i + 1 })}
            />
          )}
          {f.rooms.map((r) =>
            r.built ? (
              <UpgradeRow
                key={r.id} title={r.code} note={ROOM_GRADES[r.grade].name} level={r.level} cost={roomUpgradeCost(b, r)} money={s.money}
                onUpgrade={() => store.act((st) => upgradeRoom(st, b, r.id), `${r.code} đã được nâng cấp.`)}
                onView={() => focus.room(r.id, i + 1)}
              />
            ) : (
              <div key={r.id} className="card space-y-1.5 border-dashed!">
                <button className="row w-full cursor-pointer text-left" onClick={() => focus.room(r.id, i + 1)}>
                  <b>{r.code}</b><span className="label">Ô sàn trống · {ROOM_GRADES[r.grade].name}</span>
                </button>
                <button className="btn w-full" disabled={s.money < slotBuildCost(b, r)} onClick={() => store.act((st) => buildSlot(st, b, r.id), `Đã xây xong ${r.code}.`)}>
                  Xây phòng · {money(slotBuildCost(b, r))}
                </button>
              </div>
            ),
          )}
        </section>
      ))}
    </div>
  );
}

const GROUND: [GroundPart, string, Level[]][] = [
  ['gate', 'Cổng và hàng rào', GATE_LEVELS],
  ['parking', 'Nhà để xe', PARKING_LEVELS],
  ['trash', 'Khu tập kết rác', TRASH_LEVELS],
];

function AmenityTab({ s, b, focus }: { s: GameState; b: Branch; focus: Focus }) {
  return (
    <div className="space-y-3">
      <h3 className="h">Tiện ích trước cổng</h3>
      {AMENITIES.map((a, i) => {
        const own = b.amenities.includes(a.id);
        return (
          <div key={a.id} className="card space-y-1">
            <button className="row w-full cursor-pointer text-left" onClick={() => focus.amenity(i)}>
              <b>{a.name}</b><span className="label text-right">{a.income ? `thu ${money(a.income)}/tháng` : 'không thu phí'}</span>
            </button>
            <p className="label">{a.blurb} Nhu cầu thuê +{a.demand}, giá thuê +{Math.round(a.rentBonus * 100)}%.</p>
            {own ? <p className="font-medium text-moss">Đã xây</p> : (
              <button className="btn btn-primary w-full" disabled={s.money < a.cost} onClick={() => { if (store.act((st) => buildAmenity(st, b, a.id), `Đã mở ${a.name}.`)) focus.amenity(i); }}>
                Xây · {money(a.cost)}
              </button>
            )}
          </div>
        );
      })}
      <h3 className="h">Hạng mục tầng trệt</h3>
      {GROUND.map(([part, title, levels]) => (
        <UpgradeRow
          key={part} title={title} note={levels[b.ground[part] - 1].name} level={b.ground[part]} cost={groundUpgradeCost(part, b.ground[part])} money={s.money}
          onUpgrade={() => store.act((st) => upgradeGround(st, b, part), `Đã nâng cấp ${title.toLowerCase()}.`)}
          onView={() => focus.select({ type: part })}
        />
      ))}
    </div>
  );
}

export function BuildPanel({ s, b, tab, onTab, focus }: { s: GameState; b: Branch; tab: BuildTab; onTab: (t: BuildTab) => void; focus: Focus }) {
  return (
    <div className="space-y-3">
      <div className="flex gap-1" role="group" aria-label="Loại công trình">
        {SUBTABS.map(([id, label]) => (
          <button key={id} className={`btn flex-1 ${tab === id ? 'btn-on' : ''}`} aria-pressed={tab === id} onClick={() => onTab(id)}>{label}</button>
        ))}
      </div>
      {tab === 'floor' ? <FloorsTab s={s} b={b} focus={focus} /> : tab === 'room' ? <RoomsTab s={s} b={b} focus={focus} /> : <AmenityTab s={s} b={b} focus={focus} />}
    </div>
  );
}
