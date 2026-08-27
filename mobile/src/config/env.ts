import Constants from 'expo-constants';

const EXTRA = (Constants.expoConfig?.extra ?? {}) as Record<string, string | undefined>;

export const API_URL: string =
  process.env.EXPO_PUBLIC_API_URL ??
  EXTRA.apiUrl ??
  'http://localhost:4000';
