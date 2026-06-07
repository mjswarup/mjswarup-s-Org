import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Safely suppress benign Vite dev-server HMR websocket warning rejections
if (typeof window !== 'undefined') {
  window.addEventListener('unhandledrejection', (event) => {
    const reasonMessage = event.reason?.message || String(event.reason);
    if (reasonMessage && (reasonMessage.includes('WebSocket') || reasonMessage.includes('websocket'))) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  });

  window.addEventListener('error', (event) => {
    const errorMessage = event.message || '';
    if (errorMessage && (errorMessage.includes('WebSocket') || errorMessage.includes('websocket'))) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
