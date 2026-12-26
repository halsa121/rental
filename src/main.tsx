import { createRoot } from 'react-dom/client';
import { App } from './ui/App';
import './index.css';

const root = createRoot(document.getElementById('root')!);
/** Chữ trên canvas cần font nạp xong; quá 3 giây thì vẫn vào game bằng font dự phòng. */
const fonts = Promise.all(['8px Tiny5', '500 18px Handjet', '700 18px Handjet'].flatMap((f) => [document.fonts.load(f, 'A'), document.fonts.load(f, 'ạ'), document.fonts.load(f, '08')]));
void Promise.race([fonts, new Promise((r) => setTimeout(r, 3000))]).catch(() => undefined).then(() => root.render(<App />));
