import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './app/App';
import './index.css';
import './static-map.css';
import './experience.css';
import './interface.css';
import './mobile.css';
import './typography.css';
import './admin.css';
import './owner.css';
import './heritage.css';

const rootElement = document.getElementById('root');

if (!rootElement) {
  throw new Error('Root element not found');
}

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);