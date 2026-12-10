import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

const rootEl = document.getElementById('root')!;
const root = createRoot(rootEl);

flushSync(() => {
  root.render(<App />);
});
