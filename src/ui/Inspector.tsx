/** Bảng chi tiết cho phòng, cư dân, khu giặt, tầng trệt và thang máy */
import { useState } from 'react';
import {
  AD_PACKAGES, FLOOR_TYPES, GATE_LEVELS, LAUNDRY_LEVELS, PARKING_LEVELS, ROOM_GRADES, ROOM_LEVELS, TRASH_LEVELS,
  WASHERS_AT_LEVEL, capacityOf, type Level,
} from '../data/config';
import {
  buildElevator, buildSlot, elevatorCost, fairRent, findRoom, groundUpgradeCost, laundryUpgradeCost, parkingCapacity,
  roomUpgradeCost, slotBuildCost, upgradeGround, upgradeLaundry, upgradeRoom, type GroundPart,
} from '../engine/building';
import { happinessFactors, laundryQueue, laundryUsers, makeBill, trashPct, vehicleCount } from '../engine/economy';
import { repairRoom } from '../engine/events';
import { relationsOf } from '../engine/lifecycle';
import { residents, roomOf, signContract, startAd } from '../engine/tenants';
import { WEEKS_PER_MONTH } from '../engine/time';
import type { Applicant, Branch, GameState, Person, Room } from '../engine/types';
import type { Selection } from '../renderer/scene';
import { store } from '../store/gameState';
import { Avatar, Bar, Modal, Stat, dong, money } from './common';

type Select = (s: Selection | null) => void;
export type Locate = (personId: string | null, roomId: string) => void;

function Upgrade({ levels, level, cost, onUpgrade, title }: { levels: Level[]; level: number; cost: number; onUpgrade: () => void; title: string }) {
  const { money: cash } = store.game!;
  const cur = levels[level - 1];
  const next = levels[level];
  return (
    <section className="space-y-1.5">
      <div className="row">
        <h3 className="h">{title} cấp {level}/10</h3>
        <span className="label">{cur.name}</span>
      </div>
      <div className="flex gap-0.5" aria-hidden="true">
        {levels.map((_, i) => <div key={i} className={`h-2 flex-1 border border-ink ${i < level ? 'bg-mustard' : 'bg-paper'}`} />)}
      </div>
      <p>{cur.items}</p>
      {next ? (
        <>
          <p className="border-l-4 border-mustard pl-2 text-muted">Cấp {level + 1}, {next.name}: {next.items}</p>
          <button className="btn btn-primary w-full" disabled={cash < cost} onClick={onUpgrade}>
            Nâng lên cấp {level + 1} · {money(cost)}
          </button>
          {cash < cost && <p className="label">Còn thiếu {money(cost - cash)}.</p>}
        </>
      ) : <p className="font-medium text-moss">Đã đạt cấp cao nhất.</p>}
    </section>
  );
}

export function PersonRow({ p, onSelect, note }: { p: Person; onSelect: Select; note?: string }) {
  return (
    <button className="flex w-full items-center gap-2 border border-line bg-paper p-1 text-left hover:bg-[#fff2cf]" onClick={() => onSelect({ type: 'person', id: p.id })}>
      <Avatar person={p} />
      <span className="min-w-0 flex-1">
        <span className="block truncate font-medium">{p.name}</span>
        <span className="label block truncate">{p.age} tuổi · {p.job}{note ? ` · ${note}` : ''}{p.alive ? '' : ' · đã mất'}</span>
      </span>
    </button>
  );
}

