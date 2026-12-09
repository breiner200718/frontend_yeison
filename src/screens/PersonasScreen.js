import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Linking,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../services/apiClient';
import {
  AlertBanner,
  Badge,
  Card,
  EmptyState,
  InputField,
  PrimaryButton,
  SheetModal
} from '../components/UI';
import { COLORS, RADIUS, SHADOW } from '../theme/tokens';

const TIPOS_TELEFONO = ['Celular', 'Fijo', 'Trabajo', 'Otro'];

function construirUrlSugeridaRed(red) {
  if (!red) return '';
  const base = typeof red.urlBase === 'string' ? red.urlBase.trim() : '';
  if (base) {
    return base.endsWith('/') ? base : `${base}/`;
  }
  const slug = String(red.nombre || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]/g, '');
  return slug ? `https://www.${slug}.com/` : 'https://';
}

function obtenerIniciales(persona) {
  const a = persona.primerNombre?.[0] || '';
  const b = persona.primerApellido?.[0] || '';
  return (a + b).toUpperCase() || 'P';
}

function confirmarAccion(titulo, mensaje, onConfirm) {
  if (Platform.OS === 'web') {
    if (window.confirm(`${titulo}\n\n${mensaje}`)) {
      onConfirm();
    }
    return;
  }
  Alert.alert(titulo, mensaje, [
    { text: 'Cancelar', style: 'cancel' },
    { text: 'Eliminar', style: 'destructive', onPress: onConfirm }
  ]);
}

