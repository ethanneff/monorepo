const storageKey = 'theme';

// Runs before first paint: a saved choice wins, then the system preference.
export const themeScript = `(function(){var t;try{t=localStorage.getItem('${storageKey}')}catch(e){}document.documentElement.classList.toggle('dark',t?t==='dark':!matchMedia('(prefers-color-scheme: light)').matches)})()`;

export const toggleTheme = () => {
  const isDark = document.documentElement.classList.toggle('dark');
  try {
    localStorage.setItem(storageKey, isDark ? 'dark' : 'light');
  } catch {
    // Storage can be blocked; the toggle still applies to this visit.
  }
};
