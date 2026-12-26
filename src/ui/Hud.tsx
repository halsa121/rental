import { useEffect, useRef } from 'react';
import { areaOf } from '../data/locations';
import { MISSIONS } from '../data/missions';
import { fmtShort, groundWarnings, laundryStat, occupancy, trashStat, parkingStat, fmt } from '../engine/economy';
import { claimMission } from '../engine/game';
import { dateOf, SEASONS, SPEEDS } from '../engine/time';
import { store, useGame, type WindowId } from '../store/gameState';
import { Icon } from './icons';

const WEATHER = { sunny: 'Nắng đẹp', cloudy: 'Nhiều mây', hot: 'Nắng gắt', rain: 'Mưa rào', storm: 'Giông bão', drizzle: 'Mưa phùn', cold: 'Se lạnh' } as const;

function DayBar() {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const t = setInterval(() => ref.current && (ref.current.style.width = `${store.frac * 100}%`), 150);
    return () => clearInterval(t);
  }, []);
  return <div className="bar !h-[9px] w-full" aria-hidden><i ref={ref} style={{ background: '#f3c14b' }} /></div>;
}

export function TopBar() {
  const { game, speed } = useGame();
  const s = game!;
  const b = store.b;
  const d = dateOf(s.week);
  const occ = occupancy(b);
  const area = areaOf(b.areaId);
  return (
    <header className="absolute inset-x-0 top-0 z-20 flex flex-wrap items-stretch gap-x-2 gap-y-1 p-2 lg:flex-nowrap" data-hud="top">
      <button className="btn !m-[3px] min-w-0 !justify-start !px-2 max-sm:flex-1" onClick={() => store.toggle('map')} title="Đổi chi nhánh, mở bản đồ">
        <Icon name="map" />
        <span className="min-w-0 text-left">
          <span className="px block max-w-[220px] truncate text-[20px] leading-[22px]">{b.name}</span>
          <span className="block max-w-[220px] truncate text-[16px] font-medium leading-[17px] text-mute">{area.name}, {area.province.name}</span>
        </span>
        {s.buildings.length > 1 && <span className="bg-sky px-[6px] text-cream">{s.buildings.length}</span>}
      </button>
      <button className="panel flex min-w-[118px] cursor-pointer items-center gap-2 px-2 py-1 text-left" onClick={() => store.toggle('finance')} title={`Tiền mặt ${fmt(s.cash)}`}>
        <Icon name="coin" />
        <span className={`px num text-[24px] leading-none ${s.cash < 0 ? 'text-red' : ''}`}>{fmtShort(s.cash)}</span>
      </button>
      <div className="panel flex items-center gap-3 px-2 py-1 max-sm:order-3 max-sm:gap-2 max-sm:px-1">
        <span className="flex items-center gap-1" title="Uy tín khu trọ"><Icon name="star" size={24} /><b className="num">{Math.round(b.reputation)}</b></span>
        <button className="flex cursor-pointer items-center gap-1" title="Phòng có khách / tổng số phòng" onClick={() => store.toggle('tenants')}><Icon name="door" size={24} /><b className="num">{occ.used}/{occ.total}</b></button>
      </div>
      <div className="hidden flex-1 lg:block" />
      <div className="panel flex items-center gap-2 px-2 py-1 max-sm:order-2 max-sm:w-[calc(100%-6px)]" title={WEATHER[s.weather]}>
        <Icon name={s.weather} />
        <div className="min-w-0 max-sm:flex-1">
          <div className="whitespace-nowrap text-[18px] font-bold leading-[20px] max-sm:text-[17px]">Tuần {d.week} – Tháng {d.month} – Mùa {SEASONS[d.season]} – Năm {d.year}</div>
          <DayBar />
        </div>
      </div>
      <div className="flex min-w-0 items-center max-sm:order-4 max-sm:flex-1" role="group" aria-label="Tốc độ thời gian">
        {SPEEDS.map((v) => (
          <button key={v} className={`btn nav !m-[2px] !px-0 max-sm:min-w-0 max-sm:flex-1 ${v ? 'sm:min-w-[38px]' : 'sm:min-w-[42px]'} ${speed === v ? 'on' : ''}`} aria-pressed={speed === v} aria-label={v ? `Tốc độ x${v}` : 'Tạm dừng'} onClick={() => store.setSpeed(v)}>
            {v ? `x${v}` : <span className={speed === 0 ? 'invert' : ''}><Icon name="pause" size={24} /></span>}
          </button>
        ))}
      </div>
    </header>
  );
}

const MENU: [WindowId, string, string][] = [
  ['build', 'build', 'Xây dựng'], ['tenants', 'people', 'Khách thuê'], ['prices', 'price', 'Bảng giá'], ['finance', 'chart', 'Tài chính'], ['map', 'map', 'Bản đồ'], ['owner', 'owner', 'Chủ trọ'], ['log', 'log', 'Nhật ký'], ['settings', 'gear', 'Cài đặt'],
];
export function BottomMenu() {
  const { game, ui } = useGame();
  const s = game!;
  const badge: Partial<Record<WindowId, number>> = { tenants: store.b.applicants.length, owner: s.landlord.points + (s.missionReady ? 1 : 0) };
  return (
    <nav className="absolute inset-x-0 bottom-0 z-20 flex justify-center gap-[2px] px-1 pb-[max(6px,env(safe-area-inset-bottom))] pt-1 sm:gap-1" data-hud="bottom">
      {MENU.map(([id, icon, label]) => (
        <button key={id} className={`btn !m-[2px] min-w-0 flex-col !gap-0 !px-1 !pb-[7px] !pt-[5px] flex-1 sm:max-w-[92px] ${ui.window === id ? 'on !bg-[#fff0c4]' : ''}`} onClick={() => store.toggle(id)} aria-label={label}>
          <Icon name={icon} />
          <span className="text-[17px] max-sm:hidden">{label}</span>
          {!!badge[id] && <span className="absolute -right-1 -top-1 min-w-[22px] bg-red px-1 text-[17px] leading-[21px] text-cream">{badge[id]}</span>}
        </button>
      ))}
    </nav>
  );
}