function ContractModal({ a, room, b, onClose }: { a: Applicant; room: Room; b: Branch; onClose: () => void }) {
  const [rent, setRent] = useState(Math.min(room.rent, a.budget));
  const [months, setMonths] = useState(12);
  const [deposit, setDeposit] = useState(1);
  const people = 1 + a.extras.length;
  return (
    <Modal title={`Hợp đồng thuê ${room.code}`} onClose={onClose}>
      <div className="space-y-2">
        <Stat label="Bên thuê" value={a.person.name} />
        <Stat label="Số người ở" value={people} />
        <label className="block" htmlFor="contract-rent">
          <span className="label">Giá phòng mỗi tháng (khách trả tối đa {dong(a.budget)})</span>
          <input id="contract-rent" className="field" type="number" step={50000} min={0} value={rent} onChange={(e) => setRent(Number(e.target.value))} />
        </label>
        <div className="grid grid-cols-2 gap-2">
          <label htmlFor="contract-months"><span className="label">Thời hạn</span>
            <select id="contract-months" className="field" value={months} onChange={(e) => setMonths(Number(e.target.value))}>
              {[6, 12, 24].map((m) => <option key={m} value={m}>{m} tháng</option>)}
            </select>
          </label>
          <label htmlFor="contract-deposit"><span className="label">Tiền cọc</span>
            <select id="contract-deposit" className="field" value={deposit} onChange={(e) => setDeposit(Number(e.target.value))}>
              {[1, 2].map((m) => <option key={m} value={m}>{m} tháng tiền phòng</option>)}
            </select>
          </label>
        </div>
        <Stat label="Điện" value={`${dong(b.pricing.elec)} / kWh`} />
        <Stat label="Nước" value={`${dong(b.pricing.water)} / m³`} />
        <Stat label="Phí dịch vụ" value={`${dong(b.pricing.service)} / người`} />
        <Stat label="Thu cọc ngay" value={dong(rent * deposit)} tone="var(--color-moss)" />
        <button className="btn btn-primary w-full" onClick={() => store.act((s) => signContract(s, b, a.id, { rent, months, depositMonths: deposit }), `${a.person.name} đã dọn vào ${room.code}.`) && onClose()}>
          Ký hợp đồng
        </button>
      </div>
    </Modal>
  );
}

