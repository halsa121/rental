import { describe, expect, it, vi } from 'vitest';
import { Session } from '../src/session';
import { newGame } from '../src/sim/state';

const create = () => {
  const session = new Session(newGame({ seed: 1, regionId: 'tp-hcm', areaId: 'lang-dai-hoc-thu-duc' }));
  session.pauseForVisitors = false;
  return session;
};
const play = (s: Session, ms: number) => {
  for (let t = 0; t < ms; t += 20) s.update(20);
};

describe('phiên chơi', () => {
  it('một tuần là 6 giây ở x1, nhanh gấp 4 ở x4', () => {
    const s = create();
    play(s, 60_000);
    expect(s.state.week).toBe(0);
    s.setSpeed(1);
    play(s, 6_000);
    expect(s.state.week).toBe(1);
    s.setSpeed(4);
    play(s, 6_000);
    expect(s.state.week).toBe(5);
  });

  it('tab bị treo lâu không làm game nhảy cóc', () => {
    const s = create();
    s.setSpeed(4);
    s.update(3_600_000);
    expect(s.state.week).toBe(0);
  });

  it('dừng rồi chạy lại giữ tốc độ cũ', () => {
    const s = create();
    s.setSpeed(2);
    s.togglePause();
    expect(s.speed).toBe(0);
    s.togglePause();
    expect(s.speed).toBe(2);
    expect(() => s.setSpeed(3)).toThrow();
  });

  it('chỉ báo thay đổi khi lệnh thành công', () => {
    const s = create();
    const listener = vi.fn();
    s.onChange(listener);
    s.run({ type: 'renameProperty', propertyId: 999, name: 'A' });
    expect(listener).not.toHaveBeenCalled();
    s.run({ type: 'renameProperty', propertyId: s.state.properties[0]!.id, name: 'A' });
    expect(listener).toHaveBeenCalledOnce();
  });

  it('có khách tới hỏi phòng thì dừng, tắt lựa chọn đó thì chạy tiếp', () => {
    const weeksUntilStop = (pause: boolean) => {
      const s = create(), news = vi.fn();
      s.pauseForVisitors = pause;
      s.onNews(news);
      s.setSpeed(4);
      for (let ms = 0; ms < 60_000 && s.speed; ms += 20) s.update(20);
      expect(news).toHaveBeenCalled();
      return { week: s.state.week, speed: s.speed, waiting: s.state.properties[0]!.applicants.length };
    };
    expect(weeksUntilStop(false)).toMatchObject({ week: 40, speed: 4 });
    const stopped = weeksUntilStop(true);
    expect(stopped.week).toBeLessThan(40);
    expect(stopped).toMatchObject({ speed: 0 });
    expect(stopped.waiting).toBeGreaterThan(0);
  });

  it('phá sản rồi thì không chạy tiếp, trừ khi chọn chơi tự do', () => {
    const s = create();
    s.state.finance.status = 'bankrupt';
    s.setSpeed(4);
    expect(s.speed).toBe(0);
    expect(s.run({ type: 'takeFamilyLoan' }).ok).toBe(false);
    expect(s.run({ type: 'continueFree' }).ok).toBe(true);
    s.setSpeed(4);
    expect(s.speed).toBe(4);
  });
});
