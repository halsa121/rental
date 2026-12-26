import { createRoot } from 'react-dom/client';
import './index.css';
import { store } from './store/gameState';
import { App } from './ui/App';

store.init();
createRoot(document.getElementById('root')!).render(<App />);
