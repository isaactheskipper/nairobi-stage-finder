// Entry point. The private analytics dashboard (/admin) is loaded as a separate
// chunk so the commuter bundle and global styles are never mixed with it.
const isAdminRoute = /^\/admin(\/|$)/.test(window.location.pathname);

if (isAdminRoute) {
  void import('./admin/mountAdmin');
} else {
  void import('./mountCommuter');
}

if (
  typeof window !== 'undefined' &&
  'serviceWorker' in navigator &&
  import.meta.env.PROD
) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      // Ignore service worker registration errors in restricted contexts
    });
  });
}
