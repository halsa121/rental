import { useMemo, useState } from 'react';
import { ADS, AD } from '../data/ground';
import { ELEVATOR_REQUIRED_FROM, LAYOUT_IDS, LAYOUTS, MAX_FLOORS, ROOM_KIND_IDS, ROOM_KINDS } from '../data/floors';
import { MISSIONS, SKILLS, SKILL_MAX } from '../data/missions';
import { GROUP_NAMES } from '../data/locations';
import { JOB, TRAITS } from '../data/people';
import {
  assetValue, canAddFloor, COST, demandNow, elevatorCost, elevatorFloorCost, fairRent, fixedCosts, floorCost, fmt, fmtShort, loanLimit, loanRate, managerWage, MARKET, people, priceCheck, priceLabel, residents, roundK, usableRooms,
} from '../engine/economy';
import { borrow, buildElevator, buildFloor, claimMission, evict, expNeed, learn, repay, setRent, startAd, acceptApplicant } from '../engine/game';
import { applicantFit } from '../engine/tenants';
import { shortDate } from '../engine/time';
import type { Applicant, LayoutId, MonthReport, Person, SkillId } from '../engine/types';
import { INK, makeCanvas, Pen, R } from '../renderer/pixel';
import * as F from '../renderer/sprites/furniture';
import { store, useGame } from '../store/gameState';
import { Icon } from './icons';
import { Bar, Canvas, Face, Modal, Money, Pay, PriceInput, Row, Sec, Tabs } from './kit';
import { PersonRow } from './Panels';

const close = () => store.open({ window: undefined });

/* ───────── Xây dựng ───────── */

/** Mặt bằng thu nhỏ của 5 kiểu sàn, vẽ đúng tỉ lệ 6 ô lõi + 36 ô phòng. */
function plan(id: LayoutId) {
  const L = LAYOUTS[id];
  const [c, g] = makeCanvas(42 * 6 + 4, 52);
  const p = new Pen(g);
  p.r(0, 0, c.width, 52, INK).r(2, 2, 36, 38, '#E3D8BE').r(2, 41, c.width - 4, 9, '#C9BCA6');
  for (let i = 0; i < 7; i++) p.r(4, 5 + i * 5, 9, 4, i % 2 ? '#B7AC9C' : '#CFC4B2');
  if (L.sharedLaundry) p.g.drawImage(F.washer('top', false), 19, 10), p.r(18, 33, 17, 1, '#6B7890').r(20, 34, 4, 5, '#C9524E').r(26, 34, 4, 5, '#4C82B8');
  else p.g.drawImage(F.plant('small', 0), 17, 6), p.slab(18, 27, 16, 8, F.WOODL);
  let x = 39;
  L.rooms.forEach((k, i) => {
    const d = ROOM_KINDS[k];
    const w = d.cells * 6;
    const col = R(['#EDBE9F', '#B5D2B0', '#AECDDD', '#D2BCDB', '#E9CF86', '#E6B3B0'][(i * 2 + L.rooms.length) % 6]);
    p.r(x, 2, w - 1, 38, col[1]).r(x, 2, w - 1, 2, col[0]);
    const big = d.unit >= 2;
    const bw = big ? 22 : 14;
    p.slab(x + 3, 6, bw, 20, F.WOOD).slab(x + 4, 7, bw - 2, 6, R('#F0EADD')).slab(x + 4, 13, bw - 2, 12, R(F.ACCENTS[i % 6]));
    p.r(x + w - (big ? 24 : 14), 2, 12, 16, '#DDE8EA').r(x + w - (big ? 24 : 14), 2, 1, 16, INK).r(x + w - (big ? 24 : 14), 18, 12, 1, INK).slab(x + w - (big ? 20 : 10), 6, 6, 7, F.WHITE);
    if (d.hasPrivateLaundry) p.r(x + w - 12, 2, 11, 24, '#C6CBD0').r(x + w - 12, 2, 1, 24, INK).slab(x + w - 10, 5, 8, 9, F.WHITE).r(x + w - 8, 8, 4, 4, '#4C82B8');
    if (d.unit >= 2) p.slab(x + 30, 26, 18, 9, R(F.ACCENTS[(i + 2) % 6]));
    if (d.unit >= 3) p.slab(x + 56, 26, 14, 9, F.WOODL);
    p.r(x + w - 1, 2, 1, 38, INK).r(x + 6, 39, 8, 2, col[1]);
    x += w;
  });
  p.r(2, 40, c.width - 4, 1, INK);
  return c;
}
const plans = new Map<LayoutId, HTMLCanvasElement>();
const planOf = (id: LayoutId) => plans.get(id) ?? plans.set(id, plan(id)).get(id)!;

