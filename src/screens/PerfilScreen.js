import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { AlertBanner, Badge, Card, PrimaryButton } from '../components/UI';
import { ConfigurarUrlsModal } from './AuthScreens';
import { COLORS, RADIUS } from '../theme/tokens';

export function PerfilScreen() {
  const { usuario, urls, refrescarPerfil, cerrarSesion } = useAuth();
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState(null);
  const [modalUrls, setModalUrls] = useState(false);

  useEffect(() => {
    (async () => {
      setCargando(true);
      try {
        await refrescarPerfil();
      } catch (err) {
        if (err.status !== 401) {
          setError({ message: err.message, detalles: err.detalles });
        }
      } finally {
        setCargando(false);
      }
    })();
  }, [refrescarPerfil]);

  const iniciales = (usuario?.nombre || usuario?.correo || 'U')
    .split(' ')
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Mi Cuenta</Text>

      {error ? (
        <AlertBanner
          type="error"
          message={error.message}
          detalles={error.detalles}
          onClose={() => setError(null)}
        />
      ) : null}

      <Card style={styles.profileCard}>
        <View style={styles.avatarLg}>
          <Text style={styles.avatarLgText}>{iniciales}</Text>
        </View>
        <Text style={styles.name}>{usuario?.nombre || 'Usuario'}</Text>
        <Text style={styles.email}>{usuario?.correo || '—'}</Text>

        <View style={styles.badgesRow}>
          <Badge
            label={usuario?.verificada ? 'Cuenta verificada' : 'Pendiente'}
            tone={usuario?.verificada ? 'success' : 'warning'}
            icon="checkmark-circle-outline"
          />
          {Array.isArray(usuario?.metodosAcceso)
            ? usuario.metodosAcceso.map((m) => (
                <Badge key={m} label={`Acceso: ${m}`} tone="primary" />
              ))
            : null}
        </View>
      </Card>

      <Card style={styles.urlsCard}>
        <View style={styles.cardHeaderRow}>
          <Ionicons name="server-outline" size={18} color={COLORS.primary} />
          <Text style={styles.sectionTitle}>Microservicios conectados</Text>
        </View>

        <View style={styles.urlItem}>
          <Text style={styles.urlLabel}>Autenticación</Text>
          <Text style={styles.urlValue}>{urls.authUrl}</Text>
        </View>
        <View style={styles.urlItem}>
          <Text style={styles.urlLabel}>Gestión de personal</Text>
          <Text style={styles.urlValue}>{urls.gestionUrl}</Text>
        </View>
        <View style={styles.urlItem}>
          <Text style={styles.urlLabel}>Reportes PDF</Text>
          <Text style={styles.urlValue}>{urls.reportesUrl}</Text>
        </View>

        <PrimaryButton
          title="Editar URLs de servidores"
          variant="secondary"
          icon="settings-outline"
          onPress={() => setModalUrls(true)}
        />
      </Card>

      <PrimaryButton
        title="Refrescar perfil"
        variant="outline"
        icon="refresh-outline"
        loading={cargando}
        onPress={() => refrescarPerfil().catch(() => {})}
      />

      <PrimaryButton
        title="Cerrar sesión"
        variant="danger"
        icon="log-out-outline"
        onPress={cerrarSesion}
      />

      <ConfigurarUrlsModal visible={modalUrls} onClose={() => setModalUrls(false)} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg
  },
  content: {
    padding: 18,
    paddingBottom: 36,
    gap: 14
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.text
  },
  profileCard: {
    alignItems: 'center',
    gap: 8,
    paddingVertical: 24
  },
  avatarLg: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: COLORS.bgDark,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4
  },
  avatarLgText: {
    color: COLORS.white,
    fontSize: 24,
    fontWeight: '800'
  },
  name: {
    fontSize: 19,
    fontWeight: '800',
    color: COLORS.text
  },
  email: {
    fontSize: 14,
    color: COLORS.textSecondary
  },
  badgesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
    marginTop: 6
  },
  urlsCard: {
    gap: 12
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8
  },
  sectionTitle: {
    fontSize: 15.5,
    fontWeight: '700',
    color: COLORS.text
  },
  urlItem: {
    backgroundColor: COLORS.surfaceMuted,
    padding: 10,
    borderRadius: RADIUS.sm,
    gap: 2
  },
  urlLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textMuted
  },
  urlValue: {
    fontSize: 13,
    color: COLORS.text
  }
});