function RoomPanel({ s, b, roomId, onSelect }: { s: GameState; b: Branch; roomId: string; onSelect: Select }) {
  const [signing, setSigning] = useState<string | null>(null);
  const x = findRoom(b, roomId);
  if (!x) return null;
  const { room, floorNo } = x;
  const g = ROOM_GRADES[room.grade];
  if (!room.built) {
    const cost = slotBuildCost(b, room);
    return (
      <div className="space-y-2">
        <h3 className="h">{room.code} · Ô sàn trống</h3>
        <p>Xây {g.name} ({g.cells} ô) có WC khép kín, {g.hasPrivateLaundry ? 'có góc giặt phơi riêng' : 'dùng khu giặt chung của tầng'}.</p>
        <button className="btn btn-primary w-full" disabled={s.money < cost} onClick={() => store.act((st) => buildSlot(st, b, room.id), `Đã xây xong ${room.code}.`)}>
          Xây phòng · {money(cost)}
        </button>
      </div>
    );
  }
  const people = residents(s, room);
  const fair = fairRent(b, room, floorNo);
  const bill = room.lastBill ?? (people.length ? makeBill(s, b, room) : null);
  const factors = happinessFactors(s, b, room, floorNo).sort((a, c) => a.value - c.value);
  const applicants = b.applicants.filter((a) => a.roomId === room.id);
  const adding = b.ads.some((a) => a.roomId === room.id);
  const setRent = (v: number) => store.act(() => void (room.rent = Math.max(0, v)));
  const signer = applicants.find((a) => a.id === signing);

  return (
    <div className="space-y-4">
      <div>
        <h3 className="h">{room.code} · {g.name}</h3>
        <p className="label">{g.cells} ô · tối đa {capacityOf(room.grade, room.level)} người lớn, {g.maxChildren} con · WC khép kín · {g.hasPrivateLaundry ? 'Giặt phơi riêng' : 'Giặt phơi chung'}</p>
      </div>

      {room.issue && (
        <div className="border-2 border-brick p-2">
          <p className="font-medium text-brick">{room.issue.label}</p>
          <button className="btn mt-1" onClick={() => store.act((st) => repairRoom(st, b, room.id), 'Đã sửa xong.')}>Gọi thợ sửa · {money(900_000 * g.areaCoef)}</button>
        </div>
      )}

      {people.length > 0 ? (
        <section className="space-y-1">
          <h4 className="font-bold">Người đang ở</h4>
          {people.map((p) => <PersonRow key={p.id} p={p} onSelect={onSelect} />)}
          {room.contract && <p className="label">Hợp đồng còn {Math.max(0, room.contract.months - Math.floor((s.week - room.contract.startWeek) / WEEKS_PER_MONTH))} tháng · cọc {money(room.contract.deposit)}</p>}
        </section>
      ) : (
        <section className="space-y-2">
          <h4 className="font-bold">Tìm khách thuê</h4>
          {applicants.map((a) => (
            <div key={a.id} className="space-y-1 border border-line bg-paper p-2">
              <div className="flex gap-2">
                <Avatar person={a.person} />
                <div className="min-w-0">
                  <p className="font-medium">{a.person.name}, {a.person.age} tuổi, {a.person.gender === 'm' ? 'nam' : 'nữ'}</p>
                  <p className="label">{a.person.job} · thu nhập {money(a.person.income)}</p>
                  <p className="label">{a.person.traits.join(', ')}</p>
                  <p className="label">{a.extras.length ? `Ở cùng: ${a.extras.map((e) => `${e.name} (${e.age})`).join(', ')}` : 'Ở một mình'} · trả tối đa {money(a.budget)}</p>
                </div>
              </div>
              <button className="btn btn-primary w-full" onClick={() => setSigning(a.id)}>Xem hợp đồng</button>
            </div>
          ))}
          {adding ? (
            <p className="border border-line bg-paper p-2">Tin đã đăng. Khách sẽ liên hệ sau 1 tuần game.</p>
          ) : (
            AD_PACKAGES.map((p) => (
              <button key={p.id} className="btn w-full justify-between!" disabled={s.money < p.cost} onClick={() => store.act((st) => startAd(st, b, room.id, p.id), 'Đã đăng tin.')}>
                <span>{p.name}</span><span className="num">{money(p.cost)}</span>
              </button>
            ))
          )}
        </section>
      )}

      <section className="space-y-1">
        <h4 className="font-bold">Giá phòng</h4>
        <div className="flex items-center gap-2">
          <button className="btn w-9" aria-label="Giảm giá 100 nghìn" onClick={() => setRent(room.rent - 100_000)}>-</button>
          <input id="room-rent" aria-label="Giá thuê mỗi tháng" className="field text-center" type="number" step={50000} value={room.rent} onChange={(e) => setRent(Number(e.target.value))} />
          <button className="btn w-9" aria-label="Tăng giá 100 nghìn" onClick={() => setRent(room.rent + 100_000)}>+</button>
        </div>
        <Stat label="Giá hợp lý theo thị trường" value={money(fair)} tone={room.rent > fair * 1.1 ? 'var(--color-brick)' : 'var(--color-moss)'} />
        <button className="btn w-full" onClick={() => store.act(() => b.floors.forEach((f) => f.rooms.forEach((r) => r.grade === room.grade && (r.rent = room.rent))), `Đã áp giá cho mọi ${g.name}.`)}>
          Áp giá này cho mọi {g.name}
        </button>
      </section>

      {bill && (
        <section className="space-y-0.5">
          <h4 className="font-bold">{room.lastBill ? 'Hóa đơn tháng vừa chốt' : 'Hóa đơn dự kiến'}</h4>
          <Stat label="Tiền phòng" value={dong(bill.rent)} />
          <Stat label={`Điện (${bill.kwh} kWh)`} value={dong(bill.elec)} />
          <Stat label={`Nước (${bill.m3} m³)`} value={dong(bill.water)} />
          <Stat label="Dịch vụ theo đầu người" value={dong(bill.service)} />
          <div className="row border-t-2 border-ink pt-1 font-bold"><span>Tổng cộng</span><span className="num">{dong(bill.total)}</span></div>
        </section>
      )}

      {factors.length > 0 && (
        <section className="space-y-0.5">
          <h4 className="font-bold">Vì sao khách vui hoặc buồn</h4>
          {factors.map((f) => <Stat key={f.label} label={f.label} value={f.value > 0 ? `+${f.value}` : f.value} tone={f.value > 0 ? 'var(--color-moss)' : 'var(--color-brick)'} />)}
        </section>
      )}

      <Upgrade title="Phòng" levels={ROOM_LEVELS[room.grade]} level={room.level} cost={roomUpgradeCost(b, room)} onUpgrade={() => store.act((st) => upgradeRoom(st, b, room.id))} />

      {signer && <ContractModal a={signer} room={room} b={b} onClose={() => setSigning(null)} />}
    </div>
  );
}

