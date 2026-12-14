import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type { ThemeMode, ThemePreference } from '../types/buildcost';

const THEME_STORAGE_KEY = 'estibuild_theme';
const THEME_PREF_KEY = 'estibuild_theme_pref';
const LEGACY_THEME_STORAGE_KEY = 'buildcost_theme';
const LEGACY_THEME_PREF_KEY = 'buildcost_theme_pref';

interface ChartThemeTokens {
  primary: string;
  secondary: string;
  accent: string;
  muted: string;
  grid: string;
  axisText: string;
  tooltipBg: string;
  tooltipBorder: string;
  tooltipText: string;
}

interface ThemeContextValue {
  theme: ThemeMode;
  themePreference: ThemePreference;
  toggleTheme: () => void;
  setThemePreference: (pref: ThemePreference) => void;
  chartTokens: ChartThemeTokens;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

function getSystemTheme(): ThemeMode {
  if (typeof window === 'undefined' || !window.matchMedia) {
    return 'light';
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function getInitialPreference(): ThemePreference {
  try {
    const savedPref =
      localStorage.getItem(THEME_PREF_KEY) ?? localStorage.getItem(LEGACY_THEME_PREF_KEY);
    if (savedPref === 'light' || savedPref === 'dark' || savedPref === 'system') {
      return savedPref;
    }
    const legacySaved =
      localStorage.getItem(THEME_STORAGE_KEY) ?? localStorage.getItem(LEGACY_THEME_STORAGE_KEY);
    if (legacySaved === 'light' || legacySaved === 'dark') {
      return legacySaved;
    }
  } catch {
    // Ignore storage access errors
  }
  return 'system';
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [themePreference, setThemePreferenceState] = useState<ThemePreference>(getInitialPreference);
  const [systemTheme, setSystemTheme] = useState<ThemeMode>(getSystemTheme);

  const resolvedTheme: ThemeMode =
    themePreference === 'system' ? systemTheme : themePreference;

  useEffect(() => {
    if (!window.matchMedia) return;
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = (event: MediaQueryListEvent) => {
      setSystemTheme(event.matches ? 'dark' : 'light');
    };
    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', resolvedTheme);
    if (resolvedTheme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_PREF_KEY, themePreference);
      if (themePreference === 'system') {
        localStorage.removeItem(THEME_STORAGE_KEY);
      } else {
        localStorage.setItem(THEME_STORAGE_KEY, resolvedTheme);
      }
    } catch {
      // Ignore storage write errors
    }
  }, [resolvedTheme, themePreference]);

  const setThemePreference = (pref: ThemePreference) => {
    setThemePreferenceState(pref);
  };

  const toggleTheme = () => {
    setThemePreferenceState(resolvedTheme === 'dark' ? 'light' : 'dark');
  };

  const chartTokens = useMemo<ChartThemeTokens>(() => {
    if (resolvedTheme === 'dark') {
      return {
        primary: '#B58B68',
        secondary: '#91A394',
        accent: '#D4B497',
        muted: '#6B7E70',
        grid: 'rgba(168, 176, 167, 0.14)',
        axisText: '#A8B0A7',
        tooltipBg: '#29352D',
        tooltipBorder: '#435449',
        tooltipText: '#F1F0E9',
      };
    }
    return {
      primary: '#26382F',
      secondary: '#53675A',
      accent: '#A17C52',
      muted: '#8A9A8E',
      grid: 'rgba(115, 122, 112, 0.16)',
      axisText: '#737A70',
      tooltipBg: '#FFFFFF',
      tooltipBorder: '#DFDFD6',
      tooltipText: '#242923',
    };
  }, [resolvedTheme]);

  const value = useMemo(
    () => ({
      theme: resolvedTheme,
      themePreference,
      toggleTheme,
      setThemePreference,
      chartTokens,
    }),
    [resolvedTheme, themePreference, chartTokens]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return ctx;
}
