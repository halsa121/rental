import { ads, economy, findAd, findManager, findSegment, floors, type RoomSize } from '../data';
import type { Session } from '../session';
import { storePauseForVisitors } from '../storage';
import { feltPrice, monthDemand, openRooms, priceInterest, describeHousehold } from '../sim/applicants';
import { monthIndex } from '../sim/clock';
import { findApplicant, type Command } from '../sim/commands';
import { budgetOf, offerBlocker, offerChance, offerCost, roomBlocker, sizeFrom } from '../sim/contracts';
import { closingCash, mergeMonths, totalExpense, totalIncome } from '../sim/ledger';
import { acceptance, fairRent, feltRatio, listedRatio, priceProblem, roomierSize, roundMoney, walkAwayChance } from '../sim/pricing';
import { EXPENSE_LINES, findRoom, INCOME_LINES, roomsOf, type Applicant, type ExpenseLine, type GameState, type IncomeLine, type LedgerMonth, type News, type Prices, type RoomSpot } from '../sim/state';
import { openPanel, type Panel } from './dialogs';
import { el } from './dom';
import { habitList } from './events';
import { formatChange, formatDate, formatMoney, formatMonth, formatPercent } from './format';
import { showProfile } from './profile';
import { button, choices, gauge, personLine, priceFields, rows } from './parts';

type Toast = (message: string) => void;
const property = (session: Session) => session.property;

/** Chạy lệnh; lỗi thì hiện vào ô `error`. */
function attempt(session: Session, command: Command, error: HTMLElement): boolean {
  const result = session.run(command);
  if (!result.ok) error.textContent = result.reason;
  return result.ok;
}
const errorLine = () => el('p', { className: 'error', role: 'alert' });

// ---- Khách hỏi phòng --------------------------------------------------------

export function openApplicants(session: Session, toast: Toast, openAds: () => void): void {
  openPanel(session, 'Khách hỏi phòng', (panel) => applicantList(session, panel, toast, openAds));
}

const SMALLEST = Math.min(...Object.values(floors.roomSizes).map(({ units }) => units));
const wish = ({ minLevel, minUnits }: Applicant): string => (minUnits > SMALLEST ? `Từ ${sizeFrom(minUnits)}, cấp ${minLevel} trở lên` : `Phòng từ cấp ${minLevel}`);

