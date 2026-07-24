import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
} from 'react';

const ThemeCtx = createContext(null);

const THEMES = {
  light: {
    // Claro: fondo suave azulado, texto slate, primario celeste-cobalto.
    '--bg': '#f4f7fb',
    '--fg': '#0f172a',
    '--fg-rgb': '15,23,42',
    '--primary': '#0284c7',
    '--primary-rgb': '2,132,199',
    '--accent': '#6366f1',
    '--accent-rgb': '99,102,241',
    '--muted': '#eef2f7',
    '--card': '#ffffff',
    '--border': '#e2e8f0',
    '--card-rgb': '255,255,255',
  },
  dim: {
    // Intermedio: slate medio, colores suaves.
    '--bg': '#1e293b',
    '--fg': '#f1f5f9',
    '--fg-rgb': '241,245,249',
    '--primary': '#38bdf8',
    '--primary-rgb': '56,189,248',
    '--accent': '#818cf8',
    '--accent-rgb': '129,140,248',
    '--muted': '#334155',
    '--card': '#2b384c',
    '--border': '#43546b',
    '--card-rgb': '43,56,76',
  },
  dark: {
    // Oscuro: casi negro azulado, máximo contraste.
    '--bg': '#0b1220',
    '--fg': '#f8fafc',
    '--fg-rgb': '248,250,252',
    '--primary': '#38bdf8',
    '--primary-rgb': '56,189,248',
    '--accent': '#818cf8',
    '--accent-rgb': '129,140,248',
    '--muted': '#18233a',
    '--card': '#111c30',
    '--border': '#25324a',
    '--card-rgb': '17,28,48',
  },
};

const STORAGE_KEY = 'wombo_theme';
const FALLBACK = 'light';

function getInitialTheme() {
  if (typeof window !== 'undefined') {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved && THEMES[saved]) return saved;
  }
  if (
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-color-scheme: dark)').matches
  ) {
    return 'dark';
  }
  return FALLBACK;
}

export function ThemeProvider({ children }) {
  const [mode, setMode] = useState(getInitialTheme);

  // Aplica las variables al <html> y marca data-theme (claro/oscuro).
  useEffect(() => {
    const vars = THEMES[mode] || THEMES[FALLBACK];
    Object.entries(vars).forEach(([k, v]) => {
      document.documentElement.style.setProperty(k, v);
    });
    document.documentElement.setAttribute(
      'data-theme',
      mode === 'light' ? 'light' : 'dark'
    );
    window.localStorage.setItem(STORAGE_KEY, mode);
  }, [mode]);

  // Ciclo: light -> dim -> dark -> light
  const toggleTheme = useCallback(() => {
    setMode((prev) => {
      if (prev === 'light') return 'dim';
      if (prev === 'dim') return 'dark';
      return 'light';
    });
  }, []);

  const value = {
    mode,
    setMode,
    toggleTheme,
    themes: Object.keys(THEMES),
  };

  return <ThemeCtx.Provider value={value}>{children}</ThemeCtx.Provider>;
}

export function useTheme() {
  const ctx = useContext(ThemeCtx);
  if (!ctx) {
    throw new Error('useTheme debe usarse dentro de <ThemeProvider>');
  }
  return ctx;
}
