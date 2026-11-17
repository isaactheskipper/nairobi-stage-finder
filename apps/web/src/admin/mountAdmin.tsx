import React from 'react';
import ReactDOM from 'react-dom/client';
import { AdminApp } from './AdminApp';
import { ThemeProvider, applyBodyTheme, resolveInitialTheme } from './theme';
import './admin.css';

document.title = 'STAGE Analytics';
document.body.classList.add('stage-admin-body');
// Paint the right background before React renders to avoid a wrong-theme flash.
applyBodyTheme(resolveInitialTheme());
document.querySelector('meta[name="robots"]')?.remove();
const robots = document.createElement('meta');
robots.name = 'robots';
robots.content = 'noindex, nofollow';
document.head.appendChild(robots);

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <ThemeProvider>
      <AdminApp />
    </ThemeProvider>
  </React.StrictMode>
);
