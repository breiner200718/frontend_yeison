import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_URLS_KEY = '@gestion_personal:service_urls';

export const DEFAULT_URLS = {
  authUrl: (process.env.EXPO_PUBLIC_AUTH_URL || 'https://srv-autenticacion.vercel.app').replace(/\/+$/, ''),
  gestionUrl: (process.env.EXPO_PUBLIC_GESTION_URL || 'https://srv-gestion.vercel.app').replace(/\/+$/, ''),
  reportesUrl: (process.env.EXPO_PUBLIC_REPORTES_URL || 'https://srv-reportes.vercel.app').replace(/\/+$/, '')
};

function esLocalhost(url) {
  return /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?/i.test(String(url || ''));
}

function ejecutandoEnNube() {
  return (
    typeof window !== 'undefined' &&
    window.location &&
    window.location.hostname &&
    window.location.hostname !== 'localhost' &&
    window.location.hostname !== '127.0.0.1'
  );
}

export async function cargarUrlsServicios() {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_URLS_KEY);
    if (!raw) return DEFAULT_URLS;
    const parsed = JSON.parse(raw);
    const enNube = ejecutandoEnNube();
    return {
      authUrl: (
        enNube && esLocalhost(parsed.authUrl)
          ? DEFAULT_URLS.authUrl
          : parsed.authUrl || DEFAULT_URLS.authUrl
      ).replace(/\/+$/, ''),
      gestionUrl: (
        enNube && esLocalhost(parsed.gestionUrl)
          ? DEFAULT_URLS.gestionUrl
          : parsed.gestionUrl || DEFAULT_URLS.gestionUrl
      ).replace(/\/+$/, ''),
      reportesUrl: (
        enNube && esLocalhost(parsed.reportesUrl)
          ? DEFAULT_URLS.reportesUrl
          : parsed.reportesUrl || DEFAULT_URLS.reportesUrl
      ).replace(/\/+$/, '')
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
