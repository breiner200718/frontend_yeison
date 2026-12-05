import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Platform,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../services/apiClient';
import {
  AlertBanner,
  Card,
  EmptyState,
  InputField,
  PrimaryButton,
  SheetModal
} from '../components/UI';
import { COLORS, SHADOW } from '../theme/tokens';

function confirmar(titulo, mensaje, onConfirm) {
  if (Platform.OS === 'web') {
    if (window.confirm(`${titulo}\n\n${mensaje}`)) onConfirm();
    return;
  }
  Alert.alert(titulo, mensaje, [
    { text: 'Cancelar', style: 'cancel' },
    { text: 'Eliminar', style: 'destructive', onPress: onConfirm }
  ]);
}

export function RedesSocialesScreen() {
  const { token, urls, cerrarSesion } = useAuth();
  const [redes, setRedes] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [refrescando, setRefrescando] = useState(false);
  const [alerta, setAlerta] = useState(null);

  const [modalVisible, setModalVisible] = useState(false);
  const [editando, setEditando] = useState(null);
  const [nombre, setNombre] = useState('');
  const [urlBase, setUrlBase] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [errorForm, setErrorForm] = useState(null);

  const cargar = useCallback(
    async (refresh = false) => {
      if (refresh) setRefrescando(true);
      else setCargando(true);
      setAlerta(null);
      try {
        const data = await apiRequest(urls.gestionUrl, '/api/redes-sociales', { token });
        setRedes(data?.redesSociales || []);
      } catch (err) {
        if (err.status === 401) {
          cerrarSesion();
          return;
        }
        setAlerta({ type: 'error', message: err.message, detalles: err.detalles });
      } finally {
        setCargando(false);
        setRefrescando(false);
      }
    },
    [urls.gestionUrl, token, cerrarSesion]
  );

  useEffect(() => {
    cargar();
  }, [cargar]);

  const abrirCrear = () => {
    setEditando(null);
    setNombre('');
    setUrlBase('');
    setErrorForm(null);
    setModalVisible(true);
  };

  const abrirEditar = (red) => {
    setEditando(red);
    setNombre(red.nombre || '');
    setUrlBase(red.urlBase || '');
    setErrorForm(null);
    setModalVisible(true);
  };

  const guardar = async () => {
    setErrorForm(null);
    setGuardando(true);
    try {
      const body = { nombre, urlBase: urlBase.trim() || null };
      if (editando) {
        await apiRequest(urls.gestionUrl, `/api/redes-sociales/${editando.id}`, {
          method: 'PUT',
          token,
          body
        });
      } else {
        await apiRequest(urls.gestionUrl, '/api/redes-sociales', {
          method: 'POST',
          token,
          body
        });
      }
      setModalVisible(false);
      await cargar();
    } catch (err) {
      setErrorForm({ message: err.message, detalles: err.detalles });
    } finally {
      setGuardando(false);
    }
  };

  const eliminar = (red) => {
    confirmar('Eliminar red social', `¿Eliminar "${red.nombre}"?`, async () => {
      setAlerta(null);
      try {
        await apiRequest(urls.gestionUrl, `/api/redes-sociales/${red.id}`, {
          method: 'DELETE',
          token
        });
        setAlerta({ type: 'success', message: `Red social "${red.nombre}" eliminada.` });
        await cargar();
      } catch (err) {
        setAlerta({ type: 'error', message: err.message, detalles: err.detalles });
      }
    });
  };

  return (
    <View style={styles.container}>
      <View style={styles.headerBox}>
        <Text style={styles.title}>Redes Sociales</Text>
        <Text style={styles.subtitle}>Catálogo disponible para asociar perfiles del personal</Text>
        {alerta ? (
          <AlertBanner
            type={alerta.type}
            message={alerta.message}
            detalles={alerta.detalles}
            onClose={() => setAlerta(null)}
          />
        ) : null}
      </View>

      {cargando ? (
        <ActivityIndicator size="large" color={COLORS.primary} style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={redes}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={refrescando} onRefresh={() => cargar(true)} />}
          ListEmptyComponent={
            <EmptyState
              icon="share-social-outline"
              title="Sin redes sociales"
              subtitle="Agrega plataformas como LinkedIn, GitHub o Instagram."
            />
          }
          renderItem={({ item }) => (
            <Card style={styles.card}>
              <View style={styles.row}>
                <View style={styles.iconBadge}>
                  <Ionicons name="globe-outline" size={20} color={COLORS.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.redName}>{item.nombre}</Text>
                  <Text style={styles.redUrl} numberOfLines={1}>
                    {item.urlBase || 'Sin URL base registrada'}
                  </Text>
                </View>
                <Pressable onPress={() => abrirEditar(item)} hitSlop={8}>
                  <Ionicons name="create-outline" size={20} color={COLORS.primary} />
                </Pressable>
                <Pressable onPress={() => eliminar(item)} hitSlop={8}>
                  <Ionicons name="trash-outline" size={20} color={COLORS.danger} />
                </Pressable>
              </View>
            </Card>
          )}
        />
      )}

      <Pressable onPress={abrirCrear} style={styles.fab}>
        <Ionicons name="add" size={28} color={COLORS.white} />
      </Pressable>

      <SheetModal
        visible={modalVisible}
        title={editando ? 'Editar red social' : 'Nueva red social'}
        onClose={() => setModalVisible(false)}
      >
        {errorForm ? (
          <AlertBanner
            type="error"
            message={errorForm.message}
            detalles={errorForm.detalles}
            onClose={() => setErrorForm(null)}
          />
        ) : null}

        <InputField
          label="Nombre de la red *"
          value={nombre}
          onChangeText={setNombre}
          placeholder="Ej. LinkedIn"
        />
        <InputField
          label="URL base (opcional, http:// o https://)"
          value={urlBase}
          onChangeText={setUrlBase}
          placeholder="https://www.linkedin.com"
          autoCapitalize="none"
        />
        <PrimaryButton
          title={editando ? 'Guardar cambios' : 'Crear red social'}
          onPress={guardar}
          loading={guardando}
        />
      </SheetModal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg
  },
  headerBox: {
    paddingHorizontal: 18,
    paddingTop: 14,
    paddingBottom: 10,
    gap: 8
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
  list: {
    paddingHorizontal: 18,
    paddingBottom: 95,
    gap: 10
  },
  card: {
    paddingVertical: 14
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12
  },
  iconBadge: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: COLORS.primarySoft,
    alignItems: 'center',
    justifyContent: 'center'
  },
  redName: {
    fontSize: 15.5,
    fontWeight: '700',
    color: COLORS.text
  },
  redUrl: {
    fontSize: 13,
    color: COLORS.textMuted,
    marginTop: 2
  },
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOW.floating
  }
});
