import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

export type AdminTheme = 'dark' | 'light';

/** Dashboard-specific key; the commuter app's theme storage is never read or written. */
export const THEME_STORAGE_KEY = 'stage.admin.theme.v1';

function readStored(): AdminTheme | null {
  try {
    const v = window.localStorage.getItem(THEME_STORAGE_KEY);
    return v === 'dark' || v === 'light' ? v : null;
  } catch {
    return null;
  }
}

/** Stored choice, else system preference, else dark. */
export function resolveInitialTheme(): AdminTheme {
  const stored = readStored();
  if (stored) return stored;
  try {
    if (window.matchMedia('(prefers-color-scheme: light)').matches) return 'light';
  } catch {
    // matchMedia unavailable: fall through to the dark default.
  }
  return 'dark';
}

/** Sets the body attribute used to paint the page background before React renders. */
export function applyBodyTheme(theme: AdminTheme) {
  document.body.setAttribute('data-sa-theme', theme);
}

interface ThemeContextValue {
  theme: AdminTheme;
  setTheme: (t: AdminTheme) => void;
}

const ThemeContext = createContext<ThemeContextValue>({ theme: 'dark', setTheme: () => undefined });

export function useAdminTheme() {
  return useContext(ThemeContext);
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<AdminTheme>(resolveInitialTheme);
  const [ready, setReady] = useState(false);

  const setTheme = useCallback((next: AdminTheme) => {
    setThemeState(next);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // Storage unavailable: the choice still applies for this page view.
    }
  }, []);

  useEffect(() => applyBodyTheme(theme), [theme]);

  // Enable colour transitions only after first paint so the initial load never animates.
  useEffect(() => {
    const id = window.requestAnimationFrame(() => setReady(true));
    return () => window.cancelAnimationFrame(id);
  }, []);

  // Follow the system preference live, but only while the user has not chosen explicitly.
  useEffect(() => {
    let mq: MediaQueryList;
    try {
      mq = window.matchMedia('(prefers-color-scheme: light)');
    } catch {
      return;
    }
    const onChange = (e: MediaQueryListEvent) => {
      if (!readStored()) setThemeState(e.matches ? 'light' : 'dark');
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const value = useMemo(() => ({ theme, setTheme }), [theme, setTheme]);

  return (
    <ThemeContext.Provider value={value}>
      <div className={ready ? 'stage-admin is-ready' : 'stage-admin'} data-theme={theme}>
        {children}
      </div>
    </ThemeContext.Provider>
  );
}
