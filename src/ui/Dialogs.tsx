import { useState } from 'react';
import { FACILITIES, FACILITY_IDS } from '../data/ground';
import { LAYOUTS, ROOM_KIND_IDS, ROOM_KINDS } from '../data/floors';
import { JOB } from '../data/people';
import { fairRent, fmtShort, residents, allRooms } from '../engine/economy';
import { fillRooms, quickTower, triggerEvent } from '../engine/debug';
import { EVENT, eventCtx, EVENTS } from '../engine/events';
import type { Person, Weather } from '../engine/types';
import { store, useGame } from '../store/gameState';
import { Icon } from './icons';
import { Face, Modal, Money, Sec } from './kit';
import { Side } from './Panels';
import { ReportLines } from './Windows';

export function EventModal() {
  const { game, ui } = useGame();
  const e = ui.event!;
  const c = eventCtx(game!, e);
  const def = EVENT[e.defId];
  if (!c || !def) return null;
  const who = [c.p, c.o].filter((x): x is Person => !!x);
  if (!who.length && c.room) who.push(...c.room.tenants.slice(0, 2).map((id) => game!.people[id]).filter(Boolean));
  const other = game!.buildings.length > 1;
  return (
    <Modal title={def.title} icon={def.icon} z={48} onClose={() => store.open({ event: undefined })}>
      <p className="mb-2 text-mute">{def.category}{c.room ? `, phòng ${c.room.code}` : ''}{other ? `, ${c.b.name}` : ''}</p>
      <div className="mb-4 flex gap-3">
        {who.length > 0 && <div className="flex h-[132px] min-w-[112px] shrink-0 items-start justify-center self-start overflow-hidden bg-sky2">{who.slice(0, 2).map((p) => <Face key={p.id} p={p} scale={3} h={44} className="!-mx-[24px]" />)}</div>}
        <p className="text-[21px] leading-[25px]">{def.text(c)}</p>
      </div>
      <div className="flex flex-col gap-2">
        {def.choices.map((ch, i) => (
          <button key={i} className={`btn !block w-[calc(100%-4px)] !py-2 !text-left ${i ? '' : 'go'}`} onClick={() => store.resolve(i)}>
            {ch.label}<span className="block text-[17px] font-medium leading-[20px]">{ch.hint(c)}</span>
          </button>
        ))}
      </div>
    </Modal>
  );
}
export function Outcome() {
  const { ui } = useGame();
  const o = ui.outcome!;
  const go = () => {
    store.open({ outcome: undefined });
    store.nextEvent();
  };
  return <Modal title={o.title} icon={o.icon} z={48} onClose={go} foot={<button className="btn go" onClick={go}>Tiếp tục quản lý</button>}><p className="text-[21px] leading-[25px]">{o.text}</p></Modal>;
}
export function ReportModal() {
  const { game } = useGame();
  const s = game!;
  const [mute, setMute] = useState(false);
  const last = store.b.reports.at(-1);
  const go = () => {
    if (mute) store.setSettings({ report: false });
    store.open({ report: undefined });
    store.nextEvent();
  };
  if (!last) return null;
  const others = s.buildings.filter((b) => b.id !== store.b.id && b.reports.length);
  return (
    <Modal title={`Chốt sổ tháng ${last.month}`} icon="coin" z={46} onClose={go} foot={<><label className="mr-auto flex cursor-pointer items-center gap-2"><input type="checkbox" checked={mute} onChange={(e) => setMute(e.target.checked)} />Lần sau không hiện</label><button className="btn go" onClick={go}>Nhận tiền</button></>}>
      <Sec title={store.b.name}><ReportLines r={last} /></Sec>
      {others.length > 0 && <Sec title="Chi nhánh khác">{others.map((b) => <div key={b.id} className="flex justify-between"><span>{b.name}</span><Money v={b.reports.at(-1)!.net} sign /></div>)}</Sec>}
      <p className="text-mute">Tiền mặt hiện có <b className="text-ink"><Money v={s.cash} /></b></p>
    </Modal>
  );
}