function applicantList(session: Session, panel: Panel, toast: Toast, openAds: () => void): Node[] {
  const { state } = session, { applicants } = property(session), vacant = openRooms(state, property(session)).filter(({ room }) => !room.contract);
  const back = () => panel.show('Khách hỏi phòng', (p) => applicantList(session, p, toast, openAds));
  const pause = el('input', { type: 'checkbox', checked: session.pauseForVisitors });
  pause.addEventListener('change', () => { session.pauseForVisitors = pause.checked; storePauseForVisitors(pause.checked); });
  const footer = el('div', { className: 'footer' },
    el('label', { className: 'check' }, pause, 'Tạm dừng khi có khách hợp với phòng trống'),
    button('Đóng', panel.close),
  );
  // Khách ở được phòng đang trống lên đầu danh sách
  const listed = applicants
    .map((applicant) => { const blockers = vacant.map(({ room }) => roomBlocker(room, applicant)); return { applicant, blockers, suited: blockers.includes(null) }; })
    .sort((a, b) => Number(b.suited) - Number(a.suited));
  const { manager } = property(session), helper = manager?.sign ? [el('p', { className: 'status' }, `${findManager(manager.kindId).name} đang tự mời khách vào phòng hợp nhất. Bạn vẫn có thể tự mời.`)] : [];
  if (applicants.length === 0) {
    return [
      ...helper,
      el('p', {}, vacant.length ? `Chưa có ai tới hỏi. Bạn còn ${vacant.length} phòng trống, hãy đăng quảng cáo để có thêm khách.` : 'Chưa có ai tới hỏi, và các phòng đều đang có người ở.'),
      ...(vacant.length ? [el('div', { className: 'row' }, button('Đăng quảng cáo', () => { panel.close(); openAds(); }, 'primary'))] : []),
      footer,
    ];
  }
  return [
    ...helper,
    el('p', { className: 'muted' }, vacant.length ? `Còn trống: ${vacant.map(({ number }) => number).join(', ')}.` : 'Không còn phòng trống để mời khách.'),
    ...listed.map(({ applicant, blockers, suited }) => {
      const { people } = applicant, error = errorLine();
      return el('article', { className: 'applicant' },
        el('div', { className: 'people' }, ...people.map((person) => personLine(person, state.week, () => showProfile(session, panel, person.id, back)))),
        rows([
          ['Khách', describeHousehold(applicant)],
          ['Thu nhập', `${formatMoney(people.reduce((sum, p) => sum + p.income, 0))}/tháng`],
          ['Chịu được tối đa', `${formatMoney(budgetOf(people))}/tháng`],
          ['Yêu cầu', `${wish(applicant)}, ký ${applicant.months} tháng`],
          ['Biết tới từ', findAd(applicant.channelId).name],
          ['Còn chờ', `${applicant.leaveWeek - state.week} tuần`],
        ]),
        ...(vacant.length && !suited ? [el('p', { className: 'warn' }, vacant.length > 1 ? 'Chưa có phòng trống nào hợp với khách này.' : 'Phòng trống không hợp với khách này.', ` ${blockers[0]}`)] : []),
        error,
        el('div', { className: 'row' },
          button('Để khách đi', () => { if (attempt(session, { type: 'dismissApplicant', applicantId: applicant.id }, error)) panel.refresh(); }),
          el('button', { type: 'button', className: 'primary', disabled: !suited, onclick: () => panel.show(`Mời ${people[0]!.name}`, () => offerForm(session, panel, applicant, toast, back)) }, 'Mời ký hợp đồng'),
        ),
      );
    }),
    footer,
  ];
}

function offerForm(session: Session, panel: Panel, applicant: Applicant, toast: Toast, back: () => void): Node[] {
  const { state } = session;
  const vacant = roomsOf(property(session)).filter(({ room }) => !roomBlocker(room, applicant));
  // Chọn sẵn phòng hợp nhất: ở được, và khách dễ gật đầu nhất
  const standard = { months: applicant.months, depositMonths: 1 };
  const odds = (spot: (typeof vacant)[number]) => (offerBlocker(spot.room, applicant, spot.room.listed) ? -1 : offerChance(spot, applicant, { ...standard, prices: spot.room.listed }));
  let spot = vacant.reduce((best, next) => (odds(next) > odds(best) ? next : best));
  let { months, depositMonths } = standard;
  const summary = el('div', { className: 'summary' }), error = errorLine(), holder = el('div', {});
  const send = button('Đưa hợp đồng', () => submit(), 'primary');
  let fields = priceFields(spot.room.listed, update);

  function update(): void {
    const prices = fields.value();
    error.textContent = '';
    const problem = priceProblem(prices) ?? offerBlocker(spot.room, applicant, prices);
    send.disabled = problem !== null;
    if (problem) return summary.replaceChildren(el('p', { className: 'warn' }, problem));
    const chance = offerChance(spot, applicant, { prices, months, depositMonths }), walks = applicant.offersLeft > 1 ? walkAwayChance(feltPrice(spot, applicant, prices)) : 0;
    summary.replaceChildren(
      rows([
        ['Khách tốn mỗi tháng', `Khoảng ${formatMoney(offerCost(spot.room, prices, applicant.people))}`],
        ['Chịu được tối đa', formatMoney(budgetOf(applicant.people))],
        ['Tiền cọc', formatMoney(prices.rent * depositMonths)],
        ['Khả năng nhận lời', gauge(chance * 100, formatPercent(chance), 60, 40)],
        ['Còn mời được', `${applicant.offersLeft} lần`],
      ]),
      ...(walks > 0 ? [el('p', { className: 'warn' }, `Giá đang đắt. Nếu từ chối, ${formatPercent(walks)} khách sẽ bỏ đi luôn.`)] : []),
    );
  }
  function pickRoom(next: typeof spot): void {
    spot = next;
    fields = priceFields(spot.room.listed, update);
    holder.replaceChildren(fields.node);
    update();
  }
  function submit(): void {
    const { number } = spot;
    const result = session.run({ type: 'offerContract', applicantId: applicant.id, roomId: spot.room.id, offer: { prices: fields.value(), months, depositMonths } });
    if (!result.ok) { error.textContent = result.reason; return; }
    if (result.refusal === undefined) {
      toast(`${applicant.people[0]!.name} đã ký thuê phòng ${number}.`);
      if (property(session).applicants.length && roomsOf(property(session)).some(({ room }) => !room.contract)) back();
      else panel.close();
    } else if (findApplicant(state, applicant.id)) {
      update();
      error.textContent = result.refusal;
    } else {
      toast(result.refusal);
      back();
    }
  }
  pickRoom(spot);
  return [
    el('p', { className: 'muted' }, `${describeHousehold(applicant)}. Muốn ${wish(applicant).toLowerCase()}, ký ${applicant.months} tháng.`),
    choices('Phòng', vacant.map((v) => [v, `${v.number} (${floors.roomSizes[v.room.size].name.toLowerCase()}, cấp ${v.room.level})`] as const), spot, pickRoom),
    el('div', { className: 'fields' },
      choices('Thời hạn', economy.contract.termMonths.map((m) => [m, `${m} tháng`] as const), months, (m) => { months = m; update(); }),
      choices('Tiền cọc', economy.contract.depositMonths.map((m) => [m, m === 0 ? 'Không cọc' : `${m} tháng`] as const), depositMonths, (m) => { depositMonths = m; update(); }),
    ),
    holder,
    summary,
    error,
    el('div', { className: 'row' }, button('Quay lại', back), send),
  ];
}

