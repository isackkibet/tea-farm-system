import * as SecureStore from 'expo-secure-store';

export type AppTheme = 'light' | 'dark' | 'system';
export type AppLanguage = 'en' | 'sw';

const THEME_KEY = 'app_theme';
const LANG_KEY = 'app_language';

export async function getTheme(): Promise<AppTheme> {
  const v = await SecureStore.getItemAsync(THEME_KEY);
  return v === 'dark' || v === 'system' ? v : 'light';
}

export async function setTheme(theme: AppTheme): Promise<void> {
  await SecureStore.setItemAsync(THEME_KEY, theme);
}

export async function getLanguage(): Promise<AppLanguage> {
  const v = await SecureStore.getItemAsync(LANG_KEY);
  return v === 'sw' ? 'sw' : 'en';
}

export async function setLanguage(lang: AppLanguage): Promise<void> {
  await SecureStore.setItemAsync(LANG_KEY, lang);
}
