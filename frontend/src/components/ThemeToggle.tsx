/** Switches between light and dark mode, and remembers the choice (C9). */
import { Moon, Sun } from 'lucide-react';
import { useState } from 'react';

export function ThemeToggle() {
  // index.html has already set the mode by the time this draws.
  const [dark, setDark] = useState(() => document.documentElement.dataset.theme === 'dark');

  function toggle() {
    const theme = dark ? 'light' : 'dark';
    document.documentElement.dataset.theme = theme;
    setDark(!dark);
    try {
      localStorage.setItem('theme', theme);
    } catch {
      // The browser can block storage. The mode still changes, but isn't remembered.
    }
  }

  const Icon = dark ? Sun : Moon;
  return (
    <button
      type="button"
      className="icon-btn"
      aria-label={`Switch to ${dark ? 'light' : 'dark'} mode`}
      onClick={toggle}
    >
      <Icon size={18} aria-hidden />
    </button>
  );
}