// ---- Đặt giá ----------------------------------------------------------------

export function priceVerdict(ratio: number): string {
  return ratio < 0.85 ? 'Rất rẻ' : ratio < 0.96 ? 'Rẻ hơn mặt bằng' : ratio <= 1.04 ? 'Đúng mặt bằng' : ratio <= 1.12 ? 'Hơi cao' : ratio <= 1.3 ? 'Cao' : 'Quá cao';
}

/** Mặt bằng tiền thuê của từng hạng phòng, và phòng của mình đang để giá bao nhiêu. */
function sizeTable(spot: RoomSpot): HTMLElement {
  const { room, property: place } = spot, money = (value: number) => formatMoney(roundMoney(value, 10_000));
  return el('table', { className: 'ledger sizes' },
    el('thead', {}, el('tr', {}, el('th', {}, 'Hạng phòng'), el('td', {}, `Mặt bằng cấp ${room.level}`), el('td', {}, 'Phòng của bạn'))),
    el('tbody', {}, ...(Object.keys(floors.roomSizes) as RoomSize[]).sort((a, b) => floors.roomSizes[a].units - floors.roomSizes[b].units).map((size) => {
      const rents = roomsOf(place).filter((other) => other.room.size === size).map((other) => other.room.listed.rent), low = Math.min(...rents), high = Math.max(...rents);
      return el('tr', { className: size === room.size ? 'total' : '' },
        el('th', { scope: 'row' }, floors.roomSizes[size].name),
        el('td', {}, money(fairRent(spot, { size, level: room.level }))),
        el('td', {}, rents.length ? `${rents.length} phòng, ${low === high ? money(low) : `${money(low)} - ${money(high)}`}` : 'Chưa có'),
      );
    })),
  );
}

