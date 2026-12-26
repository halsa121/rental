import { useCallback, useEffect, useMemo, useState } from 'react';
import { occupancy } from '../engine/building';
import { resolveEvent } from '../engine/events';
import { SPEEDS, dateOf } from '../engine/time';
import { Scene, type Selection } from '../renderer/scene';
import { store, useGame } from '../store/gameState';
import { BuildPanel, type BuildTab, type Focus } from './Build';
import { Modal, money } from './common';
import { GameCanvas } from './GameCanvas';
import { PixelIcon, type IconName } from './icons';
import { Inspector, type Locate } from './Inspector';
import { ManagePanel } from './Manage';
import { BranchPanel, DebugPanel, LedgerPanel, Overview } from './Panels';
import { Setup } from './Setup';

type Tab = 'home' | 'build' | 'manage' | 'ledger' | 'more';
type MoreTab = 'branch' | 'debug';
const NAV: [Tab, string, IconName][] = [
  ['home', 'Xóm trọ', 'home'],
  ['build', 'Xây dựng', 'build'],
  ['manage', 'Quản lý', 'people'],
  ['ledger', 'Sổ sách', 'book'],
  ['more', 'Thêm', 'more'],
];

export function App() {
  const { game, ui } = useGame();
  if (!game) return <Setup onPick={(id) => store.start(id)} />;
  return <Play key={game.branches[0].id} speed={ui.speed} />;
}

