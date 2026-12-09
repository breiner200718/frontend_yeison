import React, { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { AlertBanner, Card, InputField, PrimaryButton, SheetModal } from '../components/UI';
import { COLORS, RADIUS } from '../theme/tokens';

function AuthHeader({ title, subtitle, onOpenSettings }) {
  return (
    <View style={styles.hero}>
      <View style={styles.heroTopRow}>
        <View style={styles.brandRow}>
          <View style={styles.logoBadge}>
            <Ionicons name="people" size={22} color={COLORS.white} />
          </View>
          <Text style={styles.brandName}>PersonalHub</Text>
        </View>
        {onOpenSettings ? (
          <Pressable onPress={onOpenSettings} style={styles.settingsBtn} hitSlop={8}>
            <Ionicons name="server-outline" size={18} color="#CBD5E1" />
            <Text style={styles.settingsBtnText}>URLs</Text>
          </Pressable>
        ) : null}
      </View>
      <Text style={styles.heroTitle}>{title}</Text>
      <Text style={styles.heroSubtitle}>{subtitle}</Text>
    </View>
  );
}

export function ConfigurarUrlsModal({ visible, onClose }) {
  const { urls, actualizarUrls } = useAuth();
  const [authUrl, setAuthUrl] = useState(urls.authUrl);
  const [gestionUrl, setGestionUrl] = useState(urls.gestionUrl);
  const [reportesUrl, setReportesUrl] = useState(urls.reportesUrl);
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    if (visible) {
      setAuthUrl(urls.authUrl);
      setGestionUrl(urls.gestionUrl);
      setReportesUrl(urls.reportesUrl);
    }
  }, [visible, urls]);

  const guardar = async () => {
    setGuardando(true);
    try {
      await actualizarUrls({ authUrl, gestionUrl, reportesUrl });
      onClose();
    } finally {
      setGuardando(false);
    }
  };

  return (
    <SheetModal visible={visible} title="Direcciones de Microservicios" onClose={onClose}>
      <Text style={styles.helperParagraph}>
        Configura las URLs públicas de Render/Vercel o locales para conectar la app móvil con tus tres microservicios.
      </Text>
      <InputField
        label="Microservicio de Autenticación"
        value={authUrl}
        onChangeText={setAuthUrl}
        placeholder="https://srv-autenticacion.onrender.com"
        autoCapitalize="none"
        icon="shield-checkmark-outline"
      />
      <InputField
        label="Microservicio de Gestión de Personal"
        value={gestionUrl}
        onChangeText={setGestionUrl}
        placeholder="https://srv-gestion.onrender.com"
        autoCapitalize="none"
        icon="people-outline"
      />
      <InputField
        label="Microservicio de Reportes PDF"
        value={reportesUrl}
        onChangeText={setReportesUrl}
        placeholder="https://srv-reportes.onrender.com"
        autoCapitalize="none"
        icon="document-text-outline"
      />
      <PrimaryButton title="Guardar configuración" onPress={guardar} loading={guardando} icon="save-outline" />
    </SheetModal>
  );
}

export function AuthNavigator() {
  const [vista, setVista] = useState('login'); // 'login' | 'registro' | 'verificar'
  const [correoPendiente, setCorreoPendiente] = useState('');
  const [avisoVerificacion, setAvisoVerificacion] = useState(null);
  const [modalUrls, setModalUrls] = useState(false);

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: COLORS.bg }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      {vista === 'login' ? (
        <LoginScreen
          onIrRegistro={() => setVista('registro')}
          onIrVerificar={(correo = '') => {
            setCorreoPendiente(correo);
            setAvisoVerificacion(null);
            setVista('verificar');
          }}
          onAbrirUrls={() => setModalUrls(true)}
        />
      ) : null}

      {vista === 'registro' ? (
        <RegistroScreen
          onIrLogin={() => setVista('login')}
          onRegistrado={(correo, dataRegistro) => {
            setCorreoPendiente(correo);
            setAvisoVerificacion(
              dataRegistro?.correoEnviado === false
                ? {
                    type: 'warning',
                    message: dataRegistro.mensaje,
                    detalles: dataRegistro.detalleEnvio ? [dataRegistro.detalleEnvio] : []
                  }
                : {
                    type: 'success',
                    message: dataRegistro?.mensaje || 'Código enviado a tu correo.'
                  }
            );
            setVista('verificar');
          }}
        />
      ) : null}

      {vista === 'verificar' ? (
        <VerificarCorreoScreen
          correoInicial={correoPendiente}
          alertaInicial={avisoVerificacion}
          onVerificado={() => setVista('login')}
          onVolver={() => setVista('login')}
        />
      ) : null}

      <ConfigurarUrlsModal visible={modalUrls} onClose={() => setModalUrls(false)} />
    </KeyboardAvoidingView>
  );
}