export function openPrices(session: Session, roomId: number, toast: Toast): void {
  const spot = findRoom(session.state, roomId);
  if (!spot) return;
  const { room, number } = spot, sizeName = floors.roomSizes[room.size].name;
  openPanel(session, `Giá niêm yết phòng ${number}`, (panel) => {
    const summary = el('div', { className: 'summary' }), error = errorLine();
    const fair = roundMoney(fairRent(spot, room), 10_000);
    const fields = priceFields(room.listed, update);
    const save = (scope: 'room' | 'size' | 'all') => {
      if (!attempt(session, { type: 'setPrices', roomId, prices: fields.value(), scope }, error)) return;
      toast(`Đã đổi giá niêm yết ${{ room: `phòng ${number}`, size: `mọi ${sizeName.toLowerCase()}`, all: 'mọi phòng' }[scope]}.`);
      panel.close();
    };
    const buttons = [button('Mọi phòng', () => save('all')), button(`Mọi ${sizeName.toLowerCase()}`, () => save('size')), button(`Chỉ phòng ${number}`, () => save('room'), 'primary')];
    function update(): void {
      const prices: Prices = fields.value(), problem = priceProblem(prices);
      error.textContent = '';
      for (const b of buttons) b.disabled = problem !== null;
      if (problem) return summary.replaceChildren(el('p', { className: 'warn' }, problem));
      const ratio = listedRatio(spot!, room, prices), chance = acceptance(feltRatio(spot!.property, room.size, ratio)), better = roomierSize(spot!, room, prices.rent), walks = walkAwayChance(feltRatio(spot!.property, room.size, ratio));
      summary.replaceChildren(rows([
        [`Mặt bằng ${sizeName.toLowerCase()}, cấp ${room.level}`, `${formatMoney(fair)}/tháng`],
        ['Mức giá này', `${priceVerdict(ratio)}, bằng ${formatPercent(ratio)} mặt bằng`],
        ['Khách nhận lời', gauge(chance * 100, `Khoảng ${formatPercent(chance)}`, 60, 40)],
      ]),
      ...(better ? [el('p', { className: 'warn' }, `Giá này thuê được ${floors.roomSizes[better].name} ở chỗ khác.`)] : []),
      ...(walks > 0 ? [el('p', { className: 'warn' }, `Mỗi tuần khoảng ${formatPercent(walks)} khách đang chờ sẽ chê đắt và bỏ đi.`)] : []));
    }
    update();
    return [
      el('p', { className: 'muted' }, room.contract ? 'Hợp đồng đang chạy giữ giá cũ. Giá mới dùng khi gia hạn hoặc ký khách khác.' : 'Giá này đưa ra cho khách tới hỏi phòng.'),
      fields.node,
      summary,
      error,
      el('div', { className: 'row' }, button('Đóng', panel.close), ...buttons),
      el('h3', {}, 'Tiền thuê từng hạng phòng'),
      sizeTable(spot),
      el('p', { className: 'muted' }, 'Đổi giá nhiều phòng một lúc thì điện, nước, dịch vụ giống nhau, còn tiền thuê vẫn khác nhau: cao hay thấp hơn mặt bằng của từng phòng cùng một mức.'),
    ];
  });
}

// ---- Quảng cáo --------------------------------------------------------------

