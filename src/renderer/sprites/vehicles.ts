import type { VehicleKind } from '../../engine/types';
import { INK, mix, R, sprite } from '../pixel';
import { STEEL } from './furniture';

export const BIKE_COLORS = ['#A83E46', '#3B5278', '#EDE8DF', '#9CA4B0', '#4F7F7A', '#C98A3A'];
const TIRE = '#36394A';

/** Xe đỗ quay đầu vào tường, nhìn từ sau. */
export const parkedVehicle = (k: VehicleKind, c: number): HTMLCanvasElement =>
  sprite(`pv${k}${c}`, 14, 34, (p) => {
    const m = R(BIKE_COLORS[c % 6]);
    if (k === 'bicycle') {
      p.r(6, 4, 2, 27, TIRE).r(6, 6, 1, 23, '#5A5E72').r(1, 6, 12, 2, STEEL[2]).r(1, 5, 2, 2, INK).r(11, 5, 2, 2, INK).r(5, 12, 4, 4, INK).r(5, 17, 4, 6, m[1]).r(4, 20, 6, 1, STEEL[1]).r(5, 8, 4, 4, m[0]);
      return;
    }
    p.r(0, 5, 14, 2, TIRE).r(0, 4, 3, 2, INK).r(11, 4, 3, 2, INK).r(1, 1, 2, 3, STEEL[1]).r(11, 1, 2, 3, STEEL[1]);
    p.r(4, 3, 6, 7, m[1]).r(4, 3, 6, 1, m[0]).r(5, 10, 4, 4, m[2]);
    p.r(3, 13, 8, 9, '#3C3A46').r(4, 13, 6, 1, '#5D5A68').frame(2, 12, 10, 11, INK);
    p.r(2, 22, 10, 6, m[1]).r(2, 22, 10, 1, m[0]).r(11, 23, 1, 5, m[2]).frame(1, 21, 12, 8, m[3]);
    p.r(5, 23, 4, 2, '#E84A43').r(4, 26, 6, 2, '#EDE8DF');
    p.r(5, 29, 4, 4, TIRE).r(5, 29, 1, 4, '#5A5E72');
    if (k === 'ebike') p.r(5, 15, 4, 3, '#74B570').p(6, 14, '#74B570');
    if (k === 'motorbike') p.r(11, 27, 2, 4, STEEL[1]);
  });

/** Xe nhìn ngang, quay đầu sang phải. frame làm bánh xe quay. */
export const sideVehicle = (k: VehicleKind | 'garbage', c: number, frame = 0): HTMLCanvasElement =>
  sprite(`sv${k}${c}${frame % 2}`, 48, 34, (p) => {
    const m = R(BIKE_COLORS[c % 6]);
    const wheel = (x: number, y: number, r: number) => {
      p.oval(x, y, r, r, TIRE).oval(x, y, r - 2, r - 2, '#B9BEC8');
      if (frame % 2) p.r(x - r + 2, y, r * 2 - 4, 1, TIRE);
      else p.r(x, y - r + 2, 1, r * 2 - 4, TIRE);
    };
    if (k === 'bicycle') {
      wheel(12, 25, 7);
      wheel(35, 25, 7);
      p.line(12, 25, 21, 25, m[1]).line(21, 25, 18, 13, m[1]).line(21, 25, 32, 14, m[1]).line(18, 15, 32, 14, m[1]).line(12, 25, 18, 14, m[1]).line(35, 25, 31, 10, m[2]).r(15, 11, 7, 2, INK).r(29, 8, 6, 2, INK);
      return;
    }
    wheel(10, 26, 6);
    wheel(38, 26, 6);
    if (k === 'motorbike') {
      p.r(13, 14, 14, 4, '#3C3A46').r(12, 13, 10, 2, INK).r(11, 18, 17, 6, m[1]).r(11, 18, 17, 1, m[0]).r(13, 23, 14, 3, STEEL[2]).r(26, 17, 6, 5, m[1]).r(31, 11, 4, 12, m[1]).r(31, 11, 1, 12, m[0]).line(35, 20, 38, 26, STEEL[1]).r(6, 17, 7, 3, m[2]).r(33, 8, 4, 4, m[2]).r(29, 7, 6, 2, INK).r(37, 9, 2, 3, '#FFF1BF').r(4, 17, 2, 2, '#E84A43').r(3, 24, 12, 2, STEEL[1]);
    } else {
      p.r(5, 15, 17, 9, m[1]).r(5, 15, 17, 1, m[0]).r(5, 23, 17, 1, m[2]).r(7, 11, 15, 4, '#3C3A46').r(7, 11, 15, 1, '#5D5A68').r(21, 23, 9, 3, m[2]).r(29, 11, 6, 14, m[1]).r(29, 11, 1, 14, m[0]).r(34, 13, 2, 9, m[2]).r(28, 7, 7, 2, INK).r(31, 8, 4, 4, m[1]).r(35, 9, 2, 3, '#FFF1BF').r(3, 17, 2, 3, '#E84A43');
      if (k === 'ebike') p.r(10, 18, 7, 3, '#74B570').p(13, 17, '#F0EADD');
    }
  });

export const garbageCart = (): HTMLCanvasElement =>
  sprite('gcart', 46, 40, (p) => {
    const m = R('#E07B39');
    p.box(2, 8, 36, 6, 18, R('#5D9459')).r(6, 18, 28, 2, '#8FB98A').r(4, 2, 9, 9, '#454757').r(14, 3, 10, 8, '#5E6072').r(25, 1, 9, 10, '#3A3C4B').r(38, 12, 6, 2, INK).r(43, 10, 2, 6, INK);
    for (const x of [10, 31]) p.oval(x, 34, 5, 5, TIRE).oval(x, 34, 2, 2, '#B9BEC8');
    p.r(2, 26, 36, 2, m[1]);
  });
export const car = (c: number): HTMLCanvasElement =>
  sprite(`car${c}`, 84, 40, (p) => {
    const m = R(['#C9524E', '#E6E0D4', '#4C82B8', '#E3A03F'][c % 4]);
    p.r(16, 3, 46, 14, m[1]).r(16, 3, 46, 2, m[0]).r(20, 7, 17, 10, '#A9CFDA').r(40, 7, 18, 10, '#A9CFDA').line(23, 15, 30, 8, '#EAF5F4').line(44, 15, 51, 8, '#EAF5F4').frame(15, 2, 48, 16, m[3]);
    p.r(3, 16, 78, 15, m[1]).r(3, 16, 78, 2, m[0]).r(3, 27, 78, 4, m[2]).frame(2, 15, 80, 17, m[3]).r(38, 18, 1, 12, m[3]).r(77, 19, 4, 4, '#FFF1BF').r(3, 19, 3, 4, '#E84A43').r(32, 20, 4, 1, m[3]).r(54, 20, 4, 1, m[3]);
    for (const x of [18, 65]) p.oval(x, 31, 7, 7, TIRE).oval(x, 31, 3, 3, '#B9BEC8');
  });
export const cartonBox = (): HTMLCanvasElement => sprite('carton', 12, 11, (p) => (p.box(0, 0, 12, 4, 6, R('#C79A5C')).r(5, 1, 2, 9, mix('#C79A5C', '#F6EFE0', 0.5))));
export const trashBag = (): HTMLCanvasElement => sprite('tbag', 9, 10, (p) => (p.oval(4, 6, 4, 3, '#2F2D38').oval(4, 6, 3, 3, '#4A4854').r(2, 4, 2, 1, '#74717F').r(3, 0, 2, 3, '#4A4854')));
