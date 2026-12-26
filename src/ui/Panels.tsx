import { useState, type ReactNode } from 'react';
import { AMENITIES, AMENITY_IDS, AMENITY_MAX_LEVEL, FACILITIES } from '../data/ground';
import { adultCap, LAUNDRY_LEVELS, LEVEL_RENT, ROOM_KINDS, ROOM_LEVELS } from '../data/floors';
import { JOB, TRAITS } from '../data/people';
import {
  elevatorCost, facilityCost, fairRent, findRoom, fmt, fmtShort, laundryCost, laundryStat, moodFactors, monthlyBill, parkingStat, people, priceCheck, priceLabel, roomBuildCost, trashStat, upgradeCost, usage, personLoad, MOOD_BASE,
} from '../engine/economy';
import { amenityCost, buildAmenity, buildElevator, buildRoom, repair, setRent, upgradeFacility, upgradeLaundry, upgradeRoom } from '../engine/game';
import { stageOf, STAGE_NAMES } from '../engine/life';
import { applicantFit } from '../engine/tenants';
import { shortDate } from '../engine/time';
import type { AmenityId, Person } from '../engine/types';
import { amenityArt } from '../renderer/sprites/outdoor';
import { store, useGame } from '../store/gameState';
import { Icon } from './icons';
import { Bar, Canvas, Face, Level, Money, Pay, PriceInput, Row, Sec } from './kit';

/** Bảng bên phải trên máy tính, tấm trượt đáy trên điện thoại. */
export function Side({ title, icon, sub, children, foot, onClose }: { title: ReactNode; icon: string; sub?: ReactNode; children: ReactNode; foot?: ReactNode; onClose?: () => void }) {
  return (
    <aside className="panel pop absolute z-30 flex flex-col max-sm:inset-x-1 max-sm:bottom-[66px] max-sm:max-h-[52%] sm:bottom-[92px] sm:right-2 sm:top-[118px] sm:w-[372px] lg:top-[68px]" data-side>
      <header className="head flex shrink-0 items-center gap-2 px-2 py-[6px]">
        <Icon name={icon} />
        <div className="min-w-0 flex-1">
          <h2 className="px truncate text-[24px] leading-[26px]">{title}</h2>
          {sub && <div className="truncate text-[17px] leading-[18px] text-sky2">{sub}</div>}
        </div>
        <button className="btn sm nav !min-h-[34px] !px-1" aria-label="Đóng bảng" onClick={onClose ?? (() => store.open({ target: undefined, window: undefined }))}><Icon name="close" /></button>
      </header>
      <div className="scroll min-h-0 flex-1 px-3 pb-2 pt-3">{children}</div>
      {foot && <footer className="flex shrink-0 flex-wrap justify-end gap-1 bg-sand px-2 py-[6px]">{foot}</footer>}
    </aside>
  );
}
const age = (p: Person) => (p.age < 1 ? 'chưa đầy 1 tuổi' : `${p.age} tuổi`);
export const PersonRow = ({ p, note }: { p: Person; note?: string }) => (
  <button className="card flex w-[calc(100%-4px)] cursor-pointer items-center gap-2 px-1 py-1 text-left hover:bg-[#fff0c4]" onClick={() => store.goPerson(p.id)}>
    <span className="-my-1 h-[62px] w-[72px] shrink-0 overflow-hidden"><Face p={p} scale={1.5} h={42} /></span>
    <span className="min-w-0 flex-1">
      <b className="block truncate">{p.name}</b>
      <span className="block text-[17px] leading-[19px] text-mute">{note ? `${note}, ` : ''}{age(p)}, {JOB[p.job].name.toLowerCase()}</span>
      {p.alive && <span className="mt-1 block w-[120px]"><Bar value={p.mood} label="Tâm trạng" /></span>}
    </span>
  </button>
);
const priceColor = (r: number) => (r <= 1.05 ? 'text-grn' : r <= 1.15 ? 'text-org' : 'text-red');

