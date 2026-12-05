import React, { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { AuthProvider, useAuth } from './src/context/AuthContext';
import { AuthNavigator } from './src/screens/AuthScreens';
import { PersonasScreen } from './src/screens/PersonasScreen';
import { RedesSocialesScreen } from './src/screens/RedesSocialesScreen';
import { ReportesScreen } from './src/screens/ReportesScreen';
import { PerfilScreen } from './src/screens/PerfilScreen';
import { COLORS } from './src/theme/tokens';

const TABS = [
  { id: 'personas', label: 'Personal', icon: 'people-outline', activeIcon: 'people' },
  { id: 'redes', label: 'Redes', icon: 'share-social-outline', activeIcon: 'share-social' },
  { id: 'reportes', label: 'Reporte PDF', icon: 'document-text-outline', activeIcon: 'document-text' },
  { id: 'perfil', label: 'Cuenta', icon: 'person-circle-outline', activeIcon: 'person-circle' }
];

function AppShell() {
  const { cargandoInicial, token } = useAuth();
  const [tabActiva, setTabActiva] = useState('personas');

  if (cargandoInicial) {
    return (
      <View style={styles.splash}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.splashText}>Cargando sesión...</Text>
      </View>
    );
  }

  if (!token) {
    return <AuthNavigator />;
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <View style={styles.topHeader}>
        <View style={styles.brandBadge}>
          <Ionicons name="people" size={16} color={COLORS.white} />
        </View>
        <Text style={styles.topHeaderTitle}>PersonalHub</Text>
      </View>

      <View style={styles.mainContent}>
        {tabActiva === 'personas' ? <PersonasScreen /> : null}
        {tabActiva === 'redes' ? <RedesSocialesScreen /> : null}
        {tabActiva === 'reportes' ? <ReportesScreen /> : null}
        {tabActiva === 'perfil' ? <PerfilScreen /> : null}
      </View>

      <View style={styles.tabBar}>
        {TABS.map((tab) => {
          const activa = tabActiva === tab.id;
          return (
            <Pressable
              key={tab.id}
              onPress={() => setTabActiva(tab.id)}
              style={styles.tabBtn}
            >
              <Ionicons
                name={activa ? tab.activeIcon : tab.icon}
                size={22}
                color={activa ? COLORS.primary : COLORS.textMuted}
              />
              <Text style={[styles.tabLabel, activa && styles.tabLabelActive]}>{tab.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <AuthProvider>
        <AppShell />
      </AuthProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  splash: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.bg,
    gap: 10
  },
  splashText: {
    fontSize: 14,
    color: COLORS.textMuted
  },
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.surface
  },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 18,
    paddingVertical: 12,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border
  },
  brandBadge: {
    width: 30,
    height: 30,
    borderRadius: 9,
    backgroundColor: COLORS.bgDark,
    alignItems: 'center',
    justifyContent: 'center'
  },
  topHeaderTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.text
  },
  mainContent: {
    flex: 1,
    backgroundColor: COLORS.bg
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 8,
    paddingBottom: 6
  },
  tabBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3
  },
  tabLabel: {
    fontSize: 11.5,
    fontWeight: '600',
    color: COLORS.textMuted
  },
  tabLabelActive: {
    color: COLORS.primary,
    fontWeight: '700'
  }
});
