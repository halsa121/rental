import { amenities, findAd, findAmenity, findArea, findManager } from '../data';
import { dismiss, monthDemand } from './applicants';
import { offerBlocker, offerChance, sign } from './contracts';
import { book } from './ledger';
import { roundMoney } from './pricing';
import { chance } from './rng';
import { roomsOf, type GameState, type Property } from './state';

// ---- Tiện ích ---------------------------------------------------------------

export interface AmenityMonth {
  income: number;
  upkeep: number;
}

/** Thu chi mỗi tháng của một tiện ích ở cấp này, với số người đang ở. */
export function amenityMonth(property: Property, id: string, level: number, week: number): AmenityMonth {
  const { near, levels } = findAmenity(id), { perPerson, passers, upkeep } = levels[level - 1]!;
  const people = roomsOf(property).reduce((sum, { room }) => sum + (room.contract?.tenantIds.length ?? 0), 0);
  const around = findArea(property.regionId, property.areaId).area.nearby.reduce((product, place) => product * (near[place] ?? 1), 1);
  // Khu đông người thuê trọ thì hàng quán cũng đông, nhưng chênh lệch nhỏ hơn
  const crowd = (1 + monthDemand(property, week)) / 2;
  return { income: roundMoney(people * perPerson + passers * around * crowd), upkeep };
}

/** Cuối tháng: tiền hàng quán, trả công quản lý. */
export function payStaff(state: GameState, property: Property): void {
  for (const { id } of amenities) {
    const level = property.amenities[id];
    if (!level) continue;
    const { income, upkeep } = amenityMonth(property, id, level, state.week);
    book(state, property, 'amenityIncome', income);
    book(state, property, 'amenities', upkeep);
  }
  book(state, property, 'managers', managerPay(property));
}

/** Tiền trả quản lý mỗi tháng. */
export function managerPay(property: Property, kindId = property.manager?.kindId): number {
  if (!kindId) return 0;
  const { wage, revenueShare } = findManager(kindId);
  const rent = roomsOf(property).reduce((sum, { room }) => sum + (room.contract?.prices.rent ?? 0), 0);
  return roundMoney(wage + rent * revenueShare);
}

// ---- Việc hằng tuần của quản lý ----------------------------------------------

/** Mời khách vào phòng hợp nhất theo giá niêm yết, và đăng tin khi còn phòng trống. */
export function manage(state: GameState, property: Property): void {
  const { manager } = property;
  if (!manager) return;
  const { perWeek, charm } = findManager(manager.kindId);
  if (manager.sign) {
    let left = perWeek;
    for (const applicant of [...property.applicants]) {
      if (left === 0) break;
      const best = roomsOf(property)
        .filter(({ room }) => offerBlocker(room, applicant, room.listed) === null)
        .map((spot) => { const offer = { prices: spot.room.listed, months: applicant.months, depositMonths: 1 }; return { spot, offer, odds: offerChance(spot, applicant, offer, charm) }; })
        .sort((a, b) => b.odds - a.odds)[0];
      if (!best) continue;
      left -= 1;
      if (chance(state.rng, 'applicants', best.odds)) sign(state, best.spot, applicant, best.offer);
      else if (--applicant.offersLeft === 0) dismiss(state, property, applicant);
    }
  }
  const { adId } = manager, vacant = roomsOf(property).some(({ room }) => !room.contract);
  if (adId !== null && vacant && property.ads.length === 0 && property.applicants.length < 3 && state.cash >= findAd(adId).cost) {
    book(state, property, 'ads', findAd(adId).cost);
    property.ads.push({ channelId: adId, endWeek: state.week + findAd(adId).weeks, visits: 0 });
  }
}