export function RoomPanel({ id }: { id: string }) {
  const { game } = useGame();
  const s = game!;
  const b = store.b;
  const r = findRoom(b, id);
  if (!r) return null;
  const { room, floor, fi } = r;
  const k = ROOM_KINDS[room.kind];
  if (floor.building > 0) return <Side title={room.code} icon="build" sub={k.name}><p>Tầng {fi + 1} đang thi công, còn {floor.building} tuần.</p></Side>;
  if (!room.built) return (
    <Side title={`Ô trống ${room.code}`} icon="build" sub={`Tầng ${fi + 1}`} foot={<Pay cost={roomBuildCost(s, b)} cash={s.cash} onClick={() => store.act(() => buildRoom(s, b, room))}>Xây phòng</Pay>}>
      <p>Phần sàn thô này đủ chỗ cho một {k.name}. Xây xong là cho thuê được ngay.</p>
      <Row label="Giá thuê dự kiến"><Money v={fairRent(s, b, fi, room)} /></Row>
      <p className="mt-2 text-mute">Khi Tầng 1 kín cả 6 phòng, bạn có thể xây thêm tầng mới.</p>
    </Side>
  );
  const ps = people(s, room.tenants);
  const ck = priceCheck(s, b, fi, room, ps);
  const load = ps.length ? ps.reduce((n, p) => n + personLoad(p), 0) : 1;
  const u = usage(room, load, s.week);
  const bill = room.lastBill ?? { week: -1, ...monthlyBill(b.prices, room.rent, u.kwh, u.m3, Math.max(1, ps.length)) };
  const next = ROOM_LEVELS[room.kind][room.level];
  const fits = b.applicants.filter((a) => applicantFit(s, b, fi, room, a).ok);
  return (
    <Side
      title={`${room.code} · ${k.name}`} icon="room" sub={`Tầng ${fi + 1}, tối đa ${adultCap(room.kind, room.level)} người lớn, ${k.maxChildren} trẻ em`}
      foot={next ? <Pay cost={upgradeCost(s, room)} cash={s.cash} onClick={() => store.act(() => upgradeRoom(s, b, fi, room))}>Nâng cấp {room.level + 1}</Pay> : <b className="py-2 text-[#8a5f14]">Phòng đã đạt cấp tối đa</b>}
    >
      {room.issue && (
        <div className="card mb-4 !bg-[#f6d3c6] p-2">
          <b className="text-red">{room.issue.label}</b>
          <p className="mb-1 text-[18px]">Khách đang bực: −{room.issue.penalty} hài lòng cho tới khi sửa xong.</p>
          <Pay cost={room.issue.cost} cash={s.cash} cls="red sm" onClick={() => store.act(() => repair(s, room))}>Sửa ngay</Pay>
        </div>
      )}
      <Sec title={`Cấp ${room.level}: ${ROOM_LEVELS[room.kind][room.level - 1][0]}`} right={<Level n={room.level} />}>
        <p className="text-[18px]">{ROOM_LEVELS[room.kind][room.level - 1][1]}.</p>
        {next && <p className="mt-1 bg-sky2 px-2 py-1 text-[18px]"><b>Cấp {room.level + 1}, {next[0]}:</b> {next[1]}. Giá thuê hợp lý tăng {Math.round((LEVEL_RENT[room.level] / LEVEL_RENT[room.level - 1] - 1) * 100)}%.</p>}
      </Sec>
      <Sec title={ps.length ? 'Người đang ở' : 'Phòng đang trống'}>
        {ps.map((p) => <PersonRow key={p.id} p={p} />)}
        {!ps.length && (fits.length ? (
          <button className="btn go w-[calc(100%-4px)]" onClick={() => store.open({ contract: { applicant: fits[0], roomId: room.id } })}>Xem {fits.length} khách phù hợp</button>
        ) : (
          <div>
            <p className="mb-1">{b.applicants.length ? 'Chưa khách nào hợp với phòng này ở mức giá hiện tại.' : 'Chưa có khách hỏi thuê.'} {room.vacant > 2 && `Đã trống ${room.vacant} tuần.`}</p>
            <button className="btn go" onClick={() => store.toggle('tenants')}><Icon name="horn" size={24} />Tìm khách thuê</button>
          </div>
        ))}
      </Sec>
      <Sec title="Giá thuê phòng">
        <PriceInput label="Tiền phòng mỗi tháng" value={room.rent} min={Math.round(ck.fairRent * 0.6 / 50_000) * 50_000} max={Math.round(ck.fairRent * 1.6 / 50_000) * 50_000} step={50_000} onChange={(v) => store.act(() => setRent(s, b, fi, room, v), true)} hint={<>Giá hợp lý khoảng {fmt(ck.fairRent)}. Tổng chi phí của khách: <b className={priceColor(ck.ratio)}>{priceLabel(ck.ratio).toLowerCase()}</b></>} />
      </Sec>
      <Sec title={room.lastBill ? 'Hóa đơn tháng gần nhất' : 'Hóa đơn dự kiến mỗi tháng'} right={room.contract && <button className="btn sm" onClick={() => store.open({ viewContract: room.id })}><Icon name="hand" size={24} />Hợp đồng</button>}>
        <Row label="Tiền phòng"><Money v={bill.rent} /></Row>
        <Row label={`Điện, ${bill.kwh} kWh`}><Money v={bill.electric} /></Row>
        <Row label={b.prices.waterMode === 'm3' ? `Nước, ${bill.m3} m³` : `Nước, ${bill.heads} người`}><Money v={bill.water} /></Row>
        <Row label={`Dịch vụ, ${bill.heads} người`}><Money v={bill.service} /></Row>
        <div className="mt-1 bg-sand px-2"><Row label="Tổng cộng" strong><Money v={bill.total} /></Row></div>
        {!!room.contract?.owed && <Row label="Đang nợ" strong><Money v={-room.contract.owed} /></Row>}
      </Sec>
    </Side>
  );
}

