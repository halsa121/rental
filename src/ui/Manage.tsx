/** Bảng Quản lý: danh sách khách đang thuê ở khu trọ đang xem */
import { useState } from 'react';
import { ROOM_GRADES } from '../data/config';
import { builtRooms, vacantRooms } from '../engine/building';
import { residents } from '../engine/tenants';
import type { Branch, GameState, Person, Room } from '../engine/types';
import type { Selection } from '../renderer/scene';
import { Avatar, Bar, money } from './common';
import type { Locate } from './Inspector';

type Sort = 'room' | 'mood';

const roleIn = (p: Person, mates: Person[]) => {
  if (mates.some((m) => m.childIds.includes(p.id))) return 'Con';
  const partner = mates.find((m) => m.id === p.partnerId);
  if (partner) return p.married ? (p.gender === 'm' ? 'Chồng' : 'Vợ') : 'Người yêu';
  return mates.length > 1 ? 'Ở ghép' : 'Ở một mình';
};

function TenantCard({ p, mates, room, onOpen, onLocate }: { p: Person; mates: Person[]; room: Room; onOpen: () => void; onLocate: () => void }) {
  return (
    <div className="card flex gap-2">
      <button className="shrink-0 cursor-pointer self-start" aria-label={`Hồ sơ ${p.name}`} onClick={onOpen}>
        <Avatar person={p} size={64} />
      </button>
      <div className="min-w-0 flex-1 space-y-1">
        <button className="block w-full cursor-pointer text-left" onClick={onOpen}>
          <b className="block truncate">{p.name}</b>
          <span className="label block truncate">{p.age} tuổi · {p.gender === 'm' ? 'Nam' : 'Nữ'} · {p.age < 6 ? 'Ở nhà' : p.job}</span>
        </button>
        <div className="flex items-center gap-2">
          <Bar value={p.happiness} />
          <span className="num label shrink-0">{p.happiness}/100</span>
        </div>
        <div className="row items-center">
          <span className="label">{room.code} · {roleIn(p, mates)}</span>
          <button className="btn btn-small" onClick={onLocate}>Tìm</button>
        </div>
      </div>
    </div>
  );
}

export function ManagePanel({ s, b, onSelect, onLocate }: { s: GameState; b: Branch; onSelect: (x: Selection) => void; onLocate: Locate }) {
  const [sort, setSort] = useState<Sort>('room');
  const homes = b.floors.flatMap((f, i) =>
    f.rooms.filter((r) => r.tenantIds.length).map((room) => ({ room, floorNo: i + 1, people: residents(s, room) })),
  );
  const all = homes.flatMap((h) => h.people.map((p) => ({ p, ...h })));
  const mood = all.length ? Math.round(all.reduce((a, x) => a + x.p.happiness, 0) / all.length) : 0;
  const rentSum = homes.reduce((a, h) => a + h.room.rent, 0);
  const vacant = vacantRooms(b);
  const card = (x: (typeof all)[number]) => (
    <TenantCard
      key={x.p.id} p={x.p} mates={x.people} room={x.room}
      onOpen={() => onSelect({ type: 'person', id: x.p.id })}
      onLocate={() => onLocate(x.p.id, x.room.id)}
    />
  );

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-3 gap-2 text-center">
        {[['Người ở', all.length], ['Phòng có khách', `${homes.length}/${builtRooms(b).length}`], ['Độ vui', all.length ? `${mood}/100` : 'Chưa có']].map(([label, value]) => (
          <div key={label} className="card">
            <div className="num font-display text-2xl leading-none">{value}</div>
            <div className="label">{label}</div>
          </div>
        ))}
      </div>
      <p className="label">Tiền phòng theo hợp đồng: {money(rentSum)} mỗi tháng.</p>

      {all.length > 0 ? (
        <>
          <div className="flex gap-1" role="group" aria-label="Sắp xếp khách thuê">
            {([['room', 'Theo phòng'], ['mood', 'Ít vui trước']] as const).map(([id, label]) => (
              <button key={id} className={`btn flex-1 ${sort === id ? 'btn-on' : ''}`} aria-pressed={sort === id} onClick={() => setSort(id)}>{label}</button>
            ))}
          </div>
          {sort === 'mood' ? (
            <div className="space-y-2">{[...all].sort((a, c) => a.p.happiness - c.p.happiness).map(card)}</div>
          ) : (
            homes.map((h) => (
              <section key={h.room.id} className="space-y-2">
                <button className="row w-full cursor-pointer text-left" onClick={() => onSelect({ type: 'room', id: h.room.id, floorNo: h.floorNo })}>
                  <h3 className="h">{h.room.code}</h3>
                  <span className="label">{ROOM_GRADES[h.room.grade].name} · {money(h.room.rent)}/tháng</span>
                </button>
                {h.people.map((p) => card({ p, ...h }))}
              </section>
            ))
          )}
        </>
      ) : <p>Chưa có ai thuê. Chọn một phòng trống bên dưới để đăng tin tìm khách.</p>}

      {vacant.length > 0 && (
        <section className="space-y-1.5">
          <h3 className="h">Phòng còn trống</h3>
          {vacant.map(({ room, floorNo }) => {
            const n = b.applicants.filter((a) => a.roomId === room.id).length;
            const state = n ? `${n} người hỏi thuê` : b.ads.some((a) => a.roomId === room.id) ? 'Đang đăng tin' : 'Đăng tin tìm khách';
            return (
              <button key={room.id} className={`btn w-full justify-between! ${n ? 'btn-primary' : ''}`} onClick={() => onSelect({ type: 'room', id: room.id, floorNo })}>
                <span>{room.code} · {ROOM_GRADES[room.grade].name}</span><span className="label">{state}</span>
              </button>
            );
          })}
        </section>
      )}
    </div>
  );
}
