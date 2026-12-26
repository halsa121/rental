import { useCallback, useEffect, useMemo, useState } from 'react';
import { occupancy } from '../engine/building';
import { resolveEvent } from '../engine/events';
import { SPEEDS, dateOf } from '../engine/time';
import { Scene, type Selection } from '../renderer/scene';
import { store, useGame } from '../store/gameState';
import { Modal, money } from './common';
import { GameCanvas } from './GameCanvas';
import { Inspector } from './Inspector';
import { BranchPanel, BuildPanel, DebugPanel, LedgerPanel, Overview } from './Panels';
import { Setup } from './Setup';

type Tab = 'home' | 'build' | 'ledger' | 'branch' | 'debug';
const TABS: [Tab, string][] = [['home', 'Xóm trọ'], ['build', 'Xây dựng'], ['ledger', 'Sổ sách'], ['branch', 'Chi nhánh'], ['debug', 'Thử nghiệm']];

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
  const [tab, setTab] = useState<Tab>('home');
  const [confirmReset, setConfirmReset] = useState(false);
  const d = dateOf(s.week);
  const event = s.events[0];

  const select = useCallback((x: Selection | null) => {
    if (x?.type === 'amenity') {
      setSelection(null);
      setTab('build');
      return;
    }
    setSelection(x);
  }, []);

  useEffect(() => setSelection(null), [s.active]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (/INPUT|SELECT|TEXTAREA|BUTTON/.test((e.target as HTMLElement).tagName)) return;
      if (e.code === 'Space') {
        e.preventDefault();
        store.setSpeed(store.ui.speed ? 0 : 1);
      } else if (/^[1-5]$/.test(e.key)) store.setSpeed(SPEEDS[Number(e.key)]);
      else if (e.key === 'Escape') setSelection(null);
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, []);

  return (
    <div className="flex h-full flex-col">
      <header className="flex flex-wrap items-center gap-x-4 gap-y-1.5 border-b-2 border-ink bg-paper px-3 py-1.5">
        <span className="font-display text-3xl leading-none">Xóm Trọ</span>
        {s.branches.length > 1 ? (
          <select id="top-branch" aria-label="Chuyển khu trọ" className="field w-auto! max-w-56" value={s.active} onChange={(e) => store.act((st) => void (st.active = Number(e.target.value)))}>
            {s.branches.map((x, i) => <option key={x.id} value={i}>{x.name}</option>)}
          </select>
        ) : <span className="max-w-56 truncate font-medium">{b.name}</span>}
        <span className="num font-display text-2xl leading-none text-moss" title="Tiền mặt">{money(s.money)}</span>
        <span className="num" title="Thời gian trong game">Tuần {d.week} · Tháng {d.month} · {d.season} · Năm {d.year}</span>
        <span className="num" title="Uy tín khu trọ">Uy tín {Math.round(b.reputation)}</span>
        <span className="num" title="Tỷ lệ phòng có khách">Lấp đầy {Math.round(occupancy(b) * 100)}%</span>
        <div className="ml-auto flex gap-1" role="group" aria-label="Tốc độ thời gian">
          {SPEEDS.map((v) => (
            <button key={v} className={`btn px-2! ${speed === v ? 'btn-on' : ''}`} aria-pressed={speed === v} onClick={() => store.setSpeed(v)}>
              {v ? `x${v}` : 'Dừng'}
            </button>
          ))}
        </div>
      </header>

      <div className="flex min-h-0 flex-1 flex-col md:flex-row">
        <GameCanvas scene={scene} selection={selection} onSelect={select} paused={Boolean(event) || confirmReset} />
        <aside className="flex h-[44%] min-h-0 flex-col border-t-2 border-ink bg-sheet md:h-auto md:w-[340px] md:border-l-2 md:border-t-0">
          <div className="flex flex-wrap gap-1 border-b-2 border-ink bg-paper p-1.5" role="group" aria-label="Bảng điều khiển">
            {TABS.map(([id, label]) => (
              <button key={id} className={`btn px-2! ${!selection && tab === id ? 'btn-on' : ''}`} aria-pressed={!selection && tab === id} onClick={() => { setTab(id); setSelection(null); }}>
                {label}
              </button>
            ))}
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto p-3">
            {selection ? (
              <>
                <button className="btn mb-3" onClick={() => setSelection(null)}>Quay lại</button>
                <Inspector s={s} selection={selection} onSelect={select} />
              </>
            ) : tab === 'home' ? (
              <>
                <Overview s={s} b={b} onSelect={select} />
                <button className="btn mt-4" onClick={() => setConfirmReset(true)}>Chơi ván mới</button>
              </>
            ) : tab === 'build' ? <BuildPanel s={s} b={b} />
              : tab === 'ledger' ? <LedgerPanel s={s} b={b} />
              : tab === 'branch' ? <BranchPanel s={s} />
              : <DebugPanel s={s} b={b} scene={scene} />}
          </div>
        </aside>
      </div>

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