export function openAds(session: Session): void {
  openPanel(session, 'Quảng cáo tìm khách', (panel) => {
    const { state } = session, place = property(session), demand = monthDemand(place, state.week), interest = priceInterest(state, place);
    const pull = demand * (0.5 + place.reputation / 100) * interest;
    const open = openRooms(state, place).length;
    const demandWord = demand >= 1.3 ? 'Rất cao, đang mùa tìm trọ' : demand >= 1.05 ? 'Cao' : demand >= 0.9 ? 'Bình thường' : 'Thấp, ít người tìm trọ';
    return [
      rows([
        ['Nhu cầu tháng này', demandWord],
        ['Danh tiếng khu trọ', gauge(place.reputation, `${Math.round(place.reputation)}/100`, 60, 40)],
        ['Phòng đang trống', open ? String(open) : 'Không có, đăng tin lúc này ít người hỏi'],
      ]),
      ...(open && interest < 0.75 ? [el('p', { className: 'warn' }, 'Giá niêm yết đang cao nên ít người muốn tới xem.')] : []),
      ...ads.filter((ad) => ad.weeks > 0).map((ad) => {
        const running = place.ads.find((r) => r.channelId === ad.id), error = errorLine();
        const audience = Object.entries(ad.segments).filter(([, weight]) => weight >= 1.1).map(([id]) => findSegment(id).name.toLowerCase());
        const buy = button(`Đăng tin, ${formatMoney(ad.cost)}`, () => { if (attempt(session, { type: 'buyAd', propertyId: place.id, channelId: ad.id }, error)) panel.refresh(); }, 'primary');
        buy.disabled = state.cash < ad.cost;
        return el('article', { className: 'ad' },
          el('h3', {}, ad.name),
          el('p', {}, ad.note),
          rows([
            ['Thời gian', `${ad.weeks} tuần`],
            ['Khách hỏi', `Khoảng ${Math.max(1, Math.round(ad.perWeek * ad.weeks * pull))} người`],
            ['Hợp với', audience.join(', ')],
          ]),
          error,
          running ? el('p', { className: 'status' }, `Đang chạy, còn ${running.endWeek - state.week} tuần`) : buy,
        );
      }),
      el('div', { className: 'row' }, button('Đóng', panel.close)),
    ];
  });
}

// ---- Sổ thu chi -------------------------------------------------------------

const INCOME_NAMES: Record<IncomeLine, string> = {
  rent: 'Tiền thuê phòng', electricity: 'Tiền điện thu khách', water: 'Tiền nước thu khách', service: 'Phí dịch vụ', debtCollected: 'Thu nợ cũ', depositKept: 'Giữ tiền cọc', eventIncome: 'Thu từ sự kiện', amenityIncome: 'Hàng quán, bãi xe', goalReward: 'Thưởng mục tiêu', loan: 'Vay gia đình',
};
const EXPENSE_NAMES: Record<ExpenseLine, string> = {
  landRent: 'Thuê đất', electricityCost: 'Trả tiền điện', waterCost: 'Trả tiền nước', serviceCost: 'Rác, internet, vệ sinh', maintenance: 'Bảo trì phòng', elevator: 'Bảo trì thang máy', building: 'Xây dựng, nâng cấp', ads: 'Quảng cáo', events: 'Sự cố, việc chung', amenities: 'Chi cho tiện ích', managers: 'Trả quản lý', compensation: 'Đền bù hợp đồng', loanRepayment: 'Trả nợ gia đình',
};

