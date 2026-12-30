import React from 'react';
import ReactDOM from 'react-dom/client';
import { App } from './App';
import './styles/tokens.css';
import './styles/layout.css';
import './styles/components.css';
import './styles/landing.css';
import './styles/mobile-web.css';
import './styles/desktop-redesign.css';
import './styles/mobile-redesign.css';
import './styles/smartraveller.css';

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
