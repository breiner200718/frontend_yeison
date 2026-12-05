import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_URLS_KEY = '@gestion_personal:service_urls';

export const DEFAULT_URLS = {
  authUrl: (process.env.EXPO_PUBLIC_AUTH_URL || 'http://localhost:3001').replace(/\/+$/, ''),
  gestionUrl: (process.env.EXPO_PUBLIC_GESTION_URL || 'http://localhost:3000').replace(/\/+$/, ''),
  reportesUrl: (process.env.EXPO_PUBLIC_REPORTES_URL || 'http://localhost:3002').replace(/\/+$/, '')
};

export async function cargarUrlsServicios() {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_URLS_KEY);
    if (!raw) return DEFAULT_URLS;
    const parsed = JSON.parse(raw);
    return {
      authUrl: (parsed.authUrl || DEFAULT_URLS.authUrl).replace(/\/+$/, ''),
      gestionUrl: (parsed.gestionUrl || DEFAULT_URLS.gestionUrl).replace(/\/+$/, ''),
      reportesUrl: (parsed.reportesUrl || DEFAULT_URLS.reportesUrl).replace(/\/+$/, '')
    };
  } catch {
    return DEFAULT_URLS;
  }
}

export async function guardarUrlsServicios(urls) {
  const limpias = {
    authUrl: String(urls.authUrl || DEFAULT_URLS.authUrl).trim().replace(/\/+$/, ''),
    gestionUrl: String(urls.gestionUrl || DEFAULT_URLS.gestionUrl).trim().replace(/\/+$/, ''),
    reportesUrl: String(urls.reportesUrl || DEFAULT_URLS.reportesUrl).trim().replace(/\/+$/, '')
  };
  await AsyncStorage.setItem(STORAGE_URLS_KEY, JSON.stringify(limpias));
  return limpias;
}