export function openLedger(session: Session): void {
  let yearly = false, back = 0;
  openPanel(session, 'Sổ thu chi', (panel) => {
    const { state } = session, { ledger } = state;
    const periods: LedgerMonth[][] = yearly ? groupByYear(ledger) : ledger.map((month) => [month]);
    back = Math.min(back, periods.length - 1);
    const months = periods[periods.length - 1 - back]!, page = mergeMonths(months), profit = totalIncome(page) - totalExpense(page);
    const title = yearly ? `Năm ${Math.floor(page.month / 12) + 1}` : formatMonth(page.month);
    const running = months.at(-1)!.month === monthIndex(state.week);
    const step = (label: string, by: number, disabled: boolean) => el('button', { type: 'button', disabled, onclick: () => { back += by; panel.refresh(); } }, label);
    const line = (name: string, amount: number, className = '') => el('tr', { className }, el('th', { scope: 'row' }, name), el('td', {}, formatMoney(amount)));
    const everyRoom = state.properties.flatMap((place) => roomsOf(place));
    const deposits = everyRoom.reduce((sum, { room }) => sum + (room.contract?.deposit ?? 0), 0);
    const owed = everyRoom.reduce((sum, { room }) => sum + (room.contract?.debt ?? 0), 0);
    return [
      choices('Xem theo', [[false, 'Tháng'], [true, 'Năm']] as const, yearly, (value) => { yearly = value; back = 0; panel.refresh(); }),
      el('div', { className: 'pager' }, step('Trước', 1, back >= periods.length - 1), el('strong', {}, running ? `${title} (đang chạy)` : title), step('Sau', -1, back === 0)),
      el('table', { className: 'ledger' },
        el('tbody', {},
          line('Tiền đầu kỳ', page.opening, 'edge'),
          ...INCOME_LINES.filter((id) => page.income[id]).map((id) => line(INCOME_NAMES[id], page.income[id]!)),
          line('Tổng thu', totalIncome(page), 'total'),
          ...EXPENSE_LINES.filter((id) => page.expense[id]).map((id) => line(EXPENSE_NAMES[id], page.expense[id]!)),
          line('Tổng chi', totalExpense(page), 'total'),
          el('tr', { className: `total ${profit < 0 ? 'loss' : 'gain'}` }, el('th', { scope: 'row' }, profit < 0 ? 'Lỗ' : 'Lãi'), el('td', {}, formatChange(profit))),
          line(running ? 'Tiền hiện có' : 'Tiền cuối kỳ', closingCash({ ...page, opening: page.opening }), 'edge'),
        ),
      ),
      ...shareTable(state, page),
      ...(running ? [el('p', { className: 'muted' }, 'Tiền thuê, điện nước và các chi phí chốt vào cuối tuần 4 mỗi tháng.')] : []),
      el('p', { className: 'muted' }, `Tiền cọc đang giữ hộ khách: ${formatMoney(deposits)}. Khách đang nợ: ${formatMoney(owed)}. Hai khoản này không nằm trong tiền mặt.`),
      el('div', { className: 'row' }, button('Đóng', panel.close)),
    ];
  });
}

/** Thu chi của từng khu trọ trong kỳ, khi có từ hai khu. */
function shareTable(state: GameState, page: LedgerMonth): Node[] {
  if (state.properties.length < 2) return [];
  return [
    el('h3', {}, 'Theo khu trọ'),
    el('table', { className: 'ledger' },
      el('thead', {}, el('tr', {}, ...['Khu trọ', 'Thu', 'Chi', 'Lãi'].map((name, i) => el(i ? 'td' : 'th', {}, name)))),
      el('tbody', {}, ...state.properties.map(({ id, name }) => {
        const { income, expense } = page.shares[id] ?? { income: 0, expense: 0 };
        return el('tr', {}, el('th', { scope: 'row' }, name), el('td', {}, formatMoney(income)), el('td', {}, formatMoney(expense)), el('td', { className: income < expense ? 'loss' : 'gain' }, formatChange(income - expense)));
      })),
    ),
  ];
}

function groupByYear(ledger: readonly LedgerMonth[]): LedgerMonth[][] {
  const years: LedgerMonth[][] = [];
  for (const month of ledger) {
    const last = years.at(-1);
    if (last && Math.floor(last[0]!.month / 12) === Math.floor(month.month / 12)) last.push(month);
    else years.push([month]);
  }
  return years;
}

/** Tên khu trọ có tin này; null khi chỉ có một khu hoặc là chuyện chung. */
export function placeName(state: GameState, { propertyId }: Pick<News, 'propertyId'>): string | null {
  return state.properties.length > 1 ? state.properties.find(({ id }) => id === propertyId)?.name ?? null : null;
}

// ---- Tin tức ----------------------------------------------------------------

export function openNews(session: Session): void {
  openPanel(session, 'Tin trong xóm', (panel) => {
    const { news } = session.state;
    return [
      news.length
        ? el('ul', { className: 'news' }, ...news.toReversed().map((item) => el('li', { className: item.tone }, el('span', { className: 'muted' }, [formatDate(item.week), placeName(session.state, item)].filter(Boolean).join(', ')), item.text)))
        : el('p', {}, 'Chưa có tin nào. Bấm x1 để thời gian chạy.'),
      ...habitList(session, panel),
      el('div', { className: 'row' }, button('Đóng', panel.close)),
    ];
  });
}