function LoginScreen({ onIrRegistro, onIrVerificar, onAbrirUrls }) {
  const { iniciarSesionCorreo, iniciarOAuth, canjearCodigoOAuth, oauthError, limpiarOauthError } = useAuth();
  const [correo, setCorreo] = useState('');
  const [password, setPassword] = useState('');
  const [mostrarPassword, setMostrarPassword] = useState(false);
  const [cargando, setCargando] = useState(false);
  const [cargandoOAuth, setCargandoOAuth] = useState(null);
  const [error, setError] = useState(null);
  const [necesitaVerificar, setNecesitaVerificar] = useState(false);
  const [modalCodigoOAuth, setModalCodigoOAuth] = useState(false);
  const [codigoOAuthManual, setCodigoOAuthManual] = useState('');

  useEffect(() => {
    if (oauthError) {
      setError(oauthError);
      limpiarOauthError();
    }
  }, [oauthError, limpiarOauthError]);

  const handleLogin = async () => {
    setError(null);
    setNecesitaVerificar(false);
    setCargando(true);
    try {
      await iniciarSesionCorreo({ correo: correo.trim().toLowerCase(), password });
    } catch (err) {
      setError({ message: err.message, detalles: err.detalles });
      if (err.status === 403) {
        setNecesitaVerificar(true);
      }
    } finally {
      setCargando(false);
    }
  };

  const handleOAuth = async (proveedor) => {
    setError(null);
    setCargandoOAuth(proveedor);
    try {
      await iniciarOAuth(proveedor);
    } catch (err) {
      setError({ message: err.message, detalles: err.detalles });
    } finally {
      setCargandoOAuth(null);
    }
  };

  const handleCanjeManual = async () => {
    if (!codigoOAuthManual.trim()) return;
    setError(null);
    setCargando(true);
    try {
      await canjearCodigoOAuth(codigoOAuthManual.trim());
      setModalCodigoOAuth(false);
    } catch (err) {
      setError({ message: err.message, detalles: err.detalles });
    } finally {
      setCargando(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
      <AuthHeader
        title="Bienvenido de nuevo"
        subtitle="Inicia sesión para consultar el personal, gestionar contactos y generar reportes PDF."
        onOpenSettings={onAbrirUrls}
      />

      <View style={styles.bodyContainer}>
        <Card style={styles.authCard}>
          {error ? (
            <AlertBanner
              type="error"
              message={error.message}
              detalles={error.detalles}
              onClose={() => setError(null)}
            />
          ) : null}

          {necesitaVerificar ? (
            <PrimaryButton
              title="Verificar mi correo ahora"
              variant="outline"
              icon="mail-open-outline"
              onPress={() => onIrVerificar(correo.trim().toLowerCase())}
            />
          ) : null}

          <InputField
            label="Correo electrónico"
            value={correo}
            onChangeText={setCorreo}
            placeholder="nombre@empresa.com"
            keyboardType="email-address"
            autoCapitalize="none"
            icon="mail-outline"
          />

          <InputField
            label="Contraseña"
            value={password}
            onChangeText={setPassword}
            placeholder="Ingresa tu contraseña"
            secureTextEntry={!mostrarPassword}
            autoCapitalize="none"
            icon="lock-closed-outline"
            rightElement={
              <Pressable onPress={() => setMostrarPassword((prev) => !prev)} hitSlop={8}>
                <Ionicons
                  name={mostrarPassword ? 'eye-off-outline' : 'eye-outline'}
                  size={20}
                  color={COLORS.textMuted}
                />
              </Pressable>
            }
          />

          <PrimaryButton
            title="Iniciar sesión"
            onPress={handleLogin}
            loading={cargando}
            icon="log-in-outline"
          />

          <View style={styles.dividerRow}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>o continúa con</Text>
            <View style={styles.dividerLine} />
          </View>

          <View style={styles.oauthGrid}>
            <PrimaryButton
              title="Google"
              variant="google"
              icon="logo-google"
              loading={cargandoOAuth === 'google'}
              onPress={() => handleOAuth('google')}
              style={{ flex: 1 }}
            />
            <PrimaryButton
              title="Facebook"
              variant="facebook"
              icon="logo-facebook"
              loading={cargandoOAuth === 'facebook'}
              onPress={() => handleOAuth('facebook')}
              style={{ flex: 1 }}
            />
          </View>

          <View style={styles.linksRow}>
            <Pressable onPress={() => onIrVerificar(correo.trim().toLowerCase())}>
              <Text style={styles.linkText}>Tengo código de verificación</Text>
            </Pressable>
            <Pressable onPress={() => setModalCodigoOAuth(true)}>
              <Text style={styles.linkMuted}>Canjear código OAuth</Text>
            </Pressable>
          </View>
        </Card>

        <View style={styles.footerSwitch}>
          <Text style={styles.footerSwitchText}>¿Aún no tienes cuenta?</Text>
          <Pressable onPress={onIrRegistro}>
            <Text style={styles.footerSwitchLink}>Crear cuenta</Text>
          </Pressable>
        </View>
      </View>

      <SheetModal
        visible={modalCodigoOAuth}
        title="Canjear código OAuth"
        onClose={() => setModalCodigoOAuth(false)}
      >
        <Text style={styles.helperParagraph}>
          Si probaste Google o Facebook desde /api/auth/oauth/resultado, pega aquí el código recibido para obtener tu JWT.
        </Text>
        <InputField
          label="Código OAuth"
          value={codigoOAuthManual}
          onChangeText={setCodigoOAuthManual}
          placeholder="Pega el código de un solo uso"
          autoCapitalize="none"
          icon="key-outline"
        />
        <PrimaryButton title="Validar y entrar" onPress={handleCanjeManual} loading={cargando} />
      </SheetModal>
    </ScrollView>
  );
}

function RegistroScreen({ onIrLogin, onRegistrado }) {
  const { registrarCuenta } = useAuth();
  const [nombre, setNombre] = useState('');
  const [correo, setCorreo] = useState('');
  const [password, setPassword] = useState('');
  const [mostrarPassword, setMostrarPassword] = useState(false);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState(null);

  const reglasPassword = [
    { ok: password.length >= 8, label: 'Mínimo 8 caracteres' },
    { ok: /[A-ZÁÉÍÓÚÑ]/.test(password), label: 'Una mayúscula' },
    { ok: /[a-záéíóúñ]/.test(password), label: 'Una minúscula' },
    { ok: /[0-9]/.test(password), label: 'Un número' }
  ];

  const handleRegistro = async () => {
    setError(null);
    setCargando(true);
    try {
      const correoLimpio = correo.trim().toLowerCase();
      const dataRegistro = await registrarCuenta({ nombre, correo: correoLimpio, password });
      onRegistrado(correoLimpio, dataRegistro);
    } catch (err) {
      setError({ message: err.message, detalles: err.detalles });
    } finally {
      setCargando(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
      <AuthHeader
        title="Crear cuenta"
        subtitle="Te enviaremos un código de verificación de 6 dígitos a tu correo electrónico."
      />

      <View style={styles.bodyContainer}>
        <Card style={styles.authCard}>
          {error ? (
            <AlertBanner
              type="error"
              message={error.message}
              detalles={error.detalles}
              onClose={() => setError(null)}
            />
          ) : null}

          <InputField
            label="Nombre completo"
            value={nombre}
            onChangeText={setNombre}
            placeholder="Ej. Sofía Peña"
            icon="person-outline"
          />

          <InputField
            label="Correo electrónico"
            value={correo}
            onChangeText={setCorreo}
            placeholder="sofia@ejemplo.com"
            keyboardType="email-address"
            autoCapitalize="none"
            icon="mail-outline"
          />

          <InputField
            label="Contraseña"
            value={password}
            onChangeText={setPassword}
            placeholder="Crea una contraseña segura"
            secureTextEntry={!mostrarPassword}
            autoCapitalize="none"
            icon="lock-closed-outline"
            rightElement={
              <Pressable onPress={() => setMostrarPassword((prev) => !prev)} hitSlop={8}>
                <Ionicons
                  name={mostrarPassword ? 'eye-off-outline' : 'eye-outline'}
                  size={20}
                  color={COLORS.textMuted}
                />
              </Pressable>
            }
          />

          <View style={styles.rulesGrid}>
            {reglasPassword.map((r) => (
              <View key={r.label} style={styles.ruleItem}>
                <Ionicons
                  name={r.ok ? 'checkmark-circle' : 'ellipse-outline'}
                  size={15}
                  color={r.ok ? COLORS.success : COLORS.textMuted}
                />
                <Text style={[styles.ruleText, r.ok && { color: COLORS.success, fontWeight: '600' }]}>
                  {r.label}
                </Text>
              </View>
            ))}
          </View>

          <PrimaryButton
            title="Registrarme"
            onPress={handleRegistro}
            loading={cargando}
            icon="person-add-outline"
          />
        </Card>

        <View style={styles.footerSwitch}>
          <Text style={styles.footerSwitchText}>¿Ya tienes una cuenta?</Text>
          <Pressable onPress={onIrLogin}>
            <Text style={styles.footerSwitchLink}>Iniciar sesión</Text>
          </Pressable>
        </View>
      </View>
    </ScrollView>
  );
}

function VerificarCorreoScreen({ correoInicial, alertaInicial = null, onVerificado, onVolver }) {
  const { verificarCorreo, reenviarVerificacion } = useAuth();
  const [correo, setCorreo] = useState(correoInicial || '');
  const [codigo, setCodigo] = useState('');
  const [cargando, setCargando] = useState(false);
  const [reenviando, setReenviando] = useState(false);
  const [alerta, setAlerta] = useState(alertaInicial);

  const handleVerificar = async () => {
    setAlerta(null);
    setCargando(true);
    try {
      const data = await verificarCorreo({
        correo: correo.trim().toLowerCase(),
        codigo: codigo.trim()
      });
      setAlerta({ type: 'success', message: data.mensaje || 'Correo verificado correctamente.' });
      setTimeout(() => onVerificado(), 900);
    } catch (err) {
      setAlerta({ type: 'error', message: err.message, detalles: err.detalles });
    } finally {
      setCargando(false);
    }
  };

  const handleReenviar = async () => {
    setAlerta(null);
    setReenviando(true);
    try {
      const data = await reenviarVerificacion({ correo: correo.trim().toLowerCase() });
      setAlerta({
        type: data.correoEnviado === false ? 'warning' : 'success',
        message: data.mensaje,
        detalles: data.detalleEnvio ? [data.detalleEnvio] : []
      });
    } catch (err) {
      setAlerta({ type: 'error', message: err.message, detalles: err.detalles });
    } finally {
      setReenviando(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
      <AuthHeader
        title="Verificar correo"
        subtitle="Ingresa el código de 6 dígitos que enviamos a tu bandeja de entrada."
      />

      <View style={styles.bodyContainer}>
        <Card style={styles.authCard}>
          {alerta ? (
            <AlertBanner
              type={alerta.type}
              message={alerta.message}
              detalles={alerta.detalles}
              onClose={() => setAlerta(null)}
            />
          ) : null}

          <InputField
            label="Correo registrado"
            value={correo}
            onChangeText={setCorreo}
            placeholder="correo@ejemplo.com"
            keyboardType="email-address"
            autoCapitalize="none"
            icon="mail-outline"
          />

          <InputField
            label="Código de verificación (6 dígitos)"
            value={codigo}
            onChangeText={setCodigo}
            placeholder="123456"
            keyboardType="number-pad"
            icon="keypad-outline"
            helperText="Vence en 15 minutos y permite máximo 5 intentos."
          />

          <PrimaryButton
            title="Confirmar verificación"
            onPress={handleVerificar}
            loading={cargando}
            icon="checkmark-done-outline"
          />

          <PrimaryButton
            title="Reenviar nuevo código"
            variant="secondary"
            onPress={handleReenviar}
            loading={reenviando}
            icon="refresh-outline"
          />
        </Card>

        <View style={styles.footerSwitch}>
          <Pressable onPress={onVolver}>
            <Text style={styles.footerSwitchLink}>Volver al inicio de sesión</Text>
          </Pressable>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flexGrow: 1,
    paddingBottom: 32
  },
  hero: {
    backgroundColor: COLORS.bgDark,
    paddingTop: 52,
    paddingBottom: 48,
    paddingHorizontal: 22
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 18
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10
  },
  logoBadge: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center'
  },
  brandName: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.white,
    letterSpacing: 0.3
  },
  settingsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(255,255,255,0.1)'
  },
  settingsBtnText: {
    color: '#CBD5E1',
    fontSize: 12.5,
    fontWeight: '600'
  },
  heroTitle: {
    fontSize: 25,
    fontWeight: '800',
    color: COLORS.white
  },
  heroSubtitle: {
    fontSize: 14,
    color: '#94A3B8',
    marginTop: 6,
    lineHeight: 20
  },
  bodyContainer: {
    paddingHorizontal: 18,
    marginTop: -26,
    maxWidth: 520,
    width: '100%',
    alignSelf: 'center'
  },
  authCard: {
    gap: 14
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginVertical: 2
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: COLORS.border
  },
  dividerText: {
    fontSize: 12.5,
    color: COLORS.textMuted,
    fontWeight: '600'
  },
  oauthGrid: {
    flexDirection: 'row',
    gap: 10
  },
  linksRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 2
  },
  linkText: {
    fontSize: 13,
    color: COLORS.primary,
    fontWeight: '600'
  },
  linkMuted: {
    fontSize: 13,
    color: COLORS.textMuted,
    fontWeight: '600'
  },
  footerSwitch: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
    marginTop: 20
  },
  footerSwitchText: {
    fontSize: 14,
    color: COLORS.textSecondary
  },
  footerSwitchLink: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.primary
  },
  rulesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10
  },
  ruleItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    width: '47%'
  },
  ruleText: {
    fontSize: 12.5,
    color: COLORS.textMuted
  },
  helperParagraph: {
    fontSize: 13.5,
    color: COLORS.textSecondary,
    lineHeight: 19
  }
});
