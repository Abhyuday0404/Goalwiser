import React, { useState, useEffect } from 'react';

export default function ThemeToggle({ className = '' }) {
  const [theme, setTheme] = useState(() => {
    return localStorage.getItem('gw_theme') || 'light';
  });

  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    localStorage.setItem('gw_theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => (prev === 'dark' ? 'light' : 'dark'));
  };

  return (
    <button
      onClick={toggleTheme}
      type="button"
      className={`px-3 py-1.5 rounded-xl border border-outline-variant/40 bg-surface-container-high/40 hover:bg-primary/20 text-on-surface hover:text-primary transition-all flex items-center gap-2 text-[12px] font-semibold backdrop-blur-md shadow-sm ${className}`}
      title="Toggle Light/Dark Theme"
    >
      <span className="material-symbols-outlined text-[18px]">
        {theme === 'dark' ? 'light_mode' : 'dark_mode'}
      </span>
      <span className="hidden sm:inline">
        {theme === 'dark' ? 'Light' : 'Dark'} Mode
      </span>
    </button>
  );
}