function PersonPanel({ s, personId, onSelect, onLocate }: { s: GameState; personId: string; onSelect: Select; onLocate?: Locate }) {
  const p = s.people[personId];
  if (!p) return <p>Người này không còn trong khu trọ.</p>;
  const home = roomOf(s, p.id);
  const rel = relationsOf(s, p);
  return (
    <div className="space-y-3">
      <div className="flex gap-3">
        <Avatar person={p} size={104} animate />
        <div>
          <h3 className="h">{p.name}</h3>
          <p>{p.age} tuổi · {p.gender === 'm' ? 'Nam' : 'Nữ'}</p>
          <p>{p.job}</p>
          <p className="label">{p.traits.join(', ')}</p>
          {p.dueWeek && <p className="font-medium text-brick">Đang mang thai</p>}
        </div>
      </div>
      <Stat label="Thu nhập mỗi tháng" value={p.income ? money(p.income) : 'Chưa đi làm'} />
      <div><Stat label="Hài lòng" value={`${p.happiness}/100`} /><Bar value={p.happiness} /></div>
      <div><Stat label="Sức khỏe" value={`${p.health}/100`} /><Bar value={p.health} /></div>
      {home && (
        <div className="grid grid-cols-2 gap-2">
          <button className="btn" onClick={() => onLocate?.(p.id, home.room.id)}>Tìm trên bản đồ</button>
          <button className="btn" onClick={() => onSelect({ type: 'room', id: home.room.id, floorNo: home.floorNo })}>
            Xem phòng {home.room.code}
          </button>
        </div>
      )}
      <section className="space-y-1">
        <h4 className="font-bold">Mối quan hệ</h4>
        {rel.partner && <PersonRow p={rel.partner} onSelect={onSelect} note={p.married ? (rel.partner.gender === 'm' ? 'Chồng' : 'Vợ') : 'Người yêu'} />}
        {rel.parents.map((q) => <PersonRow key={q.id} p={q} onSelect={onSelect} note={q.gender === 'm' ? 'Bố' : 'Mẹ'} />)}
        {rel.children.map((q) => <PersonRow key={q.id} p={q} onSelect={onSelect} note="Con" />)}
        {!rel.partner && !rel.parents.length && !rel.children.length && <p className="label">Chưa có người thân trong sổ tạm trú.</p>}
      </section>
    </div>
  );
}

function LaundryPanel({ s, b, floorNo }: { s: GameState; b: Branch; floorNo: number }) {
  const f = b.floors[floorNo - 1];
  if (!f) return null;
  if (FLOOR_TYPES[f.type].column === 'lounge')
    return (
      <div className="space-y-2">
        <h3 className="h">Sảnh ban công · Tầng {floorNo}</h3>
        <p>Cây xanh, ghế gỗ và kệ nhận bưu kiện. Mỗi phòng tầng này đã có giặt phơi riêng, nên đầu tầng là chỗ thư giãn và cộng uy tín cho cả khu trọ.</p>
      </div>
    );
  return (
    <div className="space-y-3">
      <h3 className="h">Khu giặt phơi chung · Tầng {floorNo}</h3>
      <Stat label="Người dùng" value={laundryUsers(s, f)} />
      <Stat label="Máy giặt" value={WASHERS_AT_LEVEL[f.laundryLevel - 1] || 'Giặt tay'} />
      <Stat label="Tình trạng" value={laundryQueue(s, f) ? 'Đang phải xếp hàng' : 'Thoải mái'} tone={laundryQueue(s, f) ? 'var(--color-brick)' : 'var(--color-moss)'} />
      <Upgrade title="Khu giặt" levels={LAUNDRY_LEVELS} level={f.laundryLevel} cost={laundryUpgradeCost(f.laundryLevel)} onUpgrade={() => store.act((st) => upgradeLaundry(st, b, f.id))} />
    </div>
  );
}