const REL = { single: 'Độc thân', dating: 'Đang hẹn hò', married: 'Đã kết hôn', widowed: 'Góa' } as const;
export function PersonPanel({ id }: { id: string }) {
  const { game } = useGame();
  const s = game!;
  const p = s.people[id];
  if (!p) return <Side title="Hồ sơ" icon="people"><p>Hồ sơ này không còn được lưu.</p></Side>;
  const home = s.buildings.find((b) => b.id === p.buildingId);
  const r = home && findRoom(home, p.roomId);
  const get = (i?: string) => (i ? s.people[i] : undefined);
  const partner = get(p.partnerId);
  const parents = p.parents.map(get).filter((x): x is Person => !!x);
  const kids = p.children.map(get).filter((x): x is Person => !!x);
  const factors = home && r && p.alive ? moodFactors(s, home, r.fi, r.room, p).sort((a, b) => Math.abs(b.value) - Math.abs(a.value)) : [];
  return (
    <Side title={p.name} icon="face" sub={p.alive ? (r ? `Phòng ${r.room.code}, ${home!.name}` : 'Đã chuyển đi') : 'Đã qua đời'}
      foot={<>{r && <button className="btn" onClick={() => store.goRoom(r.room.id)}><Icon name="room" size={24} />Xem phòng</button>}<button className="btn blu" onClick={() => store.open({ family: p.id })}><Icon name="tree" size={24} />Cây gia đình</button></>}>
      <div className="mb-4 flex gap-3">
        <div className="card grid h-[200px] w-[136px] shrink-0 place-items-end justify-center overflow-hidden !bg-sky2 pb-1"><Face p={p} scale={3} h={62} className="!mx-[-6px]" /></div>
        <div className="min-w-0 flex-1">
          <Row label="Tuổi">{p.alive ? age(p) : `mất năm ${p.deathYear}`}</Row>
          <Row label="Giai đoạn">{STAGE_NAMES[stageOf(p.age)]}</Row>
          <Row label="Nghề">{JOB[p.job].name}</Row>
          {p.income > 0 && <Row label="Thu nhập"><Money v={p.income} short /></Row>}
          <Row label="Tình cảm">{p.age < 18 ? 'Còn nhỏ' : REL[p.relation]}</Row>
          {p.since !== undefined && r && <Row label="Dọn vào">{shortDate(p.since)}</Row>}
          {p.bornHere && <p className="mt-1 bg-[#f6d6dc] px-2 text-[17px]">Sinh ra tại khu trọ</p>}
          {p.pregnant !== undefined && <p className="mt-1 bg-[#f6d6dc] px-2 text-[17px]">Sắp sinh, còn {p.pregnant} tuần</p>}
          {p.wedding !== undefined && <p className="mt-1 bg-[#f6d6dc] px-2 text-[17px]">Cưới sau {Math.max(1, p.wedding - s.week)} tuần, nên chừa một phòng trống</p>}
        </div>
      </div>
      {p.alive && (
        <Sec title="Tình trạng">
          <div className="grid grid-cols-[84px_1fr_36px] items-center gap-x-2 gap-y-1">
            <span>Tâm trạng</span><Bar value={p.mood} label="Tâm trạng" /><b className="num text-right">{Math.round(p.mood)}</b>
            <span>Sức khỏe</span><Bar value={p.health} label="Sức khỏe" /><b className="num text-right">{Math.round(p.health)}</b>
          </div>
        </Sec>
      )}
      {factors.length > 0 && (
        <Sec title="Điều ảnh hưởng tới hài lòng">
          <Row label="Mức nền">{MOOD_BASE}</Row>
          {factors.map((f) => <Row key={f.label} label={f.label}><b className={`num ${f.value < 0 ? 'text-red' : 'text-grn'}`}>{f.value > 0 ? '+' : '−'}{Math.abs(f.value)}</b></Row>)}
        </Sec>
      )}
      {p.traits.length > 0 && (
        <Sec title="Tính cách">
          {p.traits.map((t) => <Row key={t} label={TRAITS[t].hint}><b>{TRAITS[t].name}</b></Row>)}
        </Sec>
      )}
      {partner && <Sec title={p.relation === 'dating' ? 'Người yêu' : 'Vợ/chồng'}><PersonRow p={partner} /></Sec>}
      {parents.length > 0 && <Sec title="Cha mẹ">{parents.map((x) => <PersonRow key={x.id} p={x} note={x.gender === 'M' ? 'Bố' : 'Mẹ'} />)}</Sec>}
      {kids.length > 0 && <Sec title="Con cái">{kids.map((x) => <PersonRow key={x.id} p={x} note={x.gender === 'M' ? 'Con trai' : 'Con gái'} />)}</Sec>}
    </Side>
  );
}