export function BuildWindow() {
  const { game } = useGame();
  const s = game!;
  const b = store.b;
  const [tab, setTab] = useState<'floor' | 'lift' | 'more'>('floor');
  const [sel, setSel] = useState<LayoutId>('F4');
  const why = canAddFloor(b);
  const extra = b.elevator ? elevatorFloorCost : 0;
  const cost = floorCost(s, b, sel) + extra;
  const empty = b.floors[0].rooms.find((r) => !r.built);
  return (
    <Modal title="Xây dựng" icon="build" onClose={close} wide
      foot={tab === 'floor' ? (why ? (
        <>
          <span className="flex-1 font-bold text-red">{why}</span>
          {empty && <button className="btn go" onClick={() => (close(), store.goRoom(empty.id))}>Tới ô trống {empty.code}</button>}
          {why.includes('thang máy') && <button className="btn go" onClick={() => setTab('lift')}>Xem thang máy</button>}
        </>
      ) : <Pay cost={cost} cash={s.cash} onClick={() => store.act(() => buildFloor(s, b, sel)) && (close(), store.scene?.focusLevel(b.floors.length))}>Xây Tầng {b.floors.length + 1}</Pay>) : undefined}>
      <Tabs value={tab} onChange={setTab} items={[['floor', 'Thêm tầng'], ['lift', 'Thang máy'], ['more', 'Hạng mục khác']]} />
      {tab === 'floor' && (
        <>
          <p className="mb-2">Tòa nhà có {b.floors.length} trên {MAX_FLOORS} tầng phòng. Càng ít phòng thì phòng càng rộng và giá thuê càng cao. Thi công 3 tuần.</p>
          <div className="grid gap-3 md:grid-cols-2">
            {LAYOUT_IDS.map((id) => {
              const L = LAYOUTS[id];
              const c = floorCost(s, b, id) + extra;
              const priv = L.rooms.filter((k) => ROOM_KINDS[k].hasPrivateLaundry).length;
              return (
                <button key={id} className={`card cursor-pointer p-2 text-left ${sel === id ? 'on' : ''}`} aria-pressed={sel === id} onClick={() => setSel(id)}>
                  <span className="flex items-baseline justify-between gap-2"><b className="px text-[21px] font-normal">{L.name}</b><span className="bg-navy px-2 text-[17px] text-cream">{L.factor.toFixed(L.factor % 1 && (L.factor * 10) % 1 ? 2 : 1).replace('.', ',')}x</span></span>
                  <span className="my-1 block overflow-hidden"><Canvas src={planOf(id)} scale={1} className="!h-auto !w-full max-w-[512px]" label={`Mặt bằng ${L.name}`} /></span>
                  <span className="block text-[18px] leading-[20px]">{L.desc}</span>
                  <span className="mt-1 flex flex-wrap items-center gap-x-3 text-[17px]">
                    {L.sharedLaundry && <span className="flex items-center gap-1"><Icon name="people" size={20} />Giặt chung</span>}
                    {priv > 0 && <span className="flex items-center gap-1"><Icon name="shirt" size={20} />{priv} phòng giặt riêng</span>}
                    <b className={`num ml-auto ${s.cash < c ? 'text-red' : 'text-grn'}`}>{fmtShort(c)}</b>
                  </span>
                </button>
              );
            })}
          </div>
          {extra > 0 && <p className="mt-2 text-mute">Giá đã gồm {fmtShort(extra)} nối dài thang máy.</p>}
        </>
      )}
      {tab === 'lift' && (
        <div className="max-w-[520px]">
          <p className="mb-2">{b.elevator ? 'Thang máy đang hoạt động.' : `Lắp tháp thang máy kính bên hồi trái tòa nhà. Bắt buộc trước khi xây tầng ${ELEVATOR_REQUIRED_FROM}.`}</p>
          <Row label="Hài lòng của khách">+3 tới +6</Row>
          <Row label="Bảo trì mỗi tháng"><Money v={900_000 + 180_000 * b.floors.length} /></Row>
          {!b.elevator && <div className="mt-3"><Pay cost={elevatorCost(s, b)} cash={s.cash} onClick={() => store.act(() => buildElevator(s, b)) && close()}>Lắp thang máy</Pay></div>}
        </div>
      )}
      {tab === 'more' && (
        <div className="grid gap-2 sm:grid-cols-2">
          {([['gate', 'gate', 'Cổng Trọ', b.gate], ['parking', 'bike', 'Nhà Để Xe', b.parking], ['trash', 'trash', 'Khu Tập Kết Rác', b.trash]] as const).map(([id, icon, name, lv]) => (
            <button key={id} className="btn !justify-start" onClick={() => (store.open({ window: undefined, target: { type: id } }), store.scene?.focusLevel(0))}><Icon name={icon} />{name}, cấp {lv}</button>
          ))}
          {b.floors.map((f, i) => LAYOUTS[f.layout].sharedLaundry && !f.building && <button key={i} className="btn !justify-start" onClick={() => (store.open({ window: undefined, target: { type: 'laundry', floor: i } }), store.scene?.focusLevel(i + 1))}><Icon name="shirt" />Khu giặt Tầng {i + 1}, cấp {f.laundryLevel}</button>)}
          {b.amenities.map((a, i) => <button key={'a' + i} className="btn !justify-start" onClick={() => (store.open({ window: undefined, target: { type: 'lot', slot: i } }), store.scene?.focusLot(i))}><Icon name="shop" />{a ? `Tiện ích ô ${i + 1}, cấp ${a.level}` : `Ô đất trống ${i + 1}`}</button>)}
        </div>
      )}
    </Modal>
  );
}

