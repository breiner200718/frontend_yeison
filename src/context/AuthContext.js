import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import { cargarUrlsServicios, DEFAULT_URLS, guardarUrlsServicios } from '../config/api';
import { ApiError, apiRequest } from '../services/apiClient';

WebBrowser.maybeCompleteAuthSession();

const STORAGE_TOKEN_KEY = '@gestion_personal:jwt_token';
const STORAGE_USER_KEY = '@gestion_personal:usuario';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [cargandoInicial, setCargandoInicial] = useState(true);
  const [token, setToken] = useState(null);
  const [usuario, setUsuario] = useState(null);
  const [urls, setUrls] = useState(DEFAULT_URLS);
  const [oauthError, setOauthError] = useState(null);

  const guardarSesion = useCallback(async (nuevoToken, nuevoUsuario) => {
    setToken(nuevoToken);
    setUsuario(nuevoUsuario);
    await Promise.all([
      AsyncStorage.setItem(STORAGE_TOKEN_KEY, nuevoToken),
      AsyncStorage.setItem(STORAGE_USER_KEY, JSON.stringify(nuevoUsuario))
    ]);
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const [urlsGuardadas, tokenGuardado, usuarioGuardado] = await Promise.all([
          cargarUrlsServicios(),
          AsyncStorage.getItem(STORAGE_TOKEN_KEY),
          AsyncStorage.getItem(STORAGE_USER_KEY)
        ]);
        setUrls(urlsGuardadas);

        if (Platform.OS === 'web' && typeof window !== 'undefined') {
          const params = new URLSearchParams(window.location.search);
          const codigoWeb = params.get('codigo');
          const errorWeb = params.get('error');

          if (codigoWeb || errorWeb) {
            window.history.replaceState({}, document.title, window.location.pathname);
          }

          if (errorWeb) {
            setOauthError({ message: errorWeb, detalles: [] });
          } else if (codigoWeb) {
            try {
              const data = await apiRequest(urlsGuardadas.authUrl, '/api/auth/oauth/token', {
                method: 'POST',
                body: { codigo: codigoWeb }
              });
              await guardarSesion(data.token, data.usuario);
              return;
            } catch (err) {
              setOauthError({ message: err.message, detalles: err.detalles || [] });
            }
          }
        }

        if (tokenGuardado) {
          setToken(tokenGuardado);
          if (usuarioGuardado) {
            setUsuario(JSON.parse(usuarioGuardado));
          }
        }
      } finally {
        setCargandoInicial(false);
      }
    })();
  }, [guardarSesion]);

  const cerrarSesion = useCallback(async () => {
    setToken(null);
    setUsuario(null);
    await Promise.all([
      AsyncStorage.removeItem(STORAGE_TOKEN_KEY),
      AsyncStorage.removeItem(STORAGE_USER_KEY)
    ]);
  }, []);

  const actualizarUrls = useCallback(async (nuevasUrls) => {
    const guardadas = await guardarUrlsServicios(nuevasUrls);
    setUrls(guardadas);
    return guardadas;
  }, []);

  const iniciarSesionCorreo = useCallback(
    async ({ correo, password }) => {
      const data = await apiRequest(urls.authUrl, '/api/auth/login', {
        method: 'POST',
        body: { correo, password }
      });
      await guardarSesion(data.token, data.usuario);
      return data;
    },
    [urls.authUrl, guardarSesion]
  );

  const registrarCuenta = useCallback(
    async ({ nombre, correo, password }) => {
      return apiRequest(urls.authUrl, '/api/auth/registro', {
        method: 'POST',
        body: { nombre, correo, password }
      });
    },
    [urls.authUrl]
  );

  const verificarCorreo = useCallback(
    async ({ correo, codigo }) => {
      return apiRequest(urls.authUrl, '/api/auth/verificar', {
        method: 'POST',
        body: { correo, codigo }
      });
    },
    [urls.authUrl]
  );

  const reenviarVerificacion = useCallback(
    async ({ correo }) => {
      return apiRequest(urls.authUrl, '/api/auth/reenviar-verificacion', {
        method: 'POST',
        body: { correo }
      });
    },
    [urls.authUrl]
  );

  const canjearCodigoOAuth = useCallback(
    async (codigo) => {
      const data = await apiRequest(urls.authUrl, '/api/auth/oauth/token', {
        method: 'POST',
        body: { codigo }
      });
      await guardarSesion(data.token, data.usuario);
      return data;
    },
    [urls.authUrl, guardarSesion]
  );

  const iniciarOAuth = useCallback(
    async (proveedor) => {
      setOauthError(null);

      try {
        const estadoProveedores = await apiRequest(urls.authUrl, '/api/auth/proveedores');
        if (estadoProveedores && estadoProveedores[proveedor] === false) {
          throw new ApiError(
            `El inicio de sesión con ${proveedor === 'google' ? 'Google' : 'Facebook'} no está configurado en el servidor.`,
            400
          );
        }
      } catch (err) {
        if (err instanceof ApiError && err.status === 400) {
          throw err;
        }
        // Si /proveedores no responde (version antigua), continuar flujo normal
      }

      if (Platform.OS === 'web' && typeof window !== 'undefined') {
        const returnUrl = `${window.location.origin}${window.location.pathname}`;
        const authStartUrl = `${urls.authUrl}/api/auth/${proveedor}?redirect_to=${encodeURIComponent(returnUrl)}`;
        window.location.assign(authStartUrl);
        return null;
      }

      const redirectUrl = Linking.createURL('auth');
      const authStartUrl = `${urls.authUrl}/api/auth/${proveedor}?redirect_to=${encodeURIComponent(redirectUrl)}`;
      const result = await WebBrowser.openAuthSessionAsync(authStartUrl, redirectUrl);

      if (result.type === 'cancel' || result.type === 'dismiss') {
        throw new ApiError('Inicio de sesión cancelado por el usuario.', 400);
      }

      if (result.type === 'success' && result.url) {
        const parsed = Linking.parse(result.url);
        const errorParam = parsed.queryParams?.error;
        if (errorParam) {
          throw new ApiError(String(errorParam), 400);
        }
        const codigo = parsed.queryParams?.codigo;
        if (!codigo) {
          throw new ApiError(
            'No se recibió el código OAuth en la URL de retorno.',
            400
          );
        }
        return canjearCodigoOAuth(String(codigo));
      }

      throw new ApiError('No fue posible completar la autenticación OAuth.', 400);
    },
    [urls.authUrl, canjearCodigoOAuth]
  );

  const refrescarPerfil = useCallback(async () => {
    if (!token) return null;
    try {
      const data = await apiRequest(urls.authUrl, '/api/auth/perfil', {
        method: 'GET',
        token
      });
      if (data?.usuario) {
        setUsuario(data.usuario);
        await AsyncStorage.setItem(STORAGE_USER_KEY, JSON.stringify(data.usuario));
      }
      return data.usuario;
    } catch (error) {
      if (error.status === 401) {
        await cerrarSesion();
      }
      throw error;
    }
  }, [token, urls.authUrl, cerrarSesion]);

  return (
    <AuthContext.Provider
      value={{
        cargandoInicial,
        token,
        usuario,
        urls,
        oauthError,
        limpiarOauthError: () => setOauthError(null),
        actualizarUrls,
        iniciarSesionCorreo,
        registrarCuenta,
        verificarCorreo,
        reenviarVerificacion,
        canjearCodigoOAuth,
        iniciarOAuth,
        refrescarPerfil,
        cerrarSesion
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth debe usarse dentro de AuthProvider');
  return ctx;
}