function GroundPanel({ s, b, part }: { s: GameState; b: Branch; part: GroundPart }) {
  const meta = { gate: ['Cổng trọ và hàng rào', GATE_LEVELS], parking: ['Nhà để xe', PARKING_LEVELS], trash: ['Khu tập kết rác', TRASH_LEVELS] } as const;
  const [title, levels] = meta[part];
  return (
    <div className="space-y-3">
      <h3 className="h">{title}</h3>
      {part === 'gate' && <Stat label="Giờ giấc" value={b.ground.gate >= 6 ? 'Tự do 24/24' : 'Đóng cổng sau 23h'} />}
      {part === 'parking' && (
        <div>
          <Stat label="Xe / sức chứa" value={`${vehicleCount(s, b)} / ${parkingCapacity(b)}`} />
          <Bar value={(vehicleCount(s, b) / parkingCapacity(b)) * 100} tone={vehicleCount(s, b) > parkingCapacity(b) ? 'var(--color-brick)' : 'var(--color-moss)'} />
        </div>
      )}
      {part === 'trash' && (
        <div>
          <Stat label="Độ đầy" value={`${Math.round(trashPct(b) * 100)}%`} />
          <Bar value={trashPct(b) * 100} tone={trashPct(b) > 0.8 ? 'var(--color-brick)' : 'var(--color-moss)'} />
          <p className="label">Xe rác đến {b.ground.trash >= 4 ? 'mỗi tuần' : 'hai tuần một lần'}.</p>
        </div>
      )}
      <Upgrade title="Hạng mục" levels={[...levels]} level={b.ground[part]} cost={groundUpgradeCost(part, b.ground[part])} onUpgrade={() => store.act((st) => upgradeGround(st, b, part))} />
    </div>
  );
}

export function ElevatorBox({ s, b }: { s: GameState; b: Branch }) {
  const cost = elevatorCost(b);
  return (
    <div className="space-y-2">
      <h3 className="h">Thang máy</h3>
      {b.elevator ? (
        <p>Đang chạy. Khách đi lại nhanh hơn, giá thuê tầng cao tốt hơn. Phí bảo trì 1,8 tr mỗi tháng.</p>
      ) : (
        <>
          <p>Từ tầng 3, khách phải leo bộ và bớt vui. Lắp thang máy để giữ giá tầng cao, phí bảo trì 1,8 tr mỗi tháng.</p>
          <button className="btn btn-primary w-full" disabled={s.money < cost} onClick={() => store.act((st) => buildElevator(st, b), 'Thang máy đã hoạt động.')}>
            Lắp thang máy · {money(cost)}
          </button>
        </>
      )}
    </div>
  );
}

export function Inspector({ s, selection, onSelect, onLocate }: { s: GameState; selection: Selection; onSelect: Select; onLocate?: Locate }) {
  const b = s.branches[s.active];
  if (selection.type === 'room') return <RoomPanel key={selection.id} s={s} b={b} roomId={selection.id!} onSelect={onSelect} />;
  if (selection.type === 'person') return <PersonPanel s={s} personId={selection.id!} onSelect={onSelect} onLocate={onLocate} />;
  if (selection.type === 'laundry') return <LaundryPanel s={s} b={b} floorNo={selection.floorNo!} />;
  if (selection.type === 'gate' || selection.type === 'parking' || selection.type === 'trash') return <GroundPanel s={s} b={b} part={selection.type} />;
  if (selection.type === 'elevator') return <ElevatorBox s={s} b={b} />;
  return null;
}
