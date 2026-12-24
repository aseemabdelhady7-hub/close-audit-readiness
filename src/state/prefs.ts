import { Store } from './store';

/** Display preferences: the only thing stored unencrypted. Nothing here comes from the user's books. */
export interface Prefs {
  lang: 'ar' | 'en';
  theme: 'system' | 'light' | 'dark';
  autoLockMinutes: number;
}

export const AUTO_LOCK_CHOICES = [5, 15, 30, 60];
const KEY = 'ftcar.prefs';
const DEFAULTS: Prefs = { lang: 'ar', theme: 'system', autoLockMinutes: 15 };

function load(): Prefs {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Prefs>;
    return {
      lang: saved.lang === 'en' ? 'en' : 'ar',
      theme: saved.theme === 'light' || saved.theme === 'dark' ? saved.theme : 'system',
      autoLockMinutes: AUTO_LOCK_CHOICES.includes(saved.autoLockMinutes ?? 0)
        ? saved.autoLockMinutes!
        : DEFAULTS.autoLockMinutes,
    };
  } catch {
    return DEFAULTS;
  }
}

class PrefsStore extends Store<Prefs> {
  constructor() {
    super(load());
    this.apply();
  }

  update(patch: Partial<Prefs>) {
    this.set(patch);
    this.apply();
    try {
      localStorage.setItem(KEY, JSON.stringify(this.state));
    } catch {
      // Storage may be disabled. Preferences then last for this visit only.
    }
  }

  reset() {
    try {
      localStorage.removeItem(KEY);
    } catch {
      // Nothing was stored.
    }
    this.set(DEFAULTS);
    this.apply();
  }

  private apply() {
    const root = document.documentElement;
    root.lang = this.state.lang;
    root.dir = this.state.lang === 'ar' ? 'rtl' : 'ltr';
    if (this.state.theme === 'system') delete root.dataset.theme;
    else root.dataset.theme = this.state.theme;
  }
}

export const prefs = new PrefsStore();