function Play({ speed }: { speed: number }) {
  const { game, ui } = useGame();
  const s = game!;
  const b = s.branches[s.active];
  const scene = useMemo(() => new Scene(), []);
  const [selection, setSelection] = useState<Selection | null>(null);
  const [tab, setTab] = useState<Tab | null>(() => (window.innerWidth >= 900 ? 'home' : null));
  const [buildTab, setBuildTab] = useState<BuildTab>('floor');
  const [moreTab, setMoreTab] = useState<MoreTab>('branch');
  const [camTo, setCamTo] = useState<{ x: number; y: number; n: number } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const d = dateOf(s.week);
  const event = s.events[0];

  const flyTo = useCallback((p: { x: number; y: number } | null) => {
    if (p) setCamTo((prev) => ({ x: p.x, y: p.y, n: (prev?.n ?? 0) + 1 }));
  }, []);

  const select = useCallback((x: Selection | null) => {
    if (x?.type === 'amenity') {
      setSelection(null);
      setTab('build');
      setBuildTab('amenity');
      return;
    }
    setSelection(x);
  }, []);

  const locate: Locate = (personId, roomId) => {
    const found = personId ? scene.locate(store.game!, personId) : null;
    if (personId) setSelection({ type: 'person', id: personId });
    if (found) flyTo(found);
    else {
      flyTo(scene.roomCenter(store.game!, roomId));
      if (personId) store.toast('Khách đang đi vắng. Đây là phòng của họ.', 'good');
    }
  };

  const focus: Focus = {
    room: (roomId) => flyTo(scene.roomCenter(store.game!, roomId)),
    amenity: (i) => flyTo(scene.amenityCenter(store.game!, i)),
    select: setSelection,
  };

  useEffect(() => setSelection(null), [s.active]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (/INPUT|SELECT|TEXTAREA|BUTTON/.test((e.target as HTMLElement).tagName) && e.key !== 'Escape') return;
      if (e.code === 'Space') {
        e.preventDefault();
        store.setSpeed(store.ui.speed ? 0 : 1);
      } else if (/^[1-5]$/.test(e.key)) store.setSpeed(SPEEDS[Number(e.key)]);
      else if (e.key === 'Escape') {
        setSelection((cur) => {
          if (!cur) setTab(null);
          return null;
        });
      }
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, []);

  const tenants = b.floors.flatMap((f) => f.rooms.flatMap((r) => r.tenantIds.map((id) => s.people[id]))).filter(Boolean);
  const alerts: Partial<Record<Tab, string>> = {
    home: b.applicants.length ? 'Có khách hỏi thuê' : b.floors.some((f) => f.rooms.some((r) => r.issue)) ? 'Có phòng cần sửa' : undefined,
    manage: tenants.some((p) => p.happiness < 40) ? 'Có khách đang không vui' : undefined,
  };
  const open = Boolean(selection || tab);
  const title = selection ? 'Chi tiết' : NAV.find((x) => x[0] === tab)?.[1];
  const close = () => {
    setSelection(null);
    setTab(null);
  };

  return (
    <div className="flex h-full flex-col">
      <header className="flex flex-wrap items-center gap-x-2 gap-y-1 border-b-2 border-ink bg-paper px-2 py-1.5 sm:gap-x-3 sm:px-3">
        <span className="hidden font-display text-3xl leading-none sm:inline">Xóm Trọ</span>
        {s.branches.length > 1 ? (
          <select id="top-branch" aria-label="Chuyển khu trọ" className="field w-auto! max-w-56" value={s.active} onChange={(e) => store.act((st) => void (st.active = Number(e.target.value)))}>
            {s.branches.map((x, i) => <option key={x.id} value={i}>{x.name}</option>)}
          </select>
        ) : <span className="max-w-56 truncate font-medium">{b.name}</span>}
        <span className="chip num font-display text-2xl leading-none text-moss" title="Tiền mặt">{money(s.money)}</span>
        <span className="chip num" title="Thời gian trong game">Tuần {d.week} · Tháng {d.month}<span className="hidden sm:inline"> · {d.season}</span> · Năm {d.year}</span>
        <span className="chip num" title="Uy tín khu trọ">Uy tín {Math.round(b.reputation)}</span>
        <span className="chip num" title="Tỷ lệ phòng có khách">Lấp đầy {Math.round(occupancy(b) * 100)}%</span>
        <div className="ml-auto flex w-full justify-end gap-1 sm:w-auto" role="group" aria-label="Tốc độ thời gian">
          {SPEEDS.map((v) => (
            <button key={v} className={`btn px-2! ${speed === v ? 'btn-on' : ''}`} aria-pressed={speed === v} onClick={() => store.setSpeed(v)}>
              {v ? `x${v}` : 'Dừng'}
            </button>
          ))}
        </div>
      </header>

      <div className="flex min-h-0 flex-1 flex-col md:flex-row">
        <GameCanvas scene={scene} selection={selection} onSelect={select} focus={camTo} paused={Boolean(event) || confirmReset} />
        {open && (
          <aside className="flex h-[55%] min-h-0 flex-col border-t-2 border-ink bg-sheet md:h-auto md:w-[360px] md:border-l-2 md:border-t-0" aria-label={title}>
            <div className="flex items-center gap-2 border-b-2 border-ink bg-paper px-2 py-1.5">
              {selection && <button className="btn btn-small" onClick={() => setSelection(null)}>Quay lại</button>}
              <h2 className="h flex-1">{title}</h2>
              <button className="btn btn-small" onClick={close}>Đóng</button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto p-3">
              {selection ? <Inspector s={s} selection={selection} onSelect={select} onLocate={locate} />
                : tab === 'home' ? <Overview s={s} b={b} onSelect={select} />
                : tab === 'build' ? <BuildPanel s={s} b={b} tab={buildTab} onTab={setBuildTab} focus={focus} />
                : tab === 'manage' ? <ManagePanel s={s} b={b} onSelect={select} onLocate={locate} />
                : tab === 'ledger' ? <LedgerPanel s={s} b={b} />
                : (
                  <div className="space-y-3">
                    <div className="flex gap-1" role="group" aria-label="Mục thêm">
                      {([['branch', 'Chi nhánh'], ['debug', 'Thử nghiệm']] as const).map(([id, label]) => (
                        <button key={id} className={`btn flex-1 ${moreTab === id ? 'btn-on' : ''}`} aria-pressed={moreTab === id} onClick={() => setMoreTab(id)}>{label}</button>
                      ))}
                    </div>
                    {moreTab === 'branch' ? <BranchPanel s={s} /> : <DebugPanel s={s} b={b} scene={scene} />}
                    <button className="btn w-full" onClick={() => setConfirmReset(true)}>Chơi ván mới</button>
                  </div>
                )}
            </div>
          </aside>
        )}
      </div>

      <nav className="navbar" aria-label="Chức năng">
        {NAV.map(([id, label, icon]) => {
          const on = !selection && tab === id;
          return (
            <button key={id} className={`navbtn ${on ? 'navbtn-on' : ''}`} aria-pressed={on} onClick={() => { setTab(on ? null : id); setSelection(null); }}>
              <PixelIcon name={icon} />
              <span>{label}</span>
              {alerts[id] && <span className="badge" title={alerts[id]}>!</span>}
            </button>
          );
        })}
      </nav>

      {event && (
        <Modal title={event.title}>
          {s.branches.length > 1 && <p className="label mb-1">{s.branches.find((x) => x.id === event.branchId)?.name}</p>}
          <p className="mb-3">{event.body}</p>
          <div className="space-y-2">
            {event.choices.map((c) => (
              <button key={c.action} className="btn w-full flex-col! items-start! text-left" disabled={Boolean(c.cost && s.money < c.cost)} onClick={() => store.act((st) => resolveEvent(st, event.id, c.action))}>
                <span className="font-bold">{c.label}{c.cost ? ` · ${money(c.cost)}` : ''}</span>
                <span className="label">{c.hint}</span>
              </button>
            ))}
          </div>
        </Modal>
      )}
      {confirmReset && (
        <Modal title="Bỏ ván đang chơi?" onClose={() => setConfirmReset(false)}>
          <p className="mb-3">Toàn bộ khu trọ, cư dân và tiền của ván này sẽ bị xóa.</p>
          <button className="btn btn-danger w-full" onClick={() => store.reset()}>Xóa ván này và chơi lại</button>
        </Modal>
      )}
      {ui.toast && (
        <div role="status" className={`panel fixed left-1/2 top-16 z-50 max-w-[90vw] -translate-x-1/2 px-4 py-2 font-medium ${ui.toast.tone === 'good' ? 'text-moss' : 'text-brick'}`}>
          {ui.toast.text}
        </div>
      )}
    </div>
  );
}
