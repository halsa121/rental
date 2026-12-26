import { useMemo, useState } from 'react';
import { PROVINCES } from '../data/locations';
import { GIVEN } from '../data/people';
import { fmtShort } from '../engine/economy';
import { START_CASH } from '../engine/game';
import type { Gender, Look, Person } from '../engine/types';
import { store, useGame } from '../store/gameState';
import { Icon } from './icons';
import { Face, Modal, Money } from './kit';
import { AreaPicker } from './Places';

const HERO: Look = { skin: 0, hair: 0, hairColor: 1, top: 0, topColor: 0, bottom: 0, bottomColor: 0, acc: 0 };
const asPerson = (look: Look, gender: Gender) => ({ look, gender, age: 25, job: 'owner', mood: 80 }) as Person;

export function Title() {
  useGame();
  const [wipe, setWipe] = useState<number>();
  const slots = store.slots();
  const hero = useMemo(() => asPerson(HERO, 'F'), []);
  return (
    <div className="scroll absolute inset-0 z-10 flex flex-col items-center justify-center gap-4 p-3 max-[560px]:justify-start max-[560px]:pt-6">
      <div className="panel flex max-w-[calc(100%-6px)] items-end gap-3 px-4 pt-3 sm:px-6">
        <Face p={hero} scale={3} h={46} className="!-mx-[14px] max-sm:hidden" />
        <div className="pb-3">
          <h1 className="px text-[34px] leading-[36px] text-navy sm:text-[52px] sm:leading-[50px]">Quản lý Khu Trọ</h1>
          <p className="px text-[24px] leading-[28px] text-org sm:text-[30px]">Việt Nam</p>
          <p className="mt-1 max-w-[420px] text-[19px] leading-[22px]">Từ hai phòng trọ cũ tới tòa nhà mười tầng, nơi khách thuê lớn lên, yêu nhau và sinh con.</p>
        </div>
      </div>
      <div className="grid w-full max-w-[860px] gap-3 sm:grid-cols-3">
        {slots.map((x, i) => (
          <div key={i} className="panel flex flex-col p-3">
            <span className="text-mute">Ô lưu {i + 1}</span>
            {x ? (
              <>
                <b className="px truncate text-[22px] font-normal">{x.name}</b>
                <span className="text-[17px] leading-[20px]">{x.date}</span>
                <span className="mb-2 text-[17px] leading-[20px]">{x.tenants} người ở, <Money v={x.cash} short /></span>
                <button className="btn go mt-auto" onClick={() => store.load(i + 1)}>Chơi tiếp</button>
                {wipe === i ? <div className="mt-1 flex"><button className="btn sm flex-1" onClick={() => setWipe(undefined)}>Giữ lại</button><button className="btn sm red flex-1" onClick={() => (store.wipe(i + 1), setWipe(undefined))}>Xóa {x.name}</button></div> : <button className="btn sm mt-1" onClick={() => setWipe(i)}>Xóa ô lưu</button>}
              </>
            ) : (
              <>
                <span className="mb-2">Chưa có khu trọ nào.</span>
                <button className="btn go mt-auto" onClick={() => ((store.slot = i + 1), store.open({ screen: 'new' }))}>Mở khu trọ mới</button>
              </>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

const PARTS: [keyof Look, string, number][] = [['hair', 'Kiểu tóc', 6], ['hairColor', 'Màu tóc', 5], ['skin', 'Màu da', 4], ['top', 'Áo', 6], ['topColor', 'Màu áo', 12], ['bottom', 'Quần váy', 3], ['bottomColor', 'Màu quần váy', 6], ['acc', 'Phụ kiện', 8]];
export function NewGame() {
  const [step, setStep] = useState(0);
  const [name, setName] = useState('');
  const [gender, setGender] = useState<Gender>('F');
  const [look, setLook] = useState<Look>(HERO);
  const [prov, setProv] = useState('hn');
  const [area, setArea] = useState(PROVINCES[0].areas[0].id);
  const [inn, setInn] = useState('Khu Trọ Hoa Sữa');
  const me = useMemo(() => asPerson(look, gender), [look, gender]);
  const back = () => (step ? setStep(0) : store.open({ screen: 'title' }));
  const dice = () => {
    const r = (n: number) => Math.floor(Math.random() * n);
    setLook(Object.fromEntries(PARTS.map(([k, , n]) => [k, r(n)])) as unknown as Look);
    if (!name.trim()) setName(GIVEN[gender][r(GIVEN[gender].length)]);
  };
  return (
    <Modal title={step ? 'Chọn nơi khởi nghiệp' : 'Bạn là ai?'} icon={step ? 'map' : 'owner'} wide={!!step} onClose={back}
      foot={step ? (
        <>
          <button className="btn" onClick={() => setStep(0)}>Quay lại</button>
          <span className="mr-auto text-mute max-sm:hidden">Vốn ban đầu {fmtShort(START_CASH)}</span>
          <button className="btn go" onClick={() => store.create({ areaId: area, name: inn.trim() || 'Khu Trọ Hoa Sữa', landlord: name.trim() || (gender === 'F' ? 'Cô Hoa' : 'Chú Hòa'), gender, look, seed: Math.floor(Math.random() * 2 ** 31) })}>Khai trương khu trọ</button>
        </>
      ) : <><button className="btn" onClick={back}>Về màn hình chính</button><button className="btn go" onClick={() => setStep(1)}>Chọn khu vực</button></>}>
      {step === 0 ? (
        <div className="flex gap-4 max-[460px]:flex-col">
          <div className="flex shrink-0 flex-col items-center gap-2">
            <div className="card grid h-[262px] w-[190px] place-items-end justify-center overflow-hidden !bg-sky2 pb-1"><Face p={me} scale={4} h={62} /></div>
            <button className="btn sm" onClick={dice}>Đổi ngẫu nhiên</button>
          </div>
          <div className="min-w-0 flex-1">
            <label className="block"><span className="text-mute">Tên chủ trọ</span><input type="text" className="w-[calc(100%-4px)]" maxLength={20} value={name} placeholder={gender === 'F' ? 'Cô Hoa' : 'Chú Hòa'} onChange={(e) => setName(e.target.value)} /></label>
            <label className="mt-2 block"><span className="text-mute">Tên khu trọ</span><input type="text" className="w-[calc(100%-4px)]" maxLength={22} value={inn} onChange={(e) => setInn(e.target.value)} /></label>
            <div className="my-2 flex gap-1" role="group" aria-label="Dáng nhân vật">{(['F', 'M'] as const).map((g) => <button key={g} className={`btn sm flex-1 ${gender === g ? 'blu on' : ''}`} aria-pressed={gender === g} onClick={() => setGender(g)}>{g === 'F' ? 'Nữ' : 'Nam'}</button>)}</div>
            {PARTS.map(([k, label, n]) => (
              <div key={k} className="flex items-center gap-1">
                <span className="flex-1">{label}</span>
                <button className="btn sm nav !min-h-[30px] !px-0" aria-label={`${label} trước`} onClick={() => setLook({ ...look, [k]: (look[k] + n - 1) % n })}><Icon name="minus" size={24} /></button>
                <span className="num w-[44px] text-center">{look[k] + 1}/{n}</span>
                <button className="btn sm nav !min-h-[30px] !px-0" aria-label={`${label} sau`} onClick={() => setLook({ ...look, [k]: (look[k] + 1) % n })}><Icon name="plus" size={24} /></button>
              </div>
            ))}
          </div>
        </div>
      ) : <AreaPicker start prov={prov} area={area} setProv={setProv} setArea={setArea} owned={new Set()} />}
    </Modal>
  );
}