export function PersonasScreen() {
  const { token, urls, cerrarSesion } = useAuth();
  const [personas, setPersonas] = useState([]);
  const [redes, setRedes] = useState([]);
  const [busqueda, setBusqueda] = useState('');
  const [cargando, setCargando] = useState(true);
  const [refrescando, setRefrescando] = useState(false);
  const [error, setError] = useState(null);

  // Vista de detalle de una persona seleccionada
  const [personaSeleccionadaId, setPersonaSeleccionadaId] = useState(null);
  const [detalleRefreshKey, setDetalleRefreshKey] = useState(0);

  // Modal crear/editar persona
  const [modalPersona, setModalPersona] = useState(false);
  const [personaEditando, setPersonaEditando] = useState(null);
  const [formPersona, setFormPersona] = useState({
    primerNombre: '',
    segundoNombre: '',
    primerApellido: '',
    segundoApellido: '',
    fechaNacimiento: '',
    ciudad: ''
  });
  const [guardandoPersona, setGuardandoPersona] = useState(false);
  const [errorFormPersona, setErrorFormPersona] = useState(null);

  const cargarDatos = useCallback(
    async (esRefresh = false) => {
      if (esRefresh) setRefrescando(true);
      else setCargando(true);
      setError(null);
      try {
        const [dataUsuarios, dataRedes] = await Promise.all([
          apiRequest(urls.gestionUrl, '/api/usuarios', { token }),
          apiRequest(urls.gestionUrl, '/api/redes-sociales', { token })
        ]);
        setPersonas(dataUsuarios?.usuarios || []);
        setRedes(dataRedes?.redesSociales || []);
      } catch (err) {
        if (err.status === 401) {
          cerrarSesion();
          return;
        }
        setError({ message: err.message, detalles: err.detalles });
      } finally {
        setCargando(false);
        setRefrescando(false);
      }
    },
    [urls.gestionUrl, token, cerrarSesion]
  );

  useEffect(() => {
    cargarDatos();
  }, [cargarDatos]);

  const personasFiltradas = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    if (!q) return personas;
    return personas.filter(
      (p) =>
        p.nombreCompleto?.toLowerCase().includes(q) ||
        p.ciudad?.toLowerCase().includes(q)
    );
  }, [personas, busqueda]);

  const abrirModalCrear = () => {
    setPersonaEditando(null);
    setFormPersona({
      primerNombre: '',
      segundoNombre: '',
      primerApellido: '',
      segundoApellido: '',
      fechaNacimiento: '',
      ciudad: ''
    });
    setErrorFormPersona(null);
    setModalPersona(true);
  };

  const abrirModalEditar = (persona) => {
    setPersonaEditando(persona);
    setFormPersona({
      primerNombre: persona.primerNombre || '',
      segundoNombre: persona.segundoNombre || '',
      primerApellido: persona.primerApellido || '',
      segundoApellido: persona.segundoApellido || '',
      fechaNacimiento: persona.fechaNacimiento || '',
      ciudad: persona.ciudad || ''
    });
    setErrorFormPersona(null);
    setModalPersona(true);
  };

  const guardarPersona = async () => {
    setErrorFormPersona(null);
    setGuardandoPersona(true);
    try {
      const payload = {
        primerNombre: formPersona.primerNombre.trim(),
        segundoNombre: formPersona.segundoNombre.trim() || null,
        primerApellido: formPersona.primerApellido.trim(),
        segundoApellido: formPersona.segundoApellido.trim() || null,
        fechaNacimiento: formPersona.fechaNacimiento.trim(),
        ciudad: formPersona.ciudad.trim()
      };

      if (personaEditando) {
        await apiRequest(urls.gestionUrl, `/api/usuarios/${personaEditando.id}`, {
          method: 'PUT',
          token,
          body: payload
        });
      } else {
        await apiRequest(urls.gestionUrl, '/api/usuarios', {
          method: 'POST',
          token,
          body: payload
        });
      }

      setModalPersona(false);
      await cargarDatos();
      if (personaSeleccionadaId !== null) {
        setDetalleRefreshKey((k) => k + 1);
      }
    } catch (err) {
      setErrorFormPersona({ message: err.message, detalles: err.detalles });
    } finally {
      setGuardandoPersona(false);
    }
  };

  return (
    <View style={styles.container}>
      {personaSeleccionadaId !== null ? (
        <PersonaDetalleView
          usuarioId={personaSeleccionadaId}
          refreshKey={detalleRefreshKey}
          redesDisponibles={redes}
          onVolver={() => {
            setPersonaSeleccionadaId(null);
            cargarDatos();
          }}
          onEditarPersona={abrirModalEditar}
        />
      ) : (
        <>
      <View style={styles.topSection}>
        <View style={styles.statsBar}>
          <View>
            <Text style={styles.screenTitle}>Personal Registrado</Text>
            <Text style={styles.screenSubtitle}>
              {personas.length} {personas.length === 1 ? 'persona activa' : 'personas activas'}
            </Text>
          </View>
          <Pressable onPress={() => cargarDatos(true)} style={styles.iconCircleBtn}>
            <Ionicons name="refresh" size={18} color={COLORS.primary} />
          </Pressable>
        </View>

        <View style={styles.searchBox}>
          <Ionicons name="search-outline" size={18} color={COLORS.textMuted} />
          <TextInput
            value={busqueda}
            onChangeText={setBusqueda}
            placeholder="Buscar por nombre o ciudad..."
            placeholderTextColor={COLORS.textMuted}
            style={styles.searchInput}
          />
          {busqueda ? (
            <Pressable onPress={() => setBusqueda('')}>
              <Ionicons name="close-circle" size={18} color={COLORS.textMuted} />
            </Pressable>
          ) : null}
        </View>

        {error ? (
          <AlertBanner
            type="error"
            message={error.message}
            detalles={error.detalles}
            onClose={() => setError(null)}
          />
        ) : null}
      </View>

      {cargando ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Cargando personal...</Text>
        </View>
      ) : (
        <FlatList
          data={personasFiltradas}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl refreshing={refrescando} onRefresh={() => cargarDatos(true)} />
          }
          ListEmptyComponent={
            <EmptyState
              icon="people-outline"
              title="Sin personas para mostrar"
              subtitle="Registra una nueva persona con el botón + o ajusta tu búsqueda."
            />
          }
          renderItem={({ item }) => (
            <Pressable onPress={() => setPersonaSeleccionadaId(item.id)}>
              <Card style={styles.personCard}>
                <View style={styles.personRow}>
                  <View style={styles.avatar}>
                    <Text style={styles.avatarText}>{obtenerIniciales(item)}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.personName}>{item.nombreCompleto}</Text>
                    <Text style={styles.personMeta}>
                      {item.ciudad} · {item.edad} años · Nac. {item.fechaNacimiento}
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color={COLORS.textMuted} />
                </View>

                <View style={styles.badgeRow}>
                  <Badge
                    label={`${item.telefonos?.length || 0} tel.`}
                    tone="primary"
                    icon="call-outline"
                  />
                  <Badge
                    label={`${item.perfilesSociales?.length || 0} perfiles`}
                    tone="neutral"
                    icon="share-social-outline"
                  />
                </View>
              </Card>
            </Pressable>
          )}
        />
      )}

      <Pressable onPress={abrirModalCrear} style={styles.fab}>
        <Ionicons name="add" size={28} color={COLORS.white} />
      </Pressable>
        </>
      )}

      <SheetModal
        visible={modalPersona}
        title={personaEditando ? 'Editar persona' : 'Nueva persona'}
        onClose={() => setModalPersona(false)}
      >
        {errorFormPersona ? (
          <AlertBanner
            type="error"
            message={errorFormPersona.message}
            detalles={errorFormPersona.detalles}
            onClose={() => setErrorFormPersona(null)}
          />
        ) : null}

        <InputField
          label="Primer nombre *"
          value={formPersona.primerNombre}
          onChangeText={(v) => setFormPersona((s) => ({ ...s, primerNombre: v }))}
          placeholder="Ej. Sofía"
        />
        <InputField
          label="Segundo nombre"
          value={formPersona.segundoNombre}
          onChangeText={(v) => setFormPersona((s) => ({ ...s, segundoNombre: v }))}
          placeholder="Opcional"
        />
        <InputField
          label="Primer apellido *"
          value={formPersona.primerApellido}
          onChangeText={(v) => setFormPersona((s) => ({ ...s, primerApellido: v }))}
          placeholder="Ej. Peña"
        />
        <InputField
          label="Segundo apellido"
          value={formPersona.segundoApellido}
          onChangeText={(v) => setFormPersona((s) => ({ ...s, segundoApellido: v }))}
          placeholder="Opcional"
        />
        <InputField
          label="Fecha de nacimiento (AAAA-MM-DD) *"
          value={formPersona.fechaNacimiento}
          onChangeText={(v) => setFormPersona((s) => ({ ...s, fechaNacimiento: v }))}
          placeholder="1995-04-18"
          autoCapitalize="none"
          helperText="La edad se calcula automáticamente en el servidor."
        />
        <InputField
          label="Ciudad *"
          value={formPersona.ciudad}
          onChangeText={(v) => setFormPersona((s) => ({ ...s, ciudad: v }))}
          placeholder="Ej. Bogotá"
        />
        <PrimaryButton
          title={personaEditando ? 'Guardar cambios' : 'Registrar persona'}
          onPress={guardarPersona}
          loading={guardandoPersona}
          icon="checkmark-circle-outline"
        />
      </SheetModal>
    </View>
  );
}

