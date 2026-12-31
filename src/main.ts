import '@fontsource/be-vietnam-pro/400.css';
import '@fontsource/be-vietnam-pro/600.css';
import '@fontsource/vt323/400.css';
import './ui/style.css';
import Phaser from 'phaser';
import { IS_ARTIFACT, loadManifest, PIXEL_FONT } from './game/assets';
import { WorldScene } from './game/WorldScene';
import { withDebugTower } from './debug';
import { Session, type Speed } from './session';
import { dateOf, monthIndex } from './sim/clock';
import { MAX_NAME_LENGTH, nameProblem, type Command } from './sim/commands';
import { fromJson, toJson } from './sim/save';
import { closingCash } from './sim/ledger';
import { findRoom, newGame, type GameState, type News } from './sim/state';
import { loadGame, loadGuide, loadPauseForVisitors, loadSound, storeGame, storeSound, type SoundSettings } from './storage';
import { economy, floors, goals, time } from './data';
import { Sound } from './audio/Sound';
import type { EffectName } from './audio/synth';
import { goalNews } from './sim/goals';
import { weatherOf } from './sim/weather';
import { evictionCost } from './sim/contracts';
import { askText, choose, confirm, openMenu } from './ui/dialogs';
import { el } from './ui/dom';
import { formatDate, formatMoney } from './ui/format';
import { openBuild } from './ui/building';
import { openLevelSliders } from './ui/levelSliders';
import { openEvent } from './ui/events';
import { openEstates } from './ui/estates';
import { openGoals } from './ui/goals';
import { Guide } from './ui/guide';
import { Hud } from './ui/Hud';
import { openRegions } from './ui/regions';
import { openPeople, openProfile } from './ui/profile';
import { openInfo } from './ui/info';
import { openSettings } from './ui/settings';
import { openAds, openApplicants, openLedger, openNews, openPrices, placeName } from './ui/panels';

/** Khu vực dễ chơi nhất, hiện làm nền khi người chơi chưa chọn. */
const START_AREA = { regionId: 'tp-hcm', areaId: 'lang-dai-hoc-thu-duc' };
const WELCOME = 'Chúc mừng, bạn đã là chủ khu trọ.';
/** Tiếng của từng lệnh. Lệnh không có ở đây thì chỉ nghe tiếng bấm nút. */
const COMMAND_SOUNDS: Partial<Record<Command['type'], EffectName>> = {
  offerContract: 'sign', buildRoom: 'build', buildFloor: 'build', buildElevator: 'build', buyLot: 'build', openProperty: 'build', buildAmenity: 'build', upgradeRoom: 'upgrade', upgradeLaundry: 'upgrade', takeFamilyLoan: 'coin',
};
const SAVE_FAILED = 'Trình duyệt không cho lưu. Hãy mở menu và chọn "Xuất file lưu" để giữ ván này.';

const freshGame = (place: { regionId: string; areaId: string; name?: string } = START_AREA): GameState => newGame({ ...place, seed: crypto.getRandomValues(new Uint32Array(1))[0]! });

/** Trang claude.ai chặn tải file kiểu thường, phải nhờ trang đó lưu hộ. */
interface ClaudeDownloads { save(file: { filename: string; data: string }): Promise<unknown> }
let claudeDownloads: ClaudeDownloads | null = null;
if (IS_ARTIFACT) {
  const { claude } = window as { claude?: { use(name: string): Promise<unknown> } };
  claude?.use('downloads').then((api) => { claudeDownloads = api as ClaudeDownloads | null; }, () => undefined);
}

function showLoading(text: string, share: number): void {
  const box = document.getElementById('loading');
  if (box) box.textContent = `${text}… ${Math.round(share * 100)}%`;
}

