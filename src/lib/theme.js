/** Theme preference stays separate from the saved hydraulic calculation. */
export const THEME_STORAGE_KEY = 'hidra-theme-v1';

export function resolveTheme(saved, prefersDark = false) {
  return saved === 'light' || saved === 'dark' ? saved : (prefersDark ? 'dark' : 'light');
}

/** Initialize once; dependency injection also permits testing without a browser. */
export function initializeTheme(options = {}) {
  const themeDocument = options.document || globalThis.document;
  const root = options.root || themeDocument?.documentElement;
  const button = options.button || themeDocument?.querySelector('#theme-toggle');
  const label = options.label || themeDocument?.querySelector('#theme-label');
  const meta = options.meta || themeDocument?.querySelector('meta[name="theme-color"]');
  const media = options.media ?? globalThis.matchMedia?.('(prefers-color-scheme: dark)');
  let storage;
  let saved;
  try {
    storage = Object.prototype.hasOwnProperty.call(options, 'storage') ? options.storage : globalThis.localStorage;
    saved = storage?.getItem(THEME_STORAGE_KEY);
  } catch { /* Restricted storage must not prevent changing the appearance. */ }
  let explicitChoice = saved === 'light' || saved === 'dark';
  let theme = resolveTheme(saved, Boolean(media?.matches));

  function applyTheme(nextTheme) {
    theme = nextTheme;
    root?.setAttribute('data-theme', theme);
    if (root?.style) root.style.colorScheme = theme;
    const target = theme === 'dark' ? 'claro' : 'escuro';
    if (label) label.textContent = `Modo ${target}`;
    button?.setAttribute('aria-pressed', String(theme === 'dark'));
    button?.setAttribute('aria-label', `Ativar modo ${target}`);
    if (button) button.title = `Ativar modo ${target}`;
    meta?.setAttribute('content', theme === 'dark' ? '#000000' : '#f3f5fc');
  }

  function toggle() {
    explicitChoice = true;
    applyTheme(theme === 'dark' ? 'light' : 'dark');
    try { storage?.setItem(THEME_STORAGE_KEY, theme); }
    catch { /* The selection remains active for this page even without persistence. */ }
    return theme;
  }

  function followSystem(event) {
    if (!explicitChoice) applyTheme(resolveTheme(null, Boolean(event.matches)));
  }

  applyTheme(theme);
  button?.addEventListener('click', toggle);
  if (media?.addEventListener) media.addEventListener('change', followSystem);
  else media?.addListener?.(followSystem);

  return {
    getTheme: () => theme,
    toggle,
    destroy() {
      button?.removeEventListener('click', toggle);
      if (media?.removeEventListener) media.removeEventListener('change', followSystem);
      else media?.removeListener?.(followSystem);
    },
  };
}