/* ───────── Khách thuê ───────── */

const groupLine = (a: Applicant) => {
  const kids = a.people.filter((p) => p.age < 18).length;
  const ad = a.people.length - kids;
  return `${GROUP_NAMES[a.group]}, ${ad > 1 ? `${ad} người lớn` : 'ở một mình'}${kids ? `, ${kids} bé` : ''}`;
};
export function TenantsWindow() {
  const { game } = useGame();
  const s = game!;
  const b = store.b;
  const [tab, setTab] = useState<'apply' | 'ads' | 'live'>(b.applicants.length ? 'apply' : 'ads');
  const rs = usableRooms(b);
  const vacant = rs.filter((r) => !r.room.tenants.length);
  const live = residents(s, b);
  return (
    <Modal title="Khách thuê" icon="people" onClose={close} wide>
      <Tabs value={tab} onChange={setTab} items={[['apply', `Hỏi thuê (${b.applicants.length})`], ['ads', 'Đăng tin tìm khách'], ['live', `Đang ở (${live.length})`]]} />
      {tab === 'apply' && (
        <>
          <p className="mb-2">{vacant.length ? `Còn ${vacant.length} phòng trống: ${vacant.map((v) => v.room.code).join(', ')}.` : 'Hiện không còn phòng trống.'}</p>
          {!b.applicants.length && <div className="card p-4 text-center"><p className="mb-2">Chưa có ai hỏi thuê. Đăng tin để khách biết tới khu trọ.</p><button className="btn go" onClick={() => setTab('ads')}><Icon name="horn" size={24} />Đăng tin</button></div>}
          <div className="grid gap-3 md:grid-cols-2">
            {b.applicants.map((a) => {
              const fits = vacant.filter((r) => applicantFit(s, b, r.fi, r.room, a).ok);
              return (
                <article key={a.id} className="card flex flex-col p-2">
                  <div className="flex gap-2">
                    <div className="flex h-[84px] min-w-[92px] shrink-0 items-start justify-center overflow-hidden bg-sky2">{a.people.slice(0, 3).map((p) => <Face key={p.id} p={p} scale={2} h={42} className={a.people.length > 1 ? '!-mx-[16px]' : ''} />)}</div>
                    <div className="min-w-0 flex-1">
                      <b className="block truncate text-[20px]">{a.people[0].name}</b>
                      <span className="block text-[17px] leading-[19px] text-mute">{a.people[0].gender === 'F' ? 'Nữ' : 'Nam'}, {a.people[0].age} tuổi, {JOB[a.people[0].job].name.toLowerCase()}. {groupLine(a)}. Thu nhập {fmtShort(a.people.reduce((n, p) => n + p.income, 0))}/tháng</span>
                      <span className="mt-1 flex flex-wrap gap-1">{a.people[0].traits.map((t) => <span key={t} className="bg-sand px-[6px] text-[16px]" title={TRAITS[t].hint}>{TRAITS[t].name}</span>)}</span>
                    </div>
                  </div>
                  <p className="my-1 text-[18px]">“{a.note}”</p>
                  <div className="mt-auto flex items-end justify-between gap-2">
                    <span className="text-[17px] leading-[19px]">Chi tối đa <b className="num">{fmtShort(a.budget)}</b>/tháng<br />Muốn ở {a.months} tháng, chờ {Math.max(1, a.expires - s.week)} tuần</span>
                    <button className={`btn sm ${fits.length ? 'go' : ''}`} disabled={!vacant.length} onClick={() => store.open({ contract: { applicant: a, roomId: (fits[0] ?? vacant[0])?.room.id } })}>{fits.length ? 'Lập hợp đồng' : 'Xem điều kiện'}</button>
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}
      {tab === 'ads' && (
        <>
          {b.ad && <p className="card mb-3 !bg-[#dcebd2] p-2"><b>{AD[b.ad.id].name}</b> đang chạy, còn {b.ad.weeks} tuần.</p>}
          <Row label="Nhu cầu thuê trong vùng lúc này"><b className="num">{Math.round(demandNow(s, b))}</b></Row>
          <div className="mt-2 grid gap-3 sm:grid-cols-2">
            {ADS.map((a) => (
              <div key={a.id} className="card flex flex-col p-2">
                <b className="text-[20px]">{a.name}</b>
                <span className="text-[18px]">{a.desc} Kéo dài {a.weeks} tuần.</span>
                <span className="my-1 flex items-center gap-2 text-[17px]">Sức hút <span className="w-[110px]"><Bar value={a.power} max={4.4} color="#2f78b7" label="Sức hút" /></span></span>
                <div className="mt-auto">{a.cost ? <Pay cost={a.cost} cash={s.cash} cls="go sm" disabled={!!b.ad} onClick={() => store.act(() => startAd(s, b, a.id))}>Đăng tin</Pay> : <button className="btn go sm" disabled={!!b.ad} onClick={() => store.act(() => startAd(s, b, a.id))}>Dán miễn phí</button>}</div>
              </div>
            ))}
          </div>
          {!vacant.length && <p className="mt-3 text-mute">Phòng đã kín, khách mới sẽ không tới cho tới khi có phòng trống.</p>}
        </>
      )}
      {tab === 'live' && (
        <>
          {!live.length && <p>Chưa có ai ở trọ. Ký hợp đồng đầu tiên trong mục Hỏi thuê.</p>}
          {rs.filter((r) => r.room.tenants.length).map((r) => (
            <div key={r.room.id} className="mb-3">
              <div className="flex items-center justify-between"><h3 className="px text-[20px] text-navy">{r.room.code} <span className="text-mute">{ROOM_KINDS[r.room.kind].name}</span></h3>{r.room.contract && <span className="text-[17px] text-mute">Hết hạn {shortDate(r.room.contract.end)}</span>}</div>
              <div className="grid gap-1 md:grid-cols-2">{people(s, r.room.tenants).map((p) => <PersonRow key={p.id} p={p} />)}</div>
            </div>
          ))}
        </>
      )}
    </Modal>
  );
}

/* ───────── Hợp đồng ───────── */

export function ContractModal() {
  const { game, ui } = useGame();
  const s = game!;
  const b = store.b;
  const a = ui.contract!.applicant;
  const vacant = usableRooms(b).filter((r) => !r.room.tenants.length);
  const [rid, setRid] = useState(ui.contract!.roomId ?? vacant[0]?.room.id);
  const r = vacant.find((x) => x.room.id === rid) ?? vacant[0];
  const terms = [3, 6, 12, 24].filter((m) => m <= a.months);
  const [months, setMonths] = useState(a.months);
  const done = () => store.open({ contract: undefined });
  if (!r) return <Modal title="Hợp đồng thuê trọ" icon="hand" onClose={done}><p>Không còn phòng trống để ký.</p></Modal>;
  const fit = applicantFit(s, b, r.fi, r.room, a);
  const ck = priceCheck(s, b, r.fi, r.room, a.people);
  const pr = b.prices;
  return (
    <Modal title="Hợp đồng thuê trọ" icon="hand" onClose={done} z={45}
      foot={<><button className="btn" onClick={done}>Để sau</button><button className="btn go" disabled={!fit.ok} onClick={() => {
        if (store.act(() => acceptApplicant(s, b, r.fi, r.room, a, months))) {
          store.open({ contract: undefined, window: undefined, target: { type: 'room', id: r.room.id } });
          store.scene?.focusLevel(0);
        }
      }}>Ký hợp đồng</button></>}>
      <div className="mb-3 flex gap-3">
        <div className="flex h-[92px] min-w-[96px] items-start justify-center overflow-hidden bg-sky2">{a.people.slice(0, 4).map((p) => <Face key={p.id} p={p} scale={2} h={46} className={a.people.length > 1 ? '!-mx-[16px]' : ''} />)}</div>
        <div className="min-w-0">
          <b className="block text-[21px]">{a.people[0].name}</b>
          <span className="block">{groupLine(a)}</span>
          <span className="block text-mute">Thu nhập {fmtShort(a.people.reduce((n, p) => n + p.income, 0))}/tháng, chi cho phòng tối đa {fmtShort(a.budget)}</span>
        </div>
      </div>
      <div className="mb-3 flex flex-wrap gap-1" role="group" aria-label="Chọn phòng">
        {vacant.map((v) => <button key={v.room.id} className={`btn sm ${v.room.id === r.room.id ? 'blu on' : ''}`} onClick={() => setRid(v.room.id)}>{v.room.code} {ROOM_KINDS[v.room.kind].short} c{v.room.level}</button>)}
      </div>
      <div className="card p-3">
        <PriceInput label="Tiền phòng mỗi tháng" value={r.room.rent} min={roundK(ck.fairRent * 0.6, 50_000)} max={roundK(ck.fairRent * 1.6, 50_000)} step={50_000} onChange={(v) => store.act(() => setRent(s, b, r.fi, r.room, v), true)} />
        <Row label="Giá điện"><span className="num">{fmt(pr.electric)}/kWh</span></Row>
        <Row label="Giá nước"><span className="num">{pr.waterMode === 'm3' ? `${fmt(pr.water)}/m³` : `${fmt(pr.waterPerson)}/người`}</span></Row>
        <Row label="Phí dịch vụ"><span className="num">{fmt(pr.service)}/người</span></Row>
        <Row label="Tiền cọc (1 tháng)"><span className="num">{fmt(r.room.rent)}</span></Row>
        <div className="flex flex-wrap items-center justify-between gap-2 py-1"><span className="text-mute">Thời hạn</span><span className="flex gap-1">{terms.map((m) => <button key={m} className={`btn sm ${months === m ? 'blu on' : ''}`} aria-pressed={months === m} onClick={() => setMonths(m)}>{m} tháng</button>)}</span></div>
      </div>
      <div className={`mt-3 px-3 py-2 ${fit.ok ? 'bg-[#dcebd2]' : 'bg-[#f6d3c6]'}`}>
        <Row label="Khách ước tính phải trả mỗi tháng" strong><span className="num">{fmt(Math.round(ck.asked / 1000) * 1000)}</span></Row>
        <p className="text-[18px]">{fit.ok ? `Khách đồng ý, còn dư ${fmtShort(a.budget - fit.total)} so với ngân sách.` : fit.reasons.join('. ') + '.'}</p>
      </div>
    </Modal>
  );
}
export function ViewContract() {
  const { game, ui } = useGame();
  const s = game!;
  const b = store.b;
  const r = usableRooms(b).find((x) => x.room.id === ui.viewContract);
  const [ask, setAsk] = useState(false);
  const done = () => store.open({ viewContract: undefined });
  const c = r?.room.contract;
  if (!r || !c) return null;
  const holder = s.people[c.holderId];
  const early = s.week < c.end && !c.owedMonths && !c.owed;
  const stop = () => {
    store.act(() => evict(s, b, r.room));
    done();
  };
  return (
    <Modal title={`Hợp đồng ${r.room.code}`} icon="hand" onClose={done}
      foot={ask ? <><button className="btn" onClick={() => setAsk(false)}>Giữ khách ở lại</button><button className="btn red" onClick={stop}>Chấm dứt hợp đồng {r.room.code}</button></> : <><button className="btn" onClick={() => setAsk(true)}>Chấm dứt hợp đồng</button><button className="btn go" onClick={done}>Đóng lại</button></>}>
      <div className="card p-3">
        <p className="px mb-2 text-center text-[21px]">Hợp đồng thuê phòng trọ</p>
        <Row label="Bên cho thuê">{s.landlord.name}</Row>
        <Row label="Bên thuê">{holder?.name ?? 'Không rõ'}</Row>
        <Row label="Phòng">{r.room.code}, {ROOM_KINDS[r.room.kind].name}, cấp {r.room.level}</Row>
        <Row label="Thời hạn">{shortDate(c.start)} đến {shortDate(c.end)}</Row>
        <Row label="Tiền phòng hiện tại"><span className="num">{fmt(r.room.rent)}</span></Row>
        <Row label="Tiền phòng lúc ký"><span className="num">{fmt(c.rentAtSign)}</span></Row>
        <Row label="Giá điện"><span className="num">{fmt(b.prices.electric)}/kWh</span></Row>
        <Row label="Giá nước"><span className="num">{b.prices.waterMode === 'm3' ? `${fmt(b.prices.water)}/m³` : `${fmt(b.prices.waterPerson)}/người`}</span></Row>
        <Row label="Phí dịch vụ"><span className="num">{fmt(b.prices.service)}/người</span></Row>
        <Row label="Tiền cọc đang giữ"><span className="num">{fmt(c.deposit)}</span></Row>
        {c.owed > 0 && <Row label="Đang nợ" strong><Money v={-c.owed} /></Row>}
      </div>
      {ask && <p className="mt-3 bg-[#f6d3c6] px-3 py-2 font-bold">Cả phòng sẽ dọn đi và bạn hoàn {fmtShort(Math.max(0, c.deposit - c.owed))} tiền cọc.{early && ` Vì chưa hết hạn, bạn đền thêm ${fmtShort(r.room.rent / 2)} và mất 4 uy tín.`}</p>}
    </Modal>
  );
}

/* ───────── Bảng giá ───────── */

export function PricesWindow() {
  const { game } = useGame();
  const s = game!;
  const b = store.b;
  const rs = usableRooms(b);
  const kinds = ROOM_KIND_IDS.filter((k) => rs.some((r) => r.room.kind === k));
  const pr = b.prices;
  const set = (f: () => void) => store.act(() => void f(), true);
  const avg = rs.reduce((n, r) => n + priceCheck(s, b, r.fi, r.room, people(s, r.room.tenants)).ratio, 0) / Math.max(1, rs.length);
  return (
    <Modal title="Bảng giá" icon="price" onClose={close} wide>
      <div className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-1 bg-sky2 px-3 py-2">
        <span>Đánh giá của thị trường: <b className={avg <= 1.05 ? 'text-grn' : avg <= 1.15 ? 'text-org' : 'text-red'}>{priceLabel(avg).toLowerCase()}</b></span>
        <span className="text-mute">{avg > 1.15 ? 'Khách mới sẽ thưa dần, khách cũ dễ bỏ đi.' : avg < 0.92 ? 'Khách rất thích, nhưng bạn đang bỏ lỡ doanh thu.' : 'Khách thấy xứng đáng với giá trị phòng.'}</span>
      </div>
      <div className="grid gap-x-8 md:grid-cols-2">
        <Sec title="Tiền phòng theo hạng">
          {kinds.map((k) => {
            const list = rs.filter((r) => r.room.kind === k);
            const pct = Math.round((list.reduce((n, r) => n + r.room.rent / fairRent(s, b, r.fi, r.room), 0) / list.length) * 100);
            const lo = Math.min(...list.map((r) => r.room.rent));
            const hi = Math.max(...list.map((r) => r.room.rent));
            const apply = (v: number) => set(() => list.forEach((r) => setRent(s, b, r.fi, r.room, fairRent(s, b, r.fi, r.room) * (v / 100))));
            return (
              <div key={k} className="card mb-2 p-2">
                <div className="flex justify-between"><b>{ROOM_KINDS[k].name}, {list.length} phòng</b><span className="num">{lo === hi ? fmtShort(lo) : `${fmtShort(lo)} đến ${fmtShort(hi)}`}</span></div>
                <div className="flex items-center gap-2"><input type="range" min={70} max={140} step={1} value={pct} aria-label={`Mức giá ${ROOM_KINDS[k].name} so với giá hợp lý`} onChange={(e) => apply(Number(e.target.value))} /><b className={`num w-[52px] text-right ${pct > 115 ? 'text-red' : pct > 105 ? 'text-org' : 'text-grn'}`}>{pct}%</b></div>
              </div>
            );
          })}
          <p className="text-[17px] text-mute">100% là giá hợp lý theo khu vực, diện tích, cấp phòng và tiện ích. Chỉnh riêng từng phòng bằng cách bấm vào phòng.</p>
        </Sec>
        <Sec title="Điện, nước, dịch vụ">
          <PriceInput label="Giá điện mỗi kWh" value={pr.electric} min={2500} max={6000} step={100} onChange={(v) => set(() => (pr.electric = v))} hint={`Mặt bằng chung ${fmt(MARKET.electric)}, giá vốn ${fmt(COST.electric)}`} />
          <div className="my-1 flex gap-1" role="group" aria-label="Cách tính tiền nước">
            <button className={`btn sm ${pr.waterMode === 'm3' ? 'blu on' : ''}`} aria-pressed={pr.waterMode === 'm3'} onClick={() => set(() => (pr.waterMode = 'm3'))}>Nước theo m³</button>
            <button className={`btn sm ${pr.waterMode === 'person' ? 'blu on' : ''}`} aria-pressed={pr.waterMode === 'person'} onClick={() => set(() => (pr.waterMode = 'person'))}>Nước theo đầu người</button>
          </div>
          {pr.waterMode === 'm3'
            ? <PriceInput label="Giá nước mỗi m³" value={pr.water} min={8000} max={50_000} step={1000} onChange={(v) => set(() => (pr.water = v))} hint={`Mặt bằng chung ${fmt(MARKET.water)}, giá vốn ${fmt(COST.water)}`} />
            : <PriceInput label="Giá nước mỗi người" value={pr.waterPerson} min={40_000} max={200_000} step={5000} onChange={(v) => set(() => (pr.waterPerson = v))} hint={`Mặt bằng chung ${fmt(MARKET.waterPerson)}`} />}
          <PriceInput label="Phí dịch vụ mỗi người" value={pr.service} min={0} max={300_000} step={10_000} onChange={(v) => set(() => (pr.service = v))} hint={`Rác, wifi, vệ sinh chung. Mặt bằng chung ${fmt(MARKET.service)}`} />
        </Sec>
      </div>
    </Modal>
  );
}

/* ───────── Tài chính ───────── */

function Chart({ list }: { list: MonthReport[] }) {
  const max = Math.max(1, ...list.map((r) => Math.abs(r.net)));
  const [on, setOn] = useState<number>();
  const cur = on !== undefined ? list[on] : list.at(-1);
  return (
    <div className="card p-2">
      <div className="mb-1 flex justify-between"><span>{cur ? `Tháng ${cur.month}, năm ${cur.year}` : ''}</span>{cur && <b><Money v={cur.net} short sign /></b>}</div>
      <div className="flex h-[120px] items-stretch gap-[3px]" onPointerLeave={() => setOn(undefined)}>
        {list.map((r, i) => (
          <button key={i} className="flex min-w-0 flex-1 cursor-pointer flex-col justify-end border-0 bg-transparent p-0" aria-label={`Tháng ${r.month} năm ${r.year}: ${fmtShort(r.net)}`} onPointerEnter={() => setOn(i)} onFocus={() => setOn(i)}>
            <i className="block" style={{ height: `${Math.max(3, (Math.abs(r.net) / max) * 100)}%`, background: r.net < 0 ? '#b8332c' : '#3f7f4b', opacity: on === undefined || on === i ? 1 : 0.55 }} />
          </button>
        ))}
      </div>
      <div className="mt-1 h-[2px] bg-navy" />
      <p className="mt-1 text-[17px] text-mute">Lợi nhuận từng tháng. Cột đỏ là tháng lỗ.</p>
    </div>
  );
}
export const ReportLines = ({ r }: { r: MonthReport }) => (
  <div>
    <Row label="Tiền phòng"><Money v={r.rent} sign /></Row>
    <Row label="Điện và nước"><Money v={r.utilities} sign /></Row>
    <Row label="Phí dịch vụ"><Money v={r.service} sign /></Row>
    {r.lines.map((l, i) => <Row key={i} label={l.label}><Money v={l.value} sign /></Row>)}
    <div className="mt-1 bg-sand px-2"><Row label="Lợi nhuận" strong><Money v={r.net} sign /></Row></div>
  </div>
);
export function FinanceWindow() {
  const { game } = useGame();
  const s = game!;
  const b = store.b;
  const last = b.reports.at(-1);
  const limit = loanLimit(s);
  const room = Math.max(0, limit - s.loan);
  const [amt, setAmt] = useState(20e6);
  const cap = Math.max(5e6, Math.floor(Math.max(room, s.loan) / 5e6) * 5e6);
  const v = Math.min(amt, cap);
  return (
    <Modal title="Tài chính" icon="chart" onClose={close} wide>
      <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-4">
        {([['Tiền mặt', s.cash], ['Đang vay', -s.loan], ['Tài sản', assetValue(s)], ['Giá trị ròng', s.cash - s.loan + assetValue(s)]] as const).map(([l, n]) => <div key={l} className="card px-2 py-1"><span className="text-mute">{l}</span><b className="px block text-[24px] font-normal"><Money v={n || 0} short /></b></div>)}
      </div>
      <div className="grid gap-x-8 md:grid-cols-2">
        <div>
          <Sec title={`Lợi nhuận ${b.name}`}>{b.reports.length ? <Chart list={b.reports} /> : <p>Chưa chốt sổ tháng nào. Cuối tuần 4 mỗi tháng, tiền trọ sẽ tự động về.</p>}</Sec>
          {last && <Sec title={`Chi tiết tháng ${last.month}, năm ${last.year}`}><ReportLines r={last} /></Sec>}
        </div>
        <div>
          <Sec title="Vay ngân hàng">
            <Row label="Hạn mức còn lại"><Money v={room} short /></Row>
            <Row label="Lãi suất mỗi tháng">{(loanRate(s) * 100).toFixed(2).replace('.', ',')}%</Row>
            {s.loan > 0 && <Row label="Lãi phải trả tháng này"><Money v={-s.loan * loanRate(s)} /></Row>}
            <PriceInput label="Số tiền" value={v} min={5e6} max={cap} step={5e6} onChange={setAmt} />
            <div className="flex gap-1"><button className="btn blu" disabled={room < v} onClick={() => store.act(() => borrow(s, v))}>Vay {fmtShort(v)}</button><button className="btn" disabled={!s.loan || s.cash < Math.min(v, s.loan)} onClick={() => store.act(() => repay(s, v))}>Trả {fmtShort(Math.min(v, s.loan || v))}</button></div>
          </Sec>
          <Sec title="Quản gia">
            <label className="card flex cursor-pointer items-start gap-3 p-2">
              <input type="checkbox" checked={b.manager} onChange={(e) => store.act(() => void (b.manager = e.target.checked), true)} />
              <span><b>Thuê quản gia cho {b.name}</b><span className="block text-[18px]">Tự tìm khách, ký hợp đồng, sửa phòng và xử lý sự cố thay bạn. Lương {fmtShort(managerWage(b))}/tháng.</span></span>
            </label>
          </Sec>
          <Sec title="Chi phí cố định mỗi tháng">{fixedCosts(s, b).map((c) => <Row key={c.label} label={c.label}><Money v={-c.value} /></Row>)}</Sec>
        </div>
      </div>
    </Modal>
  );
}

/* ───────── Chủ trọ, nhật ký ───────── */

export function OwnerWindow() {
  const { game } = useGame();
  const s = game!;
  const l = s.landlord;
  const me = useMemo(() => ({ look: l.look, gender: l.gender, age: 25, job: 'owner', mood: 80 }) as Person, [l.look, l.gender]);
  const cur = MISSIONS[s.mission];
  const [a, n] = cur?.progress(s) ?? [0, 1];
  const all = s.buildings.reduce((x, b) => x + residents(s, b).length, 0);
  return (
    <Modal title="Chủ trọ" icon="owner" onClose={close} wide>
      <div className="grid gap-x-8 md:grid-cols-2">
        <div>
          <div className="mb-4 flex gap-3">
            <div className="card grid h-[196px] w-[132px] shrink-0 place-items-end justify-center overflow-hidden !bg-sky2"><Face p={me} scale={3} h={62} className="!-mx-[8px]" /></div>
            <div className="min-w-0 flex-1">
              <b className="px block text-[24px] font-normal">{l.name}</b>
              <Row label="Cấp chủ trọ">{l.level}</Row>
              <Bar value={l.exp} max={expNeed(l.level)} color="#2f78b7" label="Kinh nghiệm" />
              <Row label="Khu trọ">{s.buildings.length}</Row>
              <Row label="Cư dân">{all}</Row>
              <Row label="Hợp đồng đã ký">{s.stats.signed}</Row>
              <Row label="Em bé chào đời">{s.stats.births}</Row>
              <Row label="Đám cưới">{s.stats.weddings}</Row>
            </div>
          </div>
          <Sec title="Kỹ năng" right={<b className={l.points ? 'text-org' : 'text-mute'}>{l.points} điểm</b>}>
            {(Object.keys(SKILLS) as SkillId[]).map((k) => (
              <div key={k} className="card mb-2 flex items-center gap-2 p-2">
                <div className="min-w-0 flex-1"><b>{SKILLS[k].name} <span className="num text-mute">{l.skills[k]}/{SKILL_MAX}</span></b><span className="block text-[17px] leading-[19px]">{SKILLS[k].desc}</span></div>
                <button className="btn sm grn" disabled={!l.points || l.skills[k] >= SKILL_MAX} onClick={() => store.act(() => learn(s, k))}>Học</button>
              </div>
            ))}
          </Sec>
        </div>
        <Sec title="Mục tiêu">
          {cur ? (
            <div className="card on mb-3 p-3">
              <b className="px block text-[21px] font-normal">{cur.title}</b>
              <p>{cur.desc}</p>
              <div className="my-1 flex items-center gap-2"><span className="flex-1"><Bar value={a} max={n} color="#d9691d" label="Tiến độ" /></span><b className="num">{Math.min(a, n)}/{n}</b></div>
              <div className="flex items-center justify-between"><span className="text-mute">Thưởng {fmtShort(cur.reward)}</span><button className="btn go sm" disabled={!s.missionReady} onClick={() => store.act((g) => claimMission(g))}>Nhận thưởng</button></div>
            </div>
          ) : <p className="card mb-3 p-3">Bạn đã hoàn thành mọi mục tiêu. Khu trọ giờ là của các thế hệ tiếp theo!</p>}
          {MISSIONS.map((m, i) => i !== s.mission && (
            <div key={m.title} className="flex items-center gap-2 py-1 text-[18px]">
              {i < s.mission ? <Icon name="check" size={24} /> : <Icon name="lock" size={24} />}
              <span className={`flex-1 ${i < s.mission ? 'text-mute' : ''}`}>{m.title}</span><span className="num text-mute">{fmtShort(m.reward)}</span>
            </div>
          ))}
        </Sec>
      </div>
    </Modal>
  );
}
const KINDS = { money: ['coin', 'Tiền'], people: ['people', 'Cư dân'], event: ['warn', 'Sự kiện'], build: ['build', 'Xây dựng'], info: ['log', 'Khác'] } as const;
export function LogWindow() {
  const { game } = useGame();
  const s = game!;
  const [k, setK] = useState<'all' | keyof typeof KINDS>('all');
  const list = s.log.filter((l) => k === 'all' || l.kind === k).slice(-90).reverse();
  return (
    <Modal title="Nhật ký" icon="log" onClose={close}>
      <Tabs value={k} onChange={setK} items={[['all', 'Tất cả'], ...(Object.keys(KINDS) as (keyof typeof KINDS)[]).map((x) => [x, KINDS[x][1]] as [typeof x, string])]} />
      {!list.length && <p>Chưa có ghi chép nào.</p>}
      {list.map((l, i) => <div key={i} className="flex gap-2 border-b-2 border-sand py-1"><Icon name={KINDS[l.kind][0]} size={24} /><span className="min-w-0 flex-1">{l.text}</span><span className="num whitespace-nowrap text-[17px] text-mute">{shortDate(l.week)}</span></div>)}
    </Modal>
  );
}