async function start(): Promise<void> {
  const [manifest] = await Promise.all([
    loadManifest((share) => showLoading('Đang chở đồ tới', share)),
    // Canvas chỉ dùng được font đã tải xong, kể cả phần chữ có dấu
    document.fonts.load(`16px ${PIXEL_FONT}`, 'Khu trọ của tôi ướ'),
  ]);

  const loaded = loadGame();
  const session = new Session(loaded?.ok ? loaded.state : freshGame());
  /** Chưa chọn khu vực cho ván đầu tiên thì chưa lưu gì. */
  let chosen = loaded?.ok ?? false;
  session.pauseForVisitors = loadPauseForVisitors();

  let soundSettings = loadSound();
  const sound = new Sound(soundSettings);
  const setSound = (settings: SoundSettings) => { soundSettings = settings; sound.configure(settings); };

  const hud = new Hud(document.getElementById('ui')!, session, {
    openMenu: showMenu,
    openInfo: () => openInfo(session, guide),
    zoomBy: (step) => scene.stepZoom(step),
    stepProperty,
    setSpeed: changeSpeed,
    openGoals: () => { guide.see('muc-tieu'); openGoals(session); },
    closeCard: () => scene.select(null),
    openEvent: askEvent,
    openApplicants: () => openApplicants(session, toast, () => openAds(session)),
    openAds: () => openAds(session),
    openBuild: () => openBuild(session, build, scene.selectedSide ?? 'giua'),
    build,
    openEstates: showEstates,
    openPeople: () => openPeople(session),
    openProfile: (id) => openProfile(session, id),
    openLedger: () => { guide.see('so'); openLedger(session); },
    openNews: () => openNews(session),
    openPrices: (roomId) => openPrices(session, roomId, toast),
    setRenewal: (roomId, renew) => {
      const result = session.run({ type: 'setRenewal', roomId, renew });
      toast(result.ok ? (renew ? 'Khách sẽ được ở tiếp khi hết hạn.' : 'Sẽ lấy lại phòng khi hết hạn.') : result.reason);
    },
    endContract: askEndContract,
  });
  const toast = (message: string) => hud.toast(message);
  const guide = new Guide(session, (target, mark) => { hud.hint(target); hud.setGuideMark(mark); }, () => hud.toast('Xong phần hướng dẫn. Muốn xem lại thì bấm nút i.', 'good'));
  hud.attachGuide(guide.node);
  guide.render();
  session.onCommand((command, result) => {
    const name = result.ok ? (result.refusal ? 'refuse' : COMMAND_SOUNDS[command.type]) : 'error';
    if (name) sound.play(name);
  });
  document.addEventListener('click', ({ target }) => { if (target instanceof Element && target.closest('button')) sound.play('click'); }, true);
  function build(command: Command): boolean {
    const result = session.run(command);
    if (!result.ok) toast(result.reason);
    else {
      hud.toast(session.state.news.at(-1)!.text, 'good');
      if (command.type === 'buyLot') scene.showFloor(command.side, 1);
      else if (command.type === 'buildAmenity') scene.showAmenity(command.amenityId);
      else if (command.type === 'buildFloor') scene.showFloor(command.side, session.property.buildings.find((b) => b.side === command.side)!.floors.length + 1);
      save();
    }
    return result.ok;
  }
  const scene = new WorldScene(session, manifest, {
    onSelect: (slot) => {
      hud.setSlot(slot);
      if (slot && slot.slotIndex !== 'bay' && session.property.buildings.find((b) => b.side === slot.side)?.floors.find((f) => f.level === slot.floorLevel)?.slots[slot.slotIndex]?.contract) guide.see('phong');
    },
    onZoom: (zoom) => hud.setZoom(zoom),
    onPerson: (id) => openProfile(session, id),
    onLot: (side) => openBuild(session, build, side),
    onAmenity: () => openBuild(session, build, 'tien-ich'),
    onLoading: (share) => showLoading('Đang dọn dẹp khu trọ', share),
    onReady: () => {
      document.getElementById('loading')?.remove();
      const listen = () => sound.setScene({ night: scene.isNight, rain: weatherOf(session.property).rain });
      listen();
      setInterval(listen, 1000);
    },
    onThunder: () => sound.thunder(),
  });
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game',
    pixelArt: true,
    banner: false,
    backgroundColor: '#a3c8dc',
    audio: { noAudio: true },
    input: { keyboard: false },
    scale: { mode: Phaser.Scale.RESIZE, width: '100%', height: '100%' },
    scene,
  });

  // ---- Lưu ------------------------------------------------------------------
  let saveWarned = false;
  const save = (): boolean => {
    if (!chosen) return true;
    const ok = storeGame(session.state);
    if (!ok && !saveWarned) hud.toast(SAVE_FAILED);
    saveWarned = !ok;
    return ok;
  };
  let savedMonth = monthIndex(session.state.week);
  session.onChange(() => {
    const month = monthIndex(session.state.week);
    if (month === savedMonth) return;
    savedMonth = month;
    save();
    const last = session.state.ledger.at(-2);
    if (last && closingCash(last) > last.opening) sound.play('coin');
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });
  window.addEventListener('pagehide', () => save());

  function replaceGame(state: GameState, message: string): void {
    scene.select(null);
    chosen = true;
    session.replaceState(state);
    save();
    hud.toast(message);
    askEvent();
  }

  // ---- Nhiều khu trọ ---------------------------------------------------------
  function visit(propertyId: number): void {
    scene.select(null);
    session.view(propertyId);
  }

  function stepProperty(step: number): void {
    const { properties } = session.state, at = properties.indexOf(session.property);
    visit(properties[(at + step + properties.length) % properties.length]!.id);
  }

  function showEstates(): void {
    openEstates(session, { visit: ({ id }) => visit(id), expand: askExpand, save });
  }

  function askExpand(): void {
    openRegions(session, {
      title: 'Mở khu trọ ở nơi khác',
      lead: `Giá gồm đất, giấy tờ và một tầng có sẵn ${floors.start.rooms} phòng rất nhỏ. Mỗi khu vực mở được một khu trọ, khu sau đắt hơn khu trước. Tiền dùng chung, còn khách, danh tiếng và tiện ích thì riêng.`,
      expand: true,
      name: (area) => `Khu trọ ${area.name}`.slice(0, MAX_NAME_LENGTH),
      start: (regionId, areaId, name) => {
        const result = session.run({ type: 'openProperty', regionId, areaId, name });
        if (!result.ok) return result.reason;
        visit(session.state.properties.at(-1)!.id);
        save();
        toast(`Đã mở ${name.trim()}. Bận quá thì thuê người quản lý trong bảng Khu trọ.`);
        return null;
      },
    });
  }

  /** Chọn nơi bắt đầu ván mới. `forced` là lần đầu mở game, chưa có ván nào để quay về. */
  function askNewGame(forced = false): void {
    openRegions(session, {
      title: forced ? 'Bạn muốn mở khu trọ ở đâu?' : 'Ván mới ở đâu?',
      lead: `Bắt đầu với ${formatMoney(economy.startCash)} và một toà nhà có ${floors.start.rooms} phòng rất nhỏ còn trống. Sau này đủ tiền thì mở thêm khu trọ ở nơi khác.`,
      expand: false,
      forced,
      name: () => 'Khu trọ của tôi',
      start: (regionId, areaId, name) => {
        const problem = nameProblem(name.trim());
        if (problem) return problem;
        replaceGame(freshGame({ regionId, areaId, name: name.trim() }), WELCOME);
        // Lần đầu chơi thì tự chỉ từng bước, đã tắt hoặc đã xong thì thôi
        if (loadGuide() === null) guide.toggle(true);
        return null;
      },
    });
  }

  // ---- Tin tức và tiền bạc ---------------------------------------------------
  const goalTexts = new Set(goals.map(goalNews));
  /** Nhiều tin cùng lúc thì chỉ kêu một tiếng, tin đáng chú ý hơn đứng trước. */
  const NEWS_SOUNDS: readonly (readonly [EffectName, (item: News) => boolean])[] = [
    ['bad', ({ stop }) => stop === 'money'], ['goal', ({ text }) => goalTexts.has(text)], ['alert', ({ stop }) => stop === 'event'],
    ['knock', ({ stop }) => stop === 'visitors'], ['bad', ({ tone }) => tone === 'bad'], ['good', ({ tone }) => tone === 'good'],
  ];
  session.onNews((news) => {
    for (const item of news.filter(({ stop }) => stop !== 'event').slice(-3)) { const place = item.propertyId === session.property.id ? null : placeName(session.state, item); hud.toast(place ? `${place}: ${item.text}` : item.text, goalTexts.has(item.text) ? 'goal' : item.tone); }
    const heard = NEWS_SOUNDS.find(([, test]) => news.some(test));
    if (heard) sound.play(heard[0]);
    if (news.some((item) => item.stop === 'money')) showMoneyTrouble();
    askEvent();
  });

  /** Còn sự kiện chờ quyết định thì hỏi, trừ khi đang có bảng khác. */
  function askEvent(): void {
    if (document.querySelector('dialog[open]')) return;
    openEvent(session, showRoom, save);
  }

  function showRoom(roomId: number): void {
    const spot = findRoom(session.state, roomId);
    if (!spot) return;
    session.view(spot.property.id);
    scene.showRoom({ propertyId: spot.property.id, side: spot.building.side, floorLevel: spot.floor.level, slotIndex: spot.index });
  }

  /** null là bấm phím tạm dừng. Đã phá sản thì hỏi lại muốn làm gì, vì thời gian không chạy nữa. */
  function changeSpeed(speed: Speed | null): void {
    if (session.state.finance.status === 'bankrupt') return showMoneyTrouble();
    if (speed === null) session.togglePause();
    else session.setSpeed(speed);
    // Đặt tốc độ trước rồi mới hỏi, để trả lời xong là chạy đúng tốc độ vừa chọn
    if (speed !== 0) askEvent();
  }

  function showMoneyTrouble(): void {
    const { finance, cash } = session.state, { amount, months } = economy.familyLoan;
    if (document.querySelector('dialog[open]')) return;
    if (finance.status === 'bankrupt') {
      choose('Khu trọ đã phá sản', `Bạn trụ được tới ${formatDate(session.state.week).toLowerCase()} và đang nợ ${formatMoney(-cash)}. Thường là do phòng trống quá lâu: thử đặt giá gần mặt bằng hơn và quảng cáo sớm hơn.`, [
        { label: 'Bắt đầu ván mới', run: () => askNewGame() },
        { label: 'Chơi tiếp, không tính thua', run: () => { session.run({ type: 'continueFree' }); save(); } },
        { label: 'Nhập file lưu', run: importFile },
        { label: 'Xem sổ thu chi', run: () => openLedger(session) },
      ]);
    } else if (cash < 0) {
      const left = economy.bankruptcy.negativeMonths - finance.negativeMonths;
      choose('Hết tiền', `Bạn đang âm ${formatMoney(-cash)}. Còn ${left} tháng để có tiền dương trở lại, nếu không khu trọ sẽ phá sản.`, [
        ...(finance.loanUsed ? [] : [{
          label: `Vay gia đình ${formatMoney(amount)}`,
          run: () => { const r = session.run({ type: 'takeFamilyLoan' }); toast(r.ok ? `Đã vay. Mỗi tháng trả ${formatMoney(amount / months)} trong ${months} tháng, không lãi.` : r.reason); save(); },
        }]),
        { label: 'Tự xoay xở', run: () => undefined },
        { label: 'Xem sổ thu chi', run: () => openLedger(session) },
      ]);
    }
  }

  function askEndContract(roomId: number): void {
    const spot = findRoom(session.state, roomId), contract = spot?.room.contract;
    if (!spot || !contract) return;
    const cost = evictionCost(contract);
    session.setSpeed(0);
    confirm(`Chấm dứt hợp đồng phòng ${spot.number}?`,
      cost ? `Hợp đồng chưa hết hạn nên bạn phải đền ${formatMoney(cost)} và trả lại tiền cọc. Khách dọn đi ngay.` : 'Khách nợ quá lâu nên bạn không phải đền. Tiền cọc sẽ trừ vào nợ, khách dọn đi ngay.',
      cost ? 'Đền tiền và lấy phòng' : 'Lấy lại phòng',
      () => { const r = session.run({ type: 'endContract', roomId }); toast(r.ok ? `Phòng ${spot.number} đã trống.` : r.reason); }, 'Giữ hợp đồng');
  }

  // ---- Menu -----------------------------------------------------------------
  function showMenu(): void {
    session.setSpeed(0);
    openMenu('Menu', `Game tự lưu mỗi tháng và khi bạn rời trang. Mã ván: ${session.state.seed}`, [
      { label: 'Âm thanh, cài đặt', run: () => openSettings(session, { sound: soundSettings, setSound }) },
      { label: 'Lưu ngay', run: () => { if (save()) hud.toast('Đã lưu ván chơi.'); } },
      { label: 'Đổi tên khu trọ', run: rename },
      ...(IS_ARTIFACT && !claudeDownloads ? [] : [{ label: 'Xuất file lưu', run: exportFile }]),
      { label: 'Nhập file lưu', run: importFile },
      {
        label: 'Bắt đầu ván mới',
        run: () => confirm('Bắt đầu ván mới?', `Ván đang chơi (${formatDate(session.state.week)}) sẽ bị xoá khi bạn chọn xong khu vực. Muốn giữ lại thì xuất file lưu trước.`,
          'Chọn khu vực mới', () => askNewGame()),
      },
      ...(import.meta.env.DEV
        ? [{
            label: 'Gỡ lỗi: dựng 3 toà 6 tầng',
            run: () => confirm('Dựng 3 toà 6 tầng để kiểm tra?', 'Khu trọ đang chơi sẽ được thay bằng ba toà nhà đủ 6 kiểu sàn. Muốn giữ ván này thì xuất file lưu trước.',
              'Dựng toà nhà', () => replaceGame(withDebugTower(session.state, 3), 'Đã dựng 3 toà 6 tầng.')),
          }, { label: 'Gỡ lỗi: kéo cấp phòng 1 đến 10', run: () => openLevelSliders(document.getElementById('ui')!, session) }]
        : []),
    ]);
  }

  function rename(): void {
    const { property } = session;
    askText('Đổi tên khu trọ', 'Tên trên cổng', property.name, 'Đổi tên', (name) => {
      const result = session.run({ type: 'renameProperty', propertyId: property.id, name });
      if (!result.ok) return result.reason;
      save();
      return null;
    });
  }

  function exportFile(): void {
    const { year, month } = dateOf(session.state.week);
    const filename = `khu-tro-nam${year}-thang${month}.json`, data = toJson(session.state);
    if (claudeDownloads) return void claudeDownloads.save({ filename, data }).then(() => hud.toast('Đã xuất file lưu.'), () => hud.toast('Chưa xuất được file lưu.'));
    const url = URL.createObjectURL(new Blob([data], { type: 'application/json' }));
    el('a', { href: url, download: filename }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    hud.toast('Đã xuất file lưu.');
  }

  function importFile(): void {
    const input = el('input', { type: 'file', accept: '.json,application/json' });
    input.addEventListener('change', async () => {
      const file = input.files?.[0];
      if (!file) return;
      const result = fromJson(await file.text());
      if (!result.ok) return hud.toast(result.reason);
      confirm('Thay ván đang chơi?', `Ván hiện tại (${formatDate(session.state.week)}) sẽ được thay bằng ván trong file (${formatDate(result.state.week)}).`,
        'Thay bằng file', () => replaceGame(result.state, 'Đã nhập ván chơi.'));
    });
    input.click();
  }

  // ---- Phím tắt -------------------------------------------------------------
  window.addEventListener('keydown', (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey || event.repeat || document.querySelector('dialog[open]')) return;
    const speed = time.speeds[Number(event.key) - 1];
    if (event.key === ' ') {
      event.preventDefault(); // không để phím cách bấm nhầm nút đang được chọn
      changeSpeed(null);
    } else if (speed !== undefined) changeSpeed(speed);
    else if (event.key === '+' || event.key === '=') scene.stepZoom(1);
    else if (event.key === '-') scene.stepZoom(-1);
    else if (event.key.toLowerCase() === 'm') {
      setSound({ ...soundSettings, muted: !soundSettings.muted });
      storeSound(soundSettings);
      toast(soundSettings.muted ? 'Đã tắt tiếng.' : 'Đã bật tiếng.');
    } else if (event.key === 'Escape') scene.select(null);
  });

  if (loaded && !loaded.ok) hud.toast(`Không mở được ván cũ, hãy bắt đầu ván mới. ${loaded.reason}`);
  else if (loaded) hud.toast('Đã mở lại ván chơi. Bấm phím cách để chạy tiếp.');
  if (!chosen) askNewGame(true);
  if (session.state.finance.status === 'bankrupt') showMoneyTrouble();
  askEvent();

  if (import.meta.env.DEV) Object.assign(window, { khuTro: { session, scene, game } });
}

start().catch((error: unknown) => {
  console.error(error);
  document.getElementById('loading')?.remove();
  document.getElementById('ui')!.append(
    el('div', { className: 'card panel', role: 'alert' }, 'Không mở được game. Hãy tải lại trang để thử lần nữa.'),
  );
});
