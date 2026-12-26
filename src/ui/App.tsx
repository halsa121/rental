import { useEffect, useRef } from 'react';
import { quickTower } from '../engine/debug';
import { newGame } from '../engine/game';
import { SPEEDS } from '../engine/time';
import { Scene } from '../renderer/scene';
import { store, useGame } from '../store/gameState';
import { DebugPanel, EventModal, FamilyModal, Outcome, ReportModal, SettingsWindow } from './Dialogs';
import { BottomMenu, FloorBar, SideCards, Toasts, TopBar, ZoomBar } from './Hud';
import { FacilityPanel, LaundryPanel, LiftPanel, LotPanel, PersonPanel, RoomPanel } from './Panels';
import { MapWindow } from './Places';
import { NewGame, Title } from './Start';
import { BuildWindow, ContractModal, FinanceWindow, LogWindow, OwnerWindow, PricesWindow, TenantsWindow, ViewContract } from './Windows';

/** Tòa nhà mẫu chạy phía sau màn hình chính. */
function demoGame() {
  const s = newGame({ areaId: 'hcm-tanbinh', name: 'Khu Trọ Hoa Sữa', landlord: '', gender: 'F', look: { skin: 0, hair: 0, hairColor: 1, top: 0, topColor: 0, bottom: 0, bottomColor: 0, acc: 0 }, seed: 11 });
  quickTower(s, s.buildings[0]);
  return s;
}

function GameCanvas() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current!;
    const scene = new Scene(cv);
    store.scene = scene;
    const fit = () => {
      const bar = document.querySelector('[data-hud="bottom"]') as HTMLElement | null;
      const top = document.querySelector('[data-hud="top"]') as HTMLElement | null;
      const dpr = Math.min(3, window.devicePixelRatio || 1);
      scene.pad = { top: (top?.offsetHeight ?? 0) * dpr, bottom: (bar?.offsetHeight ?? 0) * dpr, left: 0, right: 0 };
      scene.resize(cv.clientWidth, cv.clientHeight, dpr);
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(cv);
    let demo: ReturnType<typeof demoGame> | undefined;
    let demoFrac = 0.12;
    let wasPlay: boolean | undefined;
    const enter = (play: boolean) => {
      wasPlay = play;
      scene.reset();
      fit();
      if (play) {
        scene.setState(store.game!, store.b);
        scene.home();
      } else {
        demo ??= demoGame();
        scene.over = {};
        scene.selected = undefined;
        scene.setState(demo, demo.buildings[0]);
        scene.focusLevel(2);
      }
    };
    scene.onPick = (t) => store.ui.screen === 'play' && store.pick(t);
    scene.onLevel = (l) => {
      store.level = l;
      if (store.ui.screen === 'play') store.emit();
    };
    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
      last = now;
      const play = store.ui.screen === 'play';
      if (play !== wasPlay) enter(play);
      if (play) {
        const g = store.tick(dt);
        scene.frame(dt, g, store.frac);
      } else {
        demoFrac = (demoFrac + dt / 60) % 1;
        scene.frame(dt, dt, demoFrac);
      }
    };
    raf = requestAnimationFrame(loop);
    const hide = () => document.visibilityState === 'hidden' && store.save();
    document.addEventListener('visibilitychange', hide);
    window.addEventListener('pagehide', hide);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      scene.destroy();
      store.scene = undefined;
      document.removeEventListener('visibilitychange', hide);
      window.removeEventListener('pagehide', hide);
    };
  }, []);
  return <canvas ref={ref} className="absolute inset-0 block h-full w-full touch-none select-none" aria-label="Mặt cắt khu trọ" />;
}

function Keys() {
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (store.ui.screen !== 'play' || /INPUT|SELECT|TEXTAREA/.test(el.tagName) || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === 'Escape') store.open({ target: undefined, window: undefined });
      else if (store.blocked) return;
      else if (e.key === ' ' && el.tagName !== 'BUTTON') (e.preventDefault(), store.togglePause());
      else if (e.key >= '1' && e.key <= '5') store.setSpeed(SPEEDS[Number(e.key)]);
      else if (e.key === '+' || e.key === '=') store.scene?.zoomBy(1);
      else if (e.key === '-') store.scene?.zoomBy(-1);
      else if (e.key.startsWith('Arrow')) store.scene?.pan(e.key === 'ArrowLeft' ? 80 : e.key === 'ArrowRight' ? -80 : 0, e.key === 'ArrowUp' ? 80 : e.key === 'ArrowDown' ? -80 : 0);
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, []);
  return null;
}

const WINDOWS = { build: BuildWindow, tenants: TenantsWindow, prices: PricesWindow, finance: FinanceWindow, map: MapWindow, owner: OwnerWindow, log: LogWindow, settings: SettingsWindow, debug: DebugPanel } as const;
function Target() {
  const { ui } = useGame();
  const t = ui.target;
  if (!t) return null;
  switch (t.type) {
    case 'room': return <RoomPanel key={t.id} id={t.id} />;
    case 'person': return <PersonPanel key={t.id} id={t.id} />;
    case 'laundry': return <LaundryPanel floor={t.floor} />;
    case 'lift': return <LiftPanel />;
    case 'lot': return <LotPanel key={t.slot} slot={t.slot} />;
    case 'applicants': return null;
    default: return <FacilityPanel id={t.type} />;
  }
}
export function App() {
  const { ui, game } = useGame();
  const Win = ui.window && WINDOWS[ui.window];
  return (
    <main className="relative h-full overflow-hidden">
      <GameCanvas />
      <Keys />
      {ui.screen === 'title' && <Title />}
      {ui.screen === 'new' && <NewGame />}
      {ui.screen === 'play' && game && (
        <>
          <TopBar />
          <SideCards />
          <FloorBar />
          <ZoomBar />
          <BottomMenu />
          <Target />
          {Win && <Win />}
          {ui.contract && <ContractModal />}
          {ui.viewContract && <ViewContract />}
          {ui.family && <FamilyModal />}
          {ui.report && <ReportModal />}
          {ui.event && <EventModal />}
          {ui.outcome && <Outcome />}
          <Toasts />
        </>
      )}
    </main>
  );
}