/** Thanh chọn tầng: Tầng Trệt (G) luôn cố định ở dưới cùng. */
export function FloorBar() {
  const { game, level } = useGame();
  const s = game!;
  const b = store.b;
  const warn = groundWarnings(s, b);
  const bad = trashStat(b).fill > 1 || parkingStat(s, b).fill > 1.15 || s.events.some((e) => e.buildingId === b.id && ['theft', 'parkfire', 'inspection', 'trashfine'].includes(e.defId));
  return (
    <div className="absolute bottom-[88px] left-1 z-10 flex max-h-[46%] flex-col sm:bottom-[92px] sm:left-2" role="group" aria-label="Chọn tầng">
      <div className="scroll flex min-h-0 flex-col-reverse">
        {b.floors.map((f, i) => {
          const issue = f.rooms.some((r) => r.issue);
          const busy = !f.building && laundryStat(s, b, f).fill > 1;
          return (
            <button key={i} className={`btn sm nav !min-h-[34px] shrink-0 !px-2 ${level === i + 1 ? 'on' : ''}`} onClick={() => store.scene?.focusLevel(i + 1)} title={`Tầng ${i + 1}${issue ? ', có phòng cần sửa' : ''}${busy ? ', khu giặt quá tải' : ''}`}>
              <span className="max-sm:hidden">Tầng</span> {i + 1}
              {(issue || busy) && <i className="absolute right-[2px] top-[2px] block h-[9px] w-[9px]" style={{ background: issue ? '#d2453c' : '#f3c14b', boxShadow: '0 0 0 2px #23364d' }} />}
            </button>
          );
        })}
      </div>
      <button className={`btn sm nav !min-h-[34px] shrink-0 !px-2 ${level === 0 ? 'on' : ''}`} onClick={() => store.scene?.focusLevel(0)} title={warn.join('. ') || 'Tầng Trệt'}>
        <span className="max-sm:hidden">Tầng Trệt</span> (G)
        {warn.length > 0 && <i className="nudge absolute right-[1px] top-[1px] block h-[11px] w-[11px]" style={{ background: bad ? '#d2453c' : '#f3c14b', boxShadow: '0 0 0 2px #23364d' }} />}
      </button>
    </div>
  );
}

export function ZoomBar() {
  return (
    <div className="absolute bottom-[92px] right-2 z-10 flex flex-col max-sm:bottom-[88px] max-sm:right-1">
      <button className="btn sm nav !px-1" aria-label="Phóng to" onClick={() => store.scene?.zoomBy(1)}><Icon name="plus" size={28} /></button>
      <button className="btn sm nav !px-1" aria-label="Thu nhỏ" onClick={() => store.scene?.zoomBy(-1)}><Icon name="minus" size={28} /></button>
    </div>
  );
}

export function SideCards() {
  const { game, ui } = useGame();
  const s = game!;
  const m = MISSIONS[s.mission];
  const [a, n] = m?.progress(s) ?? [0, 1];
  const waiting = s.events.length;
  const warn = groundWarnings(s, store.b);
  if (ui.target && window.innerWidth < 700) return null;
  return (
    <div className="absolute left-1 top-[158px] z-10 flex w-[252px] flex-col gap-2 max-sm:w-[216px] sm:left-2 sm:top-[118px] lg:top-[68px]">
      {m && (
        <div className="panel px-2 py-1">
          <button className="w-full cursor-pointer text-left" onClick={() => store.toggle('owner')}>
            <span className="px block text-[20px] leading-[24px] text-sky">{m.title}</span>
            <span className="block text-[17px] leading-[19px] max-sm:hidden">{m.desc}</span>
            <span className="mt-1 flex items-center gap-2"><span className="flex-1"><Bar2 v={a / n} /></span><b className="num text-[17px]">{Math.min(a, n)}/{n}</b></span>
          </button>
          {s.missionReady && <button className="btn sm go nudge mt-1 w-[calc(100%-4px)]" onClick={() => store.act((g) => claimMission(g))}>Nhận {fmtShort(m.reward)}</button>}
        </div>
      )}
      {waiting > 0 && !ui.event && <button className="btn red nudge self-start" onClick={() => store.nextEvent(true)}><Icon name="warn" size={24} />{waiting} việc cần quyết định</button>}
      {warn.map((w) => <button key={w} className="panel cursor-pointer bg-[#fff0c4] px-2 py-1 text-left text-[17px] leading-[19px]" onClick={() => store.scene?.focusLevel(w.startsWith('Khu giặt') ? 1 : 0)}>{w}</button>)}
      {store.saveFailed && <div className="panel px-2 py-1 text-[17px] text-red">Trình duyệt đang chặn bộ nhớ, tiến trình chưa lưu được.</div>}
    </div>
  );
}
const Bar2 = ({ v }: { v: number }) => <div className="bar !h-[10px]"><i style={{ width: `${Math.min(1, v) * 100}%`, background: '#d9691d' }} /></div>;

export function Toasts() {
  const { toasts } = useGame();
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-[104px] z-50 flex flex-col items-center gap-2 px-4" role="status">
      {toasts.map((t) => <div key={t.id} className={`panel pop px-4 py-2 text-center font-bold ${t.bad ? '!bg-[#f6d3c6] text-red' : ''}`}>{t.text}</div>)}
    </div>
  );
}