function PersonaDetalleView({ usuarioId, refreshKey = 0, redesDisponibles, onVolver, onEditarPersona }) {
  const { token, urls } = useAuth();
  const [persona, setPersona] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [alerta, setAlerta] = useState(null);

  // Modal Telefono
  const [modalTel, setModalTel] = useState(false);
  const [telEditando, setTelEditando] = useState(null);
  const [formTel, setFormTel] = useState({ numero: '', tipo: 'Celular', activo: true });
  const [guardandoTel, setGuardandoTel] = useState(false);
  const [errorTel, setErrorTel] = useState(null);

  // Modal Perfil Social
  const [modalPerfil, setModalPerfil] = useState(false);
  const [perfilEditando, setPerfilEditando] = useState(null);
  const [formPerfil, setFormPerfil] = useState({
    redSocialId: redesDisponibles[0]?.id || null,
    urlPerfil: ''
  });
  const [guardandoPerfil, setGuardandoPerfil] = useState(false);
  const [errorPerfil, setErrorPerfil] = useState(null);

  const cargarDetalle = useCallback(async () => {
    setCargando(true);
    setAlerta(null);
    try {
      const data = await apiRequest(urls.gestionUrl, `/api/usuarios/${usuarioId}`, { token });
      setPersona(data.usuario);
    } catch (err) {
      setAlerta({ type: 'error', message: err.message, detalles: err.detalles });
    } finally {
      setCargando(false);
    }
  }, [urls.gestionUrl, usuarioId, token]);

  useEffect(() => {
    cargarDetalle();
  }, [cargarDetalle, refreshKey]);

  const eliminarPersona = () => {
    confirmarAccion(
      'Eliminar persona',
      `¿Deseas dar de baja a ${persona?.nombreCompleto}? Se aplicará borrado lógico.`,
      async () => {
        try {
          await apiRequest(urls.gestionUrl, `/api/usuarios/${usuarioId}`, {
            method: 'DELETE',
            token
          });
          onVolver();
        } catch (err) {
          setAlerta({ type: 'error', message: err.message, detalles: err.detalles });
        }
      }
    );
  };

  const abrirNuevoTelefono = () => {
    setTelEditando(null);
    setFormTel({ numero: '', tipo: 'Celular', activo: true });
    setErrorTel(null);
    setModalTel(true);
  };

  const abrirEditarTelefono = (tel) => {
    setTelEditando(tel);
    setFormTel({ numero: tel.numero, tipo: tel.tipo, activo: Boolean(tel.activo) });
    setErrorTel(null);
    setModalTel(true);
  };

  const guardarTelefono = async () => {
    setGuardandoTel(true);
    setErrorTel(null);
    try {
      const body = { usuarioId, ...formTel, numero: formTel.numero.trim() };
      if (telEditando) {
        await apiRequest(urls.gestionUrl, `/api/telefonos/${telEditando.id}`, {
          method: 'PUT',
          token,
          body
        });
      } else {
        await apiRequest(urls.gestionUrl, '/api/telefonos', {
          method: 'POST',
          token,
          body
        });
      }
      setModalTel(false);
      await cargarDetalle();
    } catch (err) {
      setErrorTel({ message: err.message, detalles: err.detalles });
    } finally {
      setGuardandoTel(false);
    }
  };

  const eliminarTelefono = (tel) => {
    confirmarAccion('Eliminar teléfono', `¿Eliminar ${tel.numero}?`, async () => {
      try {
        await apiRequest(urls.gestionUrl, `/api/telefonos/${tel.id}`, {
          method: 'DELETE',
          token
        });
        await cargarDetalle();
      } catch (err) {
        setAlerta({ type: 'error', message: err.message, detalles: err.detalles });
      }
    });
  };

  const idsRedesVinculadas = useMemo(
    () => new Set((persona?.perfilesSociales || []).map((p) => p.redSocialId)),
    [persona]
  );

  const seleccionarRedPerfil = (red) => {
    setErrorPerfil(null);
    setFormPerfil({
      redSocialId: red.id,
      urlPerfil: construirUrlSugeridaRed(red)
    });
  };

  const abrirNuevoPerfil = () => {
    setPerfilEditando(null);
    setErrorPerfil(null);
    const redDisponible =
      redesDisponibles.find((r) => !idsRedesVinculadas.has(r.id)) || redesDisponibles[0] || null;
    setFormPerfil({
      redSocialId: redDisponible?.id || null,
      urlPerfil: construirUrlSugeridaRed(redDisponible)
    });
    setModalPerfil(true);
  };

  const abrirEditarPerfil = (perfil) => {
    setPerfilEditando(perfil);
    setErrorPerfil(null);
    setFormPerfil({ redSocialId: perfil.redSocialId, urlPerfil: perfil.urlPerfil });
    setModalPerfil(true);
  };

  const guardarPerfil = async () => {
    setGuardandoPerfil(true);
    setErrorPerfil(null);
    try {
      const urlLimpia = formPerfil.urlPerfil.trim();
      if (perfilEditando) {
        await apiRequest(
          urls.gestionUrl,
          `/api/perfiles-sociales/${perfilEditando.redSocialId}/${usuarioId}`,
          {
            method: 'PUT',
            token,
            body: { urlPerfil: urlLimpia }
          }
        );
      } else {
        await apiRequest(urls.gestionUrl, '/api/perfiles-sociales', {
          method: 'POST',
          token,
          body: {
            usuarioId,
            redSocialId: formPerfil.redSocialId,
            urlPerfil: urlLimpia
          }
        });
      }
      setModalPerfil(false);
      await cargarDetalle();
    } catch (err) {
      setErrorPerfil({ message: err.message, detalles: err.detalles });
    } finally {
      setGuardandoPerfil(false);
    }
  };

  const eliminarPerfil = (perfil) => {
    confirmarAccion(
      'Eliminar perfil social',
      `¿Eliminar el perfil de ${perfil.redSocialNombre || 'esta red'}?`,
      async () => {
        try {
          await apiRequest(
            urls.gestionUrl,
            `/api/perfiles-sociales/${perfil.redSocialId}/${usuarioId}`,
            { method: 'DELETE', token }
          );
          await cargarDetalle();
        } catch (err) {
          setAlerta({ type: 'error', message: err.message, detalles: err.detalles });
        }
      }
    );
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.detailScroll}>
      <View style={styles.detailHeaderRow}>
        <Pressable onPress={onVolver} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={18} color={COLORS.text} />
          <Text style={styles.backText}>Volver</Text>
        </Pressable>
        {persona ? (
          <View style={styles.detailActions}>
            <Pressable onPress={() => onEditarPersona(persona)} style={styles.iconCircleBtn}>
              <Ionicons name="create-outline" size={18} color={COLORS.primary} />
            </Pressable>
            <Pressable
              onPress={eliminarPersona}
              style={[styles.iconCircleBtn, { backgroundColor: COLORS.dangerSoft }]}
            >
              <Ionicons name="trash-outline" size={18} color={COLORS.danger} />
            </Pressable>
          </View>
        ) : null}
      </View>

      {alerta ? (
        <AlertBanner
          type={alerta.type}
          message={alerta.message}
          detalles={alerta.detalles}
          onClose={() => setAlerta(null)}
        />
      ) : null}

      {cargando ? (
        <ActivityIndicator size="large" color={COLORS.primary} style={{ marginTop: 40 }} />
      ) : persona ? (
        <>
          <Card style={styles.heroPersonCard}>
            <View style={styles.personRow}>
              <View style={[styles.avatar, { width: 54, height: 54, borderRadius: 27 }]}>
                <Text style={[styles.avatarText, { fontSize: 18 }]}>
                  {obtenerIniciales(persona)}
                </Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.detailName}>{persona.nombreCompleto}</Text>
                <Text style={styles.personMeta}>
                  {persona.ciudad} · {persona.edad} años
                </Text>
                <Text style={styles.personMeta}>Nacimiento: {persona.fechaNacimiento}</Text>
              </View>
            </View>
          </Card>

          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Teléfonos ({persona.telefonos?.length || 0})</Text>
            <Pressable onPress={abrirNuevoTelefono} style={styles.smallAddBtn}>
              <Ionicons name="add" size={16} color={COLORS.white} />
              <Text style={styles.smallAddText}>Agregar</Text>
            </Pressable>
          </View>

          <Card style={{ gap: 10 }}>
            {persona.telefonos?.length ? (
              persona.telefonos.map((tel) => (
                <View key={tel.id} style={styles.subItemRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.subItemTitle}>{tel.numero}</Text>
                    <View style={styles.badgeRow}>
                      <Badge label={tel.tipo} tone="primary" />
                      <Badge
                        label={tel.activo ? 'Activo' : 'Inactivo'}
                        tone={tel.activo ? 'success' : 'neutral'}
                      />
                    </View>
                  </View>
                  <Pressable onPress={() => abrirEditarTelefono(tel)} hitSlop={8}>
                    <Ionicons name="create-outline" size={19} color={COLORS.primary} />
                  </Pressable>
                  <Pressable onPress={() => eliminarTelefono(tel)} hitSlop={8}>
                    <Ionicons name="trash-outline" size={19} color={COLORS.danger} />
                  </Pressable>
                </View>
              ))
            ) : (
              <Text style={styles.emptyMiniText}>Sin registros</Text>
            )}
          </Card>

          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>
              Perfiles Sociales ({persona.perfilesSociales?.length || 0})
            </Text>
            <Pressable onPress={abrirNuevoPerfil} style={styles.smallAddBtn}>
              <Ionicons name="add" size={16} color={COLORS.white} />
              <Text style={styles.smallAddText}>Agregar</Text>
            </Pressable>
          </View>

          <Card style={{ gap: 10 }}>
            {persona.perfilesSociales?.length ? (
              persona.perfilesSociales.map((perf) => (
                <View key={`${perf.redSocialId}-${perf.usuarioId}`} style={styles.subItemRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.subItemTitle}>
                      {perf.redSocialNombre || `Red #${perf.redSocialId}`}
                    </Text>
                    <Pressable onPress={() => Linking.openURL(perf.urlPerfil)}>
                      <Text style={styles.urlLink} numberOfLines={1}>
                        {perf.urlPerfil}
                      </Text>
                    </Pressable>
                  </View>
                  <Pressable onPress={() => abrirEditarPerfil(perf)} hitSlop={8}>
                    <Ionicons name="create-outline" size={19} color={COLORS.primary} />
                  </Pressable>
                  <Pressable onPress={() => eliminarPerfil(perf)} hitSlop={8}>
                    <Ionicons name="trash-outline" size={19} color={COLORS.danger} />
                  </Pressable>
                </View>
              ))
            ) : (
              <Text style={styles.emptyMiniText}>Sin registros</Text>
            )}
          </Card>
        </>
      ) : null}

      <SheetModal
        visible={modalTel}
        title={telEditando ? 'Editar teléfono' : 'Agregar teléfono'}
        onClose={() => setModalTel(false)}
      >
        {errorTel ? (
          <AlertBanner
            type="error"
            message={errorTel.message}
            detalles={errorTel.detalles}
            onClose={() => setErrorTel(null)}
          />
        ) : null}

        <InputField
          label="Número (7 a 15 dígitos, admite + inicial)"
          value={formTel.numero}
          onChangeText={(v) => setFormTel((s) => ({ ...s, numero: v }))}
          placeholder="+573001112233"
          keyboardType="phone-pad"
          icon="call-outline"
        />

        <Text style={styles.chipLabel}>Tipo de teléfono</Text>
        <View style={styles.chipRow}>
          {TIPOS_TELEFONO.map((tipo) => {
            const selected = formTel.tipo === tipo;
            return (
              <Pressable
                key={tipo}
                onPress={() => setFormTel((s) => ({ ...s, tipo }))}
                style={[styles.chip, selected && styles.chipSelected]}
              >
                <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{tipo}</Text>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.switchRow}>
          <Text style={styles.chipLabel}>Teléfono activo</Text>
          <Switch
            value={formTel.activo}
            onValueChange={(v) => setFormTel((s) => ({ ...s, activo: v }))}
            trackColor={{ false: COLORS.borderStrong, true: COLORS.primary }}
          />
        </View>

        <PrimaryButton
          title={telEditando ? 'Guardar cambios' : 'Guardar teléfono'}
          onPress={guardarTelefono}
          loading={guardandoTel}
        />
      </SheetModal>

      <SheetModal
        visible={modalPerfil}
        title={perfilEditando ? 'Editar perfil social' : 'Agregar perfil social'}
        onClose={() => setModalPerfil(false)}
      >
        {errorPerfil ? (
          <AlertBanner
            type="error"
            message={errorPerfil.message}
            detalles={errorPerfil.detalles}
            onClose={() => setErrorPerfil(null)}
          />
        ) : null}

        {!perfilEditando ? (
          <>
            <Text style={styles.chipLabel}>Red social</Text>
            {redesDisponibles.length === 0 ? (
              <Text style={styles.emptyMiniText}>
                Primero registra una red social en la pestaña Redes.
              </Text>
            ) : (
              <View style={styles.chipRow}>
                {redesDisponibles.map((red) => {
                  const selected = formPerfil.redSocialId === red.id;
                  const yaVinculada = idsRedesVinculadas.has(red.id);
                  return (
                    <Pressable
                      key={red.id}
                      onPress={() => seleccionarRedPerfil(red)}
                      style={[styles.chip, selected && styles.chipSelected]}
                    >
                      <Text style={[styles.chipText, selected && styles.chipTextSelected]}>
                        {red.nombre}
                        {yaVinculada ? ' ✓' : ''}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            )}
          </>
        ) : (
          <Badge label={perfilEditando.redSocialNombre || `Red #${perfilEditando.redSocialId}`} />
        )}

        <InputField
          label="URL del perfil (http:// o https://)"
          value={formPerfil.urlPerfil}
          onChangeText={(v) => setFormPerfil((s) => ({ ...s, urlPerfil: v }))}
          placeholder="https://www.linkedin.com/in/usuario"
          autoCapitalize="none"
          helperText={
            !perfilEditando
              ? 'Se autocompleta con la URL de la red seleccionada (puedes añadir tu usuario al final).'
              : undefined
          }
          icon="link-outline"
        />

        <PrimaryButton
          title={perfilEditando ? 'Actualizar URL' : 'Guardar perfil'}
          onPress={guardarPerfil}
          loading={guardandoPerfil}
          disabled={!perfilEditando && !formPerfil.redSocialId}
        />
      </SheetModal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg
  },
  topSection: {
    paddingHorizontal: 18,
    paddingTop: 14,
    paddingBottom: 10,
    gap: 12
  },
  statsBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between'
  },
  screenTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.text
  },
  screenSubtitle: {
    fontSize: 13.5,
    color: COLORS.textMuted
  },
  iconCircleBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: COLORS.primarySoft,
    alignItems: 'center',
    justifyContent: 'center'
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: 12,
    height: 44
  },
  searchInput: {
    flex: 1,
    fontSize: 14.5,
    color: COLORS.text
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10
  },
  loadingText: {
    color: COLORS.textMuted,
    fontSize: 14
  },
  listContent: {
    paddingHorizontal: 18,
    paddingBottom: 95,
    gap: 12
  },
  personCard: {
    gap: 10
  },
  personRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.primarySoft,
    alignItems: 'center',
    justifyContent: 'center'
  },
  avatarText: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.primaryDark
  },
  personName: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text
  },
  personMeta: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 2
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8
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
  },
  detailScroll: {
    padding: 18,
    paddingBottom: 40,
    gap: 14
  },
  detailHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between'
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border
  },
  backText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text
  },
  detailActions: {
    flexDirection: 'row',
    gap: 10
  },
  heroPersonCard: {
    backgroundColor: COLORS.surface
  },
  detailName: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.text
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text
  },
  smallAddBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS.pill
  },
  smallAddText: {
    color: COLORS.white,
    fontSize: 12.5,
    fontWeight: '700'
  },
  subItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.surfaceMuted
  },
  subItemTitle: {
    fontSize: 14.5,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 4
  },
  urlLink: {
    fontSize: 13,
    color: COLORS.primary,
    textDecorationLine: 'underline'
  },
  emptyMiniText: {
    fontSize: 13.5,
    color: COLORS.textMuted,
    fontStyle: 'italic'
  },
  chipLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.text
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    backgroundColor: COLORS.surface
  },
  chipSelected: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary
  },
  chipText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textSecondary
  },
  chipTextSelected: {
    color: COLORS.white
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6
  }
});
