import { findArea, seasons, type Season, type Weather, type WeatherId } from '../data';
import { dateOf } from './clock';
import { chance, pickWeighted } from './rng';
import { addNews, type GameState, type Property } from './state';

const climateOf = (property: Property) => findArea(property.regionId, property.areaId).region.climate;

export function seasonOf(property: Property, week: number): Season {
  const { month } = dateOf(week);
  return seasons.climates[climateOf(property)].find(({ months }) => months.includes(month))!;
}

export const weatherOf = (property: Property): Weather => seasons.weathers[property.weather];

/** Thời tiết của tuần mới. Hay kéo dài qua vài tuần, trừ bão. */
export function changeWeather(state: GameState, property: Property): void {
  const season = seasonOf(property, state.week), { weathers } = season;
  if (state.week > 0 && season !== seasonOf(property, state.week - 1)) addNews(state, property, 'plain', season.news);
  if (property.weather !== 'bao' && weathers[property.weather] && chance(state.rng, 'weather', seasons.keep)) return;
  property.weather = pickWeighted(state.rng, 'weather', Object.entries(weathers) as [WeatherId, number][])!;
}

/** Những tuần quanh Tết: sân bày cây hoa, khách về quê. */
export function isTet(week: number): boolean {
  const { weekOfYear } = dateOf(week), [from, to] = seasons.tet.weeks;
  return weekOfYear >= from && weekOfYear <= to;
}