const Stat = ({ label, used, cap, unit }: { label: string; used: number; cap: number; unit: string }) => (
  <div className="mb-3">
    <Row label={label}><b className={`num ${used > cap ? 'text-red' : ''}`}>{Math.round(used)}/{cap} {unit}</b></Row>
    <Bar value={used} max={cap} color={used > cap ? '#d2453c' : used > cap * 0.8 ? '#e5b742' : '#5e9a66'} label={label} />
  </div>
);
export function FacilityPanel({ id }: { id: 'gate' | 'parking' | 'trash' }) {
  const { game } = useGame();
  const s = game!;
  const b = store.b;
  const def = FACILITIES[id];
  const lv = b[id];
  const next = def.levels[lv];
  const pk = parkingStat(s, b);
  const tr = trashStat(b);
  return (
    <Side title={def.name} icon={id === 'gate' ? 'gate' : id === 'parking' ? 'bike' : 'trash'} sub="Tầng Trệt (G)" foot={next ? <Pay cost={facilityCost(s, b, id)} cash={s.cash} onClick={() => store.act(() => upgradeFacility(s, b, id))}>Nâng cấp {lv + 1}</Pay> : <b className="py-2 text-[#8a5f14]">Đã đạt cấp tối đa</b>}>
      <p className="mb-3 text-mute">{def.desc}</p>
      {id === 'parking' && <Stat label="Xe đang gửi" used={pk.used} cap={pk.cap} unit="xe" />}
      {id === 'trash' && <><Stat label="Rác đang chứa" used={tr.used} cap={tr.cap} unit="bao" /><p className="mb-3 text-[18px]">Xe rác tới 2 tuần một lần. {tr.fill > 0.8 && lv < 10 ? 'Khu rác đang bốc mùi, khách tầng thấp khó chịu nhất.' : ''}</p></>}
      {id === 'gate' && <p className="mb-3 text-[18px]">{lv >= 6 ? 'Khóa vân tay mở 24/24, khách ca đêm về lúc nào cũng được.' : 'Cổng khóa sau 23h. Khách làm ca đêm phải đứng chờ mở cổng.'}</p>}
      <Sec title={`Cấp ${lv}: ${def.levels[lv - 1][0]}`} right={<Level n={lv} />}>
        <p className="text-[18px]">{def.levels[lv - 1][1]}.</p>
      </Sec>
      <Sec title="Các cấp tiếp theo">
        {def.levels.slice(lv, lv + 4).map(([n, d], i) => <div key={n} className={`mb-1 px-2 py-1 text-[18px] ${i ? 'text-mute' : 'bg-sky2'}`}><b>Cấp {lv + 1 + i}, {n}:</b> {d}.</div>)}
        {!next && <p>Không còn gì để nâng cấp ở đây nữa.</p>}
      </Sec>
    </Side>
  );
}
export function LaundryPanel({ floor }: { floor: number }) {
  const { game } = useGame();
  const s = game!;
  const b = store.b;
  const f = b.floors[floor];
  if (!f) return null;
  const st = laundryStat(s, b, f);
  const lv = f.laundryLevel;
  const next = LAUNDRY_LEVELS[lv];
  const cur = LAUNDRY_LEVELS[lv - 1];
  return (
    <Side title="Khu Giặt Phơi Chung" icon="shirt" sub={`Tầng ${floor + 1}`} foot={next ? <Pay cost={laundryCost(s, f)} cash={s.cash} onClick={() => store.act(() => upgradeLaundry(s, b, floor))}>Nâng cấp {lv + 1}</Pay> : <b className="py-2 text-[#8a5f14]">Đã đạt cấp tối đa</b>}>
      <Stat label="Lượt giặt mỗi tuần" used={st.used} cap={st.cap} unit="lượt" />
      <p className="mb-3 text-[18px]">{st.fill > 1 ? 'Khách phải xếp hàng chờ giặt.' : 'Đủ chỗ cho khách Phòng Nhỏ và Nhỏ+ của tầng.'} {lv >= 3 ? `Máy thu ${lv >= 9 ? '70k' : '32k'} mỗi người mỗi tháng.` : 'Từ cấp 3 có máy giặt thu xu.'}</p>
      <Sec title={`Cấp ${lv}: ${cur.name}`} right={<Level n={lv} />}><p className="text-[18px]">{cur.desc}.</p></Sec>
      <Sec title="Các cấp tiếp theo">
        {LAUNDRY_LEVELS.slice(lv, lv + 4).map((l, i) => <div key={l.name} className={`mb-1 px-2 py-1 text-[18px] ${i ? 'text-mute' : 'bg-sky2'}`}><b>Cấp {lv + 1 + i}, {l.name}:</b> {l.desc}. {l.capacity} lượt/tuần.</div>)}
        {!next && <p>Khu giặt đã hoàn hảo.</p>}
      </Sec>
    </Side>
  );
}
export function LiftPanel() {
  const { game } = useGame();
  const s = game!;
  const b = store.b;
  return (
    <Side title="Thang máy" icon="lift" sub={b.elevator ? 'Đang hoạt động' : 'Chưa lắp'} foot={!b.elevator && <Pay cost={elevatorCost(s, b)} cash={s.cash} onClick={() => store.act(() => buildElevator(s, b))}>Lắp thang máy</Pay>}>
      <p className="mb-2">Khách tầng cao hài lòng hơn và chấp nhận giá thuê tốt hơn. Từ tầng 7 trở lên bắt buộc phải có.</p>
      <Row label="Bảo trì mỗi tháng"><Money v={900_000 + 180_000 * b.floors.length} /></Row>
    </Side>
  );
}
export function LotPanel({ slot }: { slot: number }) {
  const { game } = useGame();
  const s = game!;
  const b = store.b;
  const cur = b.amenities[slot];
  const [pick, setPick] = useState<AmenityId>();
  if (cur) {
    const d = AMENITIES[cur.id];
    const max = cur.level >= AMENITY_MAX_LEVEL;
    return (
      <Side title={d.name} icon="shop" sub={`Cấp ${cur.level} trên ${AMENITY_MAX_LEVEL}`} foot={max ? <b className="py-2 text-[#8a5f14]">Đã đạt cấp tối đa</b> : <Pay cost={amenityCost(cur.id, cur.level)} cash={s.cash} onClick={() => store.act(() => buildAmenity(s, b, slot, cur.id))}>Nâng cấp {cur.level + 1}</Pay>}>
        <Canvas src={amenityArt(cur.id, cur.level, false)} scale={2} className="mx-auto mb-2 block" />
        <p className="mb-2">{d.desc}</p>
        <Row label="Sức hút khách mới">+{Math.round(d.attract * (0.6 + cur.level * 0.4))}</Row>
        <Row label="Hài lòng khách thuê">+{Math.round(d.mood * (0.7 + cur.level * 0.3))}</Row>
        {d.income > 0 && <Row label="Doanh thu nền mỗi tháng"><Money v={d.income * (0.55 + cur.level * 0.45)} short /></Row>}
      </Side>
    );
  }
  const free = AMENITY_IDS.filter((a) => !b.amenities.some((x) => x?.id === a));
  const sel = pick && free.includes(pick) ? pick : undefined;
  return (
    <Side title="Ô đất trống" icon="shop" sub="Chọn một tiện ích để xây" foot={sel && <Pay cost={amenityCost(sel, 0)} cash={s.cash} onClick={() => store.act(() => buildAmenity(s, b, slot, sel))}>Xây {AMENITIES[sel].name}</Pay>}>
      {free.map((a) => {
        const d = AMENITIES[a];
        return (
          <button key={a} className={`card mb-2 flex w-[calc(100%-4px)] cursor-pointer items-center gap-2 p-2 text-left ${sel === a ? 'on' : ''}`} aria-pressed={sel === a} onClick={() => setPick(a)}>
            <Canvas src={amenityArt(a, 1, false)} scale={0.5} className="!h-[85px] !w-[80px]" />
            <span className="min-w-0 flex-1">
              <b className="block">{d.name}</b>
              <span className="block text-[17px] leading-[19px]">{d.desc}</span>
              <span className={`num text-[17px] ${s.cash < d.cost ? 'text-red' : 'text-grn'}`}>{fmtShort(amenityCost(a, 0))}{d.income ? `, thu khoảng ${fmtShort(d.income)}/tháng` : ''}</span>
            </span>
          </button>
        );
      })}
    </Side>
  );
}
