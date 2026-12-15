'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { App, ConfigProvider, ThemeConfig } from 'antd';
import { darkThemeConfig, lightThemeConfig } from './themeConfig';
import { NotificationProvider } from '@/lib/utils/notification';

export interface ThemeContextType {
  isDarkMode: boolean;
  toggleTheme: () => void;
  setTheme: (mode: 'dark' | 'light') => void;
  themeMode: 'dark' | 'light';
}

const ThemeContext = createContext<ThemeContextType>({
  isDarkMode: true,
  toggleTheme: () => {},
  setTheme: () => {},
  themeMode: 'dark',
});

export const useTheme = () => useContext(ThemeContext);

export interface ThemeProviderProps {
  children: React.ReactNode;
  defaultMode?: 'dark' | 'light';
}

export const ThemeProvider: React.FC<ThemeProviderProps> = ({ children, defaultMode = 'light' }) => {
  const [isDarkMode, setIsDarkMode] = useState<boolean>(defaultMode === 'dark');

  useEffect(() => {
    // Read the saved theme after hydration (server always renders the default theme).
    const saved = localStorage.getItem('pidora_theme');
    if (saved === 'dark' || saved === 'light') {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setIsDarkMode(saved === 'dark');
    }
  }, []);

  useEffect(() => {
    document.body.classList.toggle('dark-theme', isDarkMode);
    document.body.classList.toggle('light-theme', !isDarkMode);
    document.documentElement.classList.toggle('dark', isDarkMode);
    document.documentElement.classList.toggle('light', !isDarkMode);
    document.documentElement.setAttribute('data-theme', isDarkMode ? 'dark' : 'light');
  }, [isDarkMode]);

  const setTheme = (mode: 'dark' | 'light') => {
    setIsDarkMode(mode === 'dark');
    localStorage.setItem('pidora_theme', mode);
  };

  const toggleTheme = () => setTheme(isDarkMode ? 'light' : 'dark');
  const config: ThemeConfig = isDarkMode ? darkThemeConfig : lightThemeConfig;

  return (
    <ThemeContext.Provider
      value={{ isDarkMode, toggleTheme, setTheme, themeMode: isDarkMode ? 'dark' : 'light' }}
    >
      <ConfigProvider theme={config}>
        <App>
          <NotificationProvider>{children}</NotificationProvider>
        </App>
      </ConfigProvider>
    </ThemeContext.Provider>
  );
};

export default ThemeProvider;
