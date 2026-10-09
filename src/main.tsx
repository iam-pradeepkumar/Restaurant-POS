// Safely handle localStorage quota exceeded errors globally
try {
  const originalSetItem = Storage.prototype.setItem;
  Storage.prototype.setItem = function(key: string, value: string) {
    try {
      originalSetItem.call(this, key, value);
    } catch (e) {
      console.warn('LocalStorage quota exceeded for key:', key, e);
    }
  };
} catch (e) {
  // ignore
}

import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(<App />);

