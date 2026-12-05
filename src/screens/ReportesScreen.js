import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { descargarYCompartirReportePdf } from '../services/apiClient';
import { AlertBanner, Badge, Card, PrimaryButton } from '../components/UI';
import { COLORS, RADIUS } from '../theme/tokens';

const CARACTERISTICAS = [
  'Encabezado con título, fecha y hora exacta, solicitante y total de personas activas.',
  'Datos completos de cada persona: nombre completo, fecha de nacimiento, edad calculada y ciudad.',
  'Listado de teléfonos (número, tipo y estado activo/inactivo) o "Sin registros".',
  'Perfiles en redes sociales (nombre de la red y enlace) o "Sin registros".',
  'Paginación automática ("Página X de Y") con soporte completo de tildes y eñes.'
];

export function ReportesScreen() {
  const { token, usuario, urls, cerrarSesion } = useAuth();
  const [generando, setGenerando] = useState(false);
  const [alerta, setAlerta] = useState(null);

  const handleDescargar = async () => {
    setAlerta(null);
    setGenerando(true);
    try {
      const resultado = await descargarYCompartirReportePdf(urls.reportesUrl, token);
      setAlerta({
        type: 'success',
        message:
          resultado.modo === 'web'
            ? `Descarga iniciada: ${resultado.nombreArchivo}`
            : `PDF generado correctamente: ${resultado.nombreArchivo}`
      });
    } catch (err) {
      if (err.status === 401) {
        cerrarSesion();
        return;
      }
      setAlerta({ type: 'error', message: err.message, detalles: err.detalles });
    } finally {
      setGenerando(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Reporte en PDF</Text>
      <Text style={styles.subtitle}>
        Generado en tiempo real por srv-reportes consultando srv-gestion por HTTPS.
      </Text>

      {alerta ? (
        <AlertBanner
          type={alerta.type}
          message={alerta.message}
          detalles={alerta.detalles}
          onClose={() => setAlerta(null)}
        />
      ) : null}

      <Card style={styles.heroCard}>
        <View style={styles.pdfIconBox}>
          <Ionicons name="document-text" size={34} color={COLORS.primary} />
        </View>
        <Text style={styles.heroTitle}>Reporte General de Personal</Text>
        <Text style={styles.heroMeta}>Solicitante: {usuario?.correo || 'Usuario autenticado'}</Text>
        <Badge label="Formato PDF · pdfkit" tone="primary" icon="shield-checkmark-outline" />

        <View style={styles.listBox}>
          {CARACTERISTICAS.map((item, idx) => (
            <View key={idx} style={styles.featureRow}>
              <Ionicons name="checkmark-circle" size={16} color={COLORS.success} style={{ marginTop: 2 }} />
              <Text style={styles.featureText}>{item}</Text>
            </View>
          ))}
        </View>

        <PrimaryButton
          title={generando ? 'Generando PDF...' : 'Generar y descargar PDF'}
          onPress={handleDescargar}
          loading={generando}
          icon="download-outline"
        />
      </Card>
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
  subtitle: {
    fontSize: 13.5,
    color: COLORS.textMuted
  },
  heroCard: {
    gap: 12,
    alignItems: 'flex-start'
  },
  pdfIconBox: {
    width: 60,
    height: 60,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.primarySoft,
    alignItems: 'center',
    justifyContent: 'center'
  },
  heroTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: COLORS.text
  },
  heroMeta: {
    fontSize: 13.5,
    color: COLORS.textSecondary
  },
  listBox: {
    width: '100%',
    backgroundColor: COLORS.surfaceMuted,
    borderRadius: RADIUS.md,
    padding: 14,
    gap: 10,
    marginVertical: 4
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8
  },
  featureText: {
    flex: 1,
    fontSize: 13,
    color: COLORS.textSecondary,
    lineHeight: 18
  }
});
