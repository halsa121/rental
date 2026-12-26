import { useState } from 'react';
import { AREA_TYPES, areaOf, areaStats, demandLabel, GROUP_NAMES, PROVINCES } from '../data/locations';
import { fmt, fmtShort, occupancy, residents } from '../engine/economy';
import { branchCost, buyLand } from '../engine/game';
import type { GroupId } from '../engine/types';
import { store, useGame } from '../store/gameState';
import { Bar, Modal, Money, Row, Sec } from './kit';
import { VnMap } from './VnMap';

/** Bảng Số liệu Khu vực: hiện trước khi xác nhận xây. */
export function AreaStats({ id, start }: { id: string; start?: boolean }) {
  const { game } = useGame();
  const st = areaStats(id);
  const groups = (Object.entries(st.type.groups) as [GroupId, number][]).sort((a, b) => b[1] - a[1]);
  return (
    <div className="card p-3">
      <b className="px block text-[22px] font-normal">{st.area.name}, {st.area.province.name}</b>
      <p className="mb-2 text-mute">{st.type.name}. {st.area.note}</p>
      <Row label="Nhu cầu thuê trọ"><b>{st.demand}/100, {demandLabel(st.demand).toLowerCase()}</b></Row>
      <Bar value={st.demand} label="Nhu cầu thuê" color={st.demand >= 65 ? '#5e9a66' : '#e5b742'} />
      <p className="mb-1 mt-2 text-mute">Nhóm khách chủ đạo</p>
      <div className="mb-2 flex h-[14px] gap-[2px]" aria-hidden>{groups.map(([g, w], i) => <i key={g} className="block" style={{ flex: w, background: ['#2f78b7', '#d9691d', '#3f7f4b', '#8a69a8', '#75655a'][i] }} />)}</div>
      <div className="mb-1 flex flex-wrap gap-x-3 text-[18px]">{groups.map(([g, w], i) => <span key={g} className="flex items-center gap-1"><i className="block h-[10px] w-[10px]" style={{ background: ['#2f78b7', '#d9691d', '#3f7f4b', '#8a69a8', '#75655a'][i] }} />{GROUP_NAMES[g]} {Math.round(w * 100)}%</span>)}</div>
      <Row label="Giá thuê Phòng Nhỏ"><span className="num">{fmt(st.baseRent)}/tháng</span></Row>
      <Row label="Mức chi trả trung bình"><span className="num">{fmt(st.avgSpend)}/tháng</span></Row>
      <Row label="Giá mua đất"><span className="num">{fmtShort(st.landCost)}</span></Row>
      <Row label="Chi phí xây dựng">{Math.round(Math.abs(st.buildFactor - 1) * 100) === 0 ? 'ngang mặt bằng chung' : st.buildFactor > 1 ? `cao hơn mặt bằng ${Math.round((st.buildFactor - 1) * 100)}%` : `rẻ hơn mặt bằng ${Math.round((1 - st.buildFactor) * 100)}%`}</Row>
      <Row label="Tiện ích sẵn có">{st.area.amenities.join(', ')}</Row>
      {start ? <p className="mt-1 text-[18px] text-grn">Đất và căn nhà đầu tiên được gia đình cho, bạn chỉ cần vốn vận hành.</p> : game && <Row label="Tổng chi phí mở chi nhánh" strong><Money v={branchCost(game, id)} short /></Row>}
    </div>
  );
}
export function AreaPicker({ prov, area, setProv, setArea, owned, start }: { prov: string; area: string; setProv: (v: string) => void; setArea: (v: string) => void; owned: Set<string>; start?: boolean }) {
  const p = PROVINCES.find((x) => x.id === prov)!;
  const ownProv = new Set([...owned].map((a) => areaOf(a).province.id));
  const scale = window.innerWidth < 900 ? 1.5 : 2;
  return (
    <div className="grid gap-4 sm:grid-cols-[auto_1fr]">
      <div><VnMap value={prov} owned={ownProv} scale={scale} onPick={(id) => (setProv(id), setArea(PROVINCES.find((x) => x.id === id)!.areas[0].id))} /></div>
      <div className="min-w-0">
        <p className="mb-1 text-mute">Khu vực ở {p.name}</p>
        <div className="mb-3 flex flex-wrap gap-1">
          {p.areas.map((a) => (
            <button key={a.id} className={`btn sm !block !text-left ${area === a.id ? 'blu on' : ''}`} aria-pressed={area === a.id} onClick={() => setArea(a.id)}>
              {a.name}<span className="block text-[16px] font-medium leading-[17px]">{owned.has(a.id) ? 'Đang sở hữu' : AREA_TYPES[a.type].name}</span>
            </button>
          ))}
        </div>
        <AreaStats id={area} start={start} />
      </div>
    </div>
  );
}
export function MapWindow() {
  const { game } = useGame();
  const s = game!;
  const cur = areaOf(store.b.areaId);
  const [prov, setProv] = useState(cur.province.id);
  const [area, setArea] = useState(cur.id);
  const [name, setName] = useState('');
  const mine = s.buildings.find((b) => b.areaId === area);
  const cost = branchCost(s, area);
  const close = () => store.open({ window: undefined });
  const title = name.trim() || `Khu Trọ ${areaOf(area).name}`;
  return (
    <Modal title="Bản đồ chi nhánh" icon="map" wide onClose={close}
      foot={mine ? (mine.id === s.activeBuilding ? <button className="btn" onClick={close}>Đang ở đây</button> : <button className="btn go" onClick={() => (store.switchTo(mine.id), close())}>Tới {mine.name}</button>) : (
        <>
          <label className="flex min-w-0 flex-1 items-center gap-2"><span className="whitespace-nowrap">Tên khu trọ</span><input type="text" className="min-w-0 flex-1" maxLength={22} value={name} placeholder={`Khu Trọ ${areaOf(area).name}`} onChange={(e) => setName(e.target.value)} /></label>
          <button className="btn go" disabled={s.cash < cost} onClick={() => store.act(() => buyLand(s, area, title)) && close()}>Mua đất · {fmtShort(cost)}</button>
        </>
      )}>
      <Sec title="Khu trọ của bạn">
        <div className="flex flex-wrap gap-1">
          {s.buildings.map((b) => {
            const o = occupancy(b);
            return (
              <button key={b.id} className={`btn !block !text-left ${b.id === s.activeBuilding ? 'blu on' : ''}`} onClick={() => (store.switchTo(b.id), close())}>
                {b.name}<span className="block text-[17px] font-medium">{o.used}/{o.total} phòng, {residents(s, b).length} người{b.reports.length ? `, ${fmtShort(b.reports.at(-1)!.net)}/tháng` : ''}</span>
              </button>
            );
          })}
        </div>
        {s.buildings.length > 1 && <p className="mt-1 text-[18px] text-mute">Các chi nhánh khác vẫn tự vận hành. Thuê quản gia ở mục Tài chính để đỡ phải ghé qua.</p>}
      </Sec>
      <AreaPicker prov={prov} area={area} setProv={setProv} setArea={setArea} owned={new Set(s.buildings.map((b) => b.areaId))} />
    </Modal>
  );
}