/* ───────── Cây gia đình ───────── */

const Node = ({ p, on, note, go }: { p?: Person; on?: boolean; note: string; go: (id: string) => void }) => {
  if (!p) return null;
  return (
    <button className={`card flex w-[116px] shrink-0 cursor-pointer flex-col items-center p-1 text-center ${on ? 'on' : ''}`} onClick={() => go(p.id)}>
      <span className={`h-[72px] overflow-hidden ${p.alive ? '' : 'opacity-60 grayscale'}`}><Face p={p} scale={2} h={38} /></span>
      <b className="w-full truncate text-[17px]">{p.name}</b>
      <span className="text-[16px] leading-[17px] text-mute">{note}, {p.alive ? `${p.age} tuổi` : `mất năm ${p.deathYear}`}</span>
    </button>
  );
};
export function FamilyModal() {
  const { game, ui } = useGame();
  const s = game!;
  const [id, setId] = useState(ui.family!);
  const p = s.people[id];
  const get = (x?: string) => (x ? s.people[x] : undefined);
  if (!p) return null;
  const parents = p.parents.map(get).filter(Boolean) as Person[];
  const grand = parents.flatMap((x) => x.parents.map(get)).filter(Boolean) as Person[];
  const sib = [...new Set(parents.flatMap((x) => x.children))].filter((x) => x !== id).map(get).filter(Boolean) as Person[];
  const kids = p.children.map(get).filter(Boolean) as Person[];
  const gk = kids.flatMap((k) => k.children.map(get)).filter(Boolean) as Person[];
  const Line = ({ title, children, show }: { title: string; children: React.ReactNode; show: boolean }) => (show ? (
    <div className="border-l-4 border-sand2 pb-3 pl-3"><p className="mb-1 text-mute">{title}</p><div className="flex flex-wrap gap-2">{children}</div></div>
  ) : null);
  const sex = (x: Person, m: string, f: string) => (x.gender === 'M' ? m : f);
  const close = () => store.open({ family: undefined });
  return (
    <Modal title="Cây gia đình" icon="tree" z={45} wide onClose={close} foot={<button className="btn go" onClick={() => store.goPerson(id)}>Mở hồ sơ {p.name}</button>}>
      <Line title="Ông bà" show={!!grand.length}>{grand.map((x) => <Node key={x.id} p={x} note={sex(x, 'Ông', 'Bà')} go={setId} />)}</Line>
      <Line title="Cha mẹ" show={!!parents.length}>{parents.map((x) => <Node key={x.id} p={x} note={sex(x, 'Bố', 'Mẹ')} go={setId} />)}</Line>
      <Line title="Thế hệ này" show><Node p={p} on note={JOB[p.job].name} go={setId} /><Node p={get(p.partnerId)} note={p.relation === 'dating' ? 'Người yêu' : 'Bạn đời'} go={setId} />{sib.map((x) => <Node key={x.id} p={x} note="Anh chị em" go={setId} />)}</Line>
      <Line title="Con" show={!!kids.length}>{kids.map((x) => <Node key={x.id} p={x} note={sex(x, 'Con trai', 'Con gái')} go={setId} />)}</Line>
      <Line title="Cháu" show={!!gk.length}>{gk.map((x) => <Node key={x.id} p={x} note="Cháu" go={setId} />)}</Line>
      {!parents.length && !kids.length && !p.partnerId && <p className="text-mute">Chưa có ai trong gia đình ở khu trọ. Hãy cho {p.name.split(' ').pop()} thêm thời gian!</p>}
    </Modal>
  );
}

/* ───────── Cài đặt & Debug ───────── */

