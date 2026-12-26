import { useCallback, useEffect, useRef, useState } from 'react';
import type { Scene, Selection } from '../renderer/scene';
import { FLOOR_H, WORLD_W, floorTop, floorY, worldHeight } from '../renderer/world';
import { parkingCapacity } from '../engine/building';
import { trashPct, vehicleCount } from '../engine/economy';
import { store, useGame } from '../store/gameState';

interface Props {
  scene: Scene;
  selection: Selection | null;
  onSelect: (s: Selection | null) => void;
  paused: boolean;
  /** yêu cầu bay camera tới một điểm; n đổi thì bay lại */
  focus: { x: number; y: number; n: number } | null;
}

export function GameCanvas({ scene, selection, onSelect, paused, focus }: Props) {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  // auto: mức thu phóng tự bám theo bề rộng khung cho tới khi người chơi tự chỉnh
  const cam = useRef({ x: 0, y: -1, z: 0, auto: true, targetX: null as number | null, targetY: null as number | null });
  const sel = useRef(selection);
  const hold = useRef(paused);
  sel.current = selection;
  hold.current = paused;
  const { game } = useGame();
  const [floorView, setFloorView] = useState(1);

  const fit = () => {
    const w = wrap.current!.clientWidth;
    const f = w / WORLD_W;
    return Math.max(w < 640 ? 0.55 : 0.5, Math.min(1.5, f));
  };

  const zoomBy = useCallback((k: number) => {
    cam.current.auto = false;
    cam.current.z = Math.max(0.3, Math.min(3, cam.current.z * k));
  }, []);

  const goFloor = useCallback((f: number) => {
    const g = store.game!;
    const n = g.branches[g.active].floors.length;
    const view = wrap.current!.clientHeight / cam.current.z;
    cam.current.targetY = f === 0 ? floorY(0, n) + 180 : floorTop(f, n) + Math.min(view / 2, FLOOR_H / 2);
    setFloorView(f);
  }, []);

  useEffect(() => {
    if (!focus) return;
    const k = cam.current;
    if (k.z && k.z < 0.7) {
      k.z = 0.7;
      k.auto = false;
    }
    k.targetX = focus.x;
    k.targetY = focus.y;
  }, [focus]);

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    let drawn = 0;
    const cv = canvas.current!;
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const g = store.game;
      if (!g) return;
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      store.tick(dt, hold.current);
      const speed = hold.current || g.events.length ? 0 : store.ui.speed;
      scene.update(dt, g, speed);
      if (now - drawn < 30) return;
      drawn = now;

      const box = wrap.current!.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const W = Math.round(box.width * dpr), H = Math.round(box.height * dpr);
      if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
      const k = cam.current;
      if (!k.z || k.auto) k.z = fit();
      const wh = worldHeight(g.branches[g.active].floors.length);
      const viewW = box.width / k.z, viewH = box.height / k.z;
      if (k.y < 0) k.y = floorY(1, g.branches[g.active].floors.length) + 150;
      if (k.targetY !== null) {
        k.y += (k.targetY - k.y) * Math.min(1, dt * 8);
        if (Math.abs(k.targetY - k.y) < 1) k.targetY = null;
      }
      if (k.targetX !== null) {
        k.x += (k.targetX - k.x) * Math.min(1, dt * 8);
        if (Math.abs(k.targetX - k.x) < 1) k.targetX = null;
      }
      const pad = box.width < 640 ? 56 / k.z : 0;
      k.x = viewW >= WORLD_W ? WORLD_W / 2 : Math.max(viewW / 2 - pad, Math.min(WORLD_W - viewW / 2, k.x));
      k.y = viewH >= wh ? wh / 2 : Math.max(viewH / 2, Math.min(wh - viewH / 2, k.y));

      // nút chọn tầng sáng theo tầng đang nằm giữa khung hình
      const n = g.branches[g.active].floors.length;
      let at = 0;
      while (at < n && k.y < floorTop(at, n)) at++;
      setFloorView(at);

      const world = scene.render(g, sel.current);
      const c = cv.getContext('2d')!;
      const s = k.z * dpr;
      // thu nhỏ thì làm mịn để nét viền không bị đứt
      c.imageSmoothingEnabled = s < 1;
      c.imageSmoothingQuality = 'high';
      const [skyTop, skyBottom] = scene.backdrop(g);
      const oy = Math.round(H / 2 - k.y * s);
      c.fillStyle = skyTop;
      c.fillRect(0, 0, W, H);
      c.fillStyle = skyBottom;
      c.fillRect(0, oy + world.height * s - 1, W, H);
      c.drawImage(world, Math.round(W / 2 - k.x * s), Math.round(H / 2 - k.y * s), Math.round(world.width * s), Math.round(world.height * s));
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [scene]);

  useEffect(() => {
    const el = canvas.current!;
    const pointers = new Map<number, { x: number; y: number }>();
    let moved = 0;
    let pinch = 0;
    const down = (e: PointerEvent) => {
      el.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.size === 1) moved = 0;
      pinch = 0;
    };
    const move = (e: PointerEvent) => {
      const p = pointers.get(e.pointerId);
      if (!p) return;
      const dx = e.clientX - p.x, dy = e.clientY - p.y;
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      moved += Math.abs(dx) + Math.abs(dy);
      if (pointers.size === 2) {
        const [a, b] = [...pointers.values()];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (pinch) zoomBy(d / pinch);
        pinch = d;
        return;
      }
      cam.current.targetX = cam.current.targetY = null;
      cam.current.x -= dx / cam.current.z;
      cam.current.y -= dy / cam.current.z;
    };
    const up = (e: PointerEvent) => {
      const had = pointers.delete(e.pointerId);
      if (!had || moved > 6 || pointers.size || e.type === 'pointercancel' || !store.game) return;
      const box = el.getBoundingClientRect();
      const k = cam.current;
      const wx = (e.clientX - box.left - box.width / 2) / k.z + k.x;
      const wy = (e.clientY - box.top - box.height / 2) / k.z + k.y;
      onSelect(scene.hit(store.game, wx, wy));
    };
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      if (e.ctrlKey || e.metaKey) zoomBy(e.deltaY > 0 ? 0.9 : 1.1);
      else {
        cam.current.targetX = cam.current.targetY = null;
        cam.current.y += e.deltaY / cam.current.z;
        cam.current.x += e.deltaX / cam.current.z;
      }
    };
    const key = (e: KeyboardEvent) => {
      const step = 60 / cam.current.z;
      if (e.key === 'ArrowUp') cam.current.y -= step;
      else if (e.key === 'ArrowDown') cam.current.y += step;
      else if (e.key === 'ArrowLeft') cam.current.x -= step;
      else if (e.key === 'ArrowRight') cam.current.x += step;
      else if (e.key === '+' || e.key === '=') zoomBy(1.15);
      else if (e.key === '-') zoomBy(0.87);
      else return;
      cam.current.targetX = cam.current.targetY = null;
      e.preventDefault();
    };
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('wheel', wheel, { passive: false });
    el.addEventListener('keydown', key);
    return () => {
      el.removeEventListener('pointerdown', down);
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', up);
      el.removeEventListener('wheel', wheel);
      el.removeEventListener('keydown', key);
    };
  }, [scene, onSelect, zoomBy]);

  const b = game!.branches[game!.active];
  const warn = vehicleCount(game!, b) > parkingCapacity(b) || trashPct(b) > 0.8 || game!.events.some((e) => ['theft', 'inspect'].includes(e.kind));

  return (
    <div ref={wrap} className="relative min-h-0 min-w-0 flex-1 overflow-hidden">
      <canvas ref={canvas} tabIndex={0} className="absolute inset-0 h-full w-full cursor-grab touch-none" aria-label="Tòa nhà trọ. Kéo để di chuyển, bấm vào phòng hoặc người để xem chi tiết." />
      <nav className="absolute left-2 top-2 flex max-h-[calc(100%-1rem)] flex-col gap-1.5 overflow-y-auto pb-1" aria-label="Chọn tầng">
        {b.floors.map((_, i) => b.floors.length - i).map((f) => (
          <button key={f} className={`btn font-display text-base! ${floorView === f ? 'btn-on' : ''}`} onClick={() => goFloor(f)}>
            <span className="sm:hidden">T{f}</span>
            <span className="hidden sm:inline">Tầng {f}</span>
          </button>
        ))}
        <button className={`btn relative font-display text-base! ${floorView === 0 ? 'btn-on' : ''}`} onClick={() => goFloor(0)}>
          <span className="sm:hidden">G</span>
          <span className="hidden sm:inline">Trệt (G)</span>
          {warn && <span className="absolute -right-1 -top-1 h-3 w-3 border border-ink bg-brick" title="Tầng trệt cần chú ý" />}
        </button>
      </nav>
      <div className="absolute bottom-2 right-2 flex gap-1.5">
        <button className="btn w-8" aria-label="Thu nhỏ" onClick={() => zoomBy(0.8)}>-</button>
        <button className="btn" onClick={() => { cam.current.auto = true; cam.current.z = fit(); }}>Vừa khung</button>
        <button className="btn w-8" aria-label="Phóng to" onClick={() => zoomBy(1.25)}>+</button>
      </div>
    </div>
  );
}