export function SettingsWindow() {
  const { settings } = useGame();
  const Opt = ({ k, title, desc }: { k: 'sound' | 'popups' | 'report'; title: string; desc: string }) => (
    <label className="card mb-2 flex cursor-pointer items-start gap-3 p-2"><input type="checkbox" checked={settings[k]} onChange={(e) => store.setSettings({ [k]: e.target.checked })} /><span><b>{title}</b><span className="block text-[18px]">{desc}</span></span></label>
  );
  return (
    <Modal title="Cài đặt" icon="gear" onClose={() => store.open({ window: undefined })}>
      <Opt k="sound" title="Âm thanh" desc="Tiếng 8-bit khi thao tác, thu tiền và có sự kiện." />
      <Opt k="popups" title="Tự mở sự kiện" desc="Tắt đi thì sự kiện chờ ở nút đỏ bên trái, thời gian không dừng." />
      <Opt k="report" title="Báo cáo cuối tháng" desc="Hiện bảng thu chi khi chốt sổ ở tốc độ x1 tới x4." />
      <Sec title="Điều khiển">
        <p className="text-[18px]">Kéo để di chuyển, lăn chuột để lên xuống tầng, Ctrl + lăn hoặc chụm hai ngón để phóng to. Phím cách để tạm dừng, phím 1 tới 5 để chỉnh tốc độ.</p>
      </Sec>
      <div className="flex flex-wrap gap-1">
        <button className="btn" onClick={() => (store.save(), store.toast(store.saveFailed ? 'Trình duyệt chặn bộ nhớ, chưa lưu được.' : 'Đã lưu tiến trình.', store.saveFailed))}>Lưu ngay</button>
        <button className="btn" onClick={() => store.open({ window: 'debug', target: undefined })}><Icon name="bug" size={24} />Menu Debug</button>
        <button className="btn" onClick={() => store.quit()}>Về màn hình chính</button>
      </div>
      <p className="mt-3 text-[17px] text-mute">Game tự lưu vào trình duyệt này sau mỗi tuần.</p>
    </Modal>
  );
}
const Slide = ({ label, value, min = 1, max = 10, onChange, show }: { label: string; value: number; min?: number; max?: number; onChange: (v: number) => void; show?: string }) => (
  <label className="grid grid-cols-[128px_1fr_46px] items-center gap-2"><span className="truncate">{label}</span><input type="range" min={min} max={max} value={value} onChange={(e) => onChange(Number(e.target.value))} /><b className="num text-right">{show ?? value}</b></label>
);
export function DebugPanel() {
  const { game } = useGame();
  const s = game!;
  const b = store.b;
  const o = store.scene?.over ?? {};
  const [ev, setEv] = useState(EVENTS[0].id);
  const re = () => (store.sync(), store.emit());
  const env = (hour?: number, weather?: Weather) => {
    if (store.scene) Object.assign(store.scene.over, { hour, weather });
    re();
  };
  const rs = allRooms(b);
  const demo = (k: 'exit' | 'late' | 'shipper' | 'garbage' | 'laundry') => {
    if (!store.speed) store.setSpeed(1);
    store.scene?.demo(k);
    re();
  };
  const btn = (label: string, f: () => void, on = false) => <button className={`btn sm ${on ? 'blu on' : ''}`} onClick={f}>{label}</button>;
  return (
    <Side title="Menu Debug" icon="bug" sub="Kiểm thử hình ảnh và luật chơi">
      <Sec title="Dựng nhanh">
        <div className="flex flex-wrap">
          {btn('Tòa 5 tầng F6→F4→F3A→F3B→F2', () => (quickTower(s, b), store.sync(), store.scene?.focusLevel(3), store.emit()))}
          {btn('Lấp kín phòng', () => (fillRooms(s, b), re()))}
          {btn('Thêm 500 triệu', () => ((s.cash += 500e6), re()))}
          {btn('Bật/tắt thang máy', () => ((b.elevator = !b.elevator), re()), b.elevator)}
          {btn('+1 tháng', () => store.skip(4))}{btn('+1 năm', () => store.skip(48))}{btn('+10 năm', () => store.skip(480))}
        </div>
      </Sec>
      <Sec title="Cấp độ">
        {ROOM_KIND_IDS.map((k) => {
          const list = rs.filter((r) => r.room.kind === k && r.room.built);
          return list.length ? <Slide key={k} label={ROOM_KINDS[k].name} value={Math.max(...list.map((r) => r.room.level))} onChange={(v) => (list.forEach((r) => ((r.room.level = v), (r.room.rent = fairRent(s, b, r.fi, r.room)))), re())} /> : null;
        })}
        {b.floors.some((f) => LAYOUTS[f.layout].sharedLaundry) && <Slide label="Giặt phơi chung" value={b.floors[0].laundryLevel} onChange={(v) => (b.floors.forEach((f) => (f.laundryLevel = v)), re())} />}
        {FACILITY_IDS.map((k) => <Slide key={k} label={FACILITIES[k].name} value={b[k]} onChange={(v) => ((b[k] = v), re())} />)}
      </Sec>
      <Sec title="Độ đầy Tầng Trệt" right={btn('Theo game', () => (store.scene && Object.assign(store.scene.over, { parkFill: undefined, trashFill: undefined }), re()))}>
        <Slide label="Nhà Để Xe" min={0} max={120} value={Math.round((o.parkFill ?? 0) * 100)} show={o.parkFill === undefined ? 'thật' : `${Math.round(o.parkFill * 100)}%`} onChange={(v) => (store.scene && (store.scene.over.parkFill = v / 100), re())} />
        <Slide label="Khu Rác" min={0} max={100} value={Math.round((o.trashFill ?? 0) * 100)} show={o.trashFill === undefined ? 'thật' : `${Math.round(o.trashFill * 100)}%`} onChange={(v) => (store.scene && (store.scene.over.trashFill = v / 100), re())} />
      </Sec>
      <Sec title="Thời điểm và thời tiết">
        <div className="flex flex-wrap">
          {btn('Theo game', () => env(), o.hour === undefined && !o.weather)}
          {btn('Ban ngày', () => env(10, 'sunny'), o.hour === 10 && o.weather === 'sunny')}
          {btn('Chiều tối', () => env(17.8, 'sunny'), o.hour === 17.8)}
          {btn('Ban đêm', () => env(21, 'sunny'), o.hour === 21)}
          {btn('Trời mưa', () => env(10, 'rain'), o.weather === 'rain')}
          {btn('Giông bão', () => env(20, 'storm'), o.weather === 'storm')}
        </div>
      </Sec>
      <Sec title="Hoạt cảnh">
        <div className="flex flex-wrap">
          {btn('Khách dắt xe ra cổng', () => demo('exit'))}{btn('Khách quẹt vân tay về khuya 23:30', () => demo('late'))}{btn('Shipper giao hàng', () => demo('shipper'))}{btn('Thu gom rác', () => demo('garbage'))}{btn('Giặt đồ: Phòng Nhỏ và Phòng Lớn', () => demo('laundry'))}
        </div>
      </Sec>
      <Sec title="Sự kiện">
        <div className="flex items-center gap-1"><select className="min-w-0 flex-1" value={ev} onChange={(e) => setEv(e.target.value)} aria-label="Chọn sự kiện">{EVENTS.filter((e) => e.id !== 'newlywed').map((e) => <option key={e.id} value={e.id}>{e.title}</option>)}</select>{btn('Kích hoạt', () => (triggerEvent(s, b, ev) ? store.nextEvent(true) : store.toast('Chưa có phòng hoặc khách phù hợp.', true)))}</div>
      </Sec>
      <p className="text-[17px] text-mute">{residents(s, b).length} cư dân, {Object.keys(s.people).length} hồ sơ, tiền mặt {fmtShort(s.cash)}.</p>
    </Side>
  );
}
