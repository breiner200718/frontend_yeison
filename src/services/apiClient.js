import { Platform } from 'react-native';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';

export class ApiError extends Error {
  constructor(message, status = 500, detalles = []) {
    super(message);
    this.status = status;
    this.detalles = Array.isArray(detalles) ? detalles : [];
  }
}

export async function apiRequest(baseUrl, path, { method = 'GET', token = null, body = null } = {}) {
  const url = `${baseUrl}${path}`;
  const headers = {
    Accept: 'application/json'
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  if (body !== null) {
    headers['Content-Type'] = 'application/json';
  }

  let response;
  try {
    response = await fetch(url, {
      method,
      headers,
      body: body !== null ? JSON.stringify(body) : undefined
    });
  } catch {
    throw new ApiError(
      'No se pudo conectar con el servidor. Verifica tu conexion o si el servicio en Render esta despertando.',
      503
    );
  }

  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new ApiError(
      data?.error || `Error del servidor (${response.status})`,
      response.status,
      data?.detalles || []
    );
  }

  return data;
}

export async function descargarYCompartirReportePdf(reportesUrl, token) {
  const url = `${reportesUrl}/api/reportes/personas`;
  const hoy = new Date().toISOString().slice(0, 10);
  const nombreArchivo = `reporte_personas_${hoy}.pdf`;

  if (Platform.OS === 'web') {
    let response;
    try {
      response = await fetch(url, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`
        }
      });
    } catch {
      throw new ApiError('No se pudo conectar con el servicio de reportes.', 503);
    }

    if (!response.ok) {
      const errData = await response.json().catch(() => null);
      throw new ApiError(
        errData?.error || `Error al generar reporte (${response.status})`,
        response.status,
        errData?.detalles || []
      );
    }

    const blob = await response.blob();
    const blobUrl = URL.createObjectURL(blob);
    const enlace = document.createElement('a');
    enlace.href = blobUrl;
    enlace.download = nombreArchivo;
    document.body.appendChild(enlace);
    enlace.click();
    enlace.remove();
    setTimeout(() => URL.revokeObjectURL(blobUrl), 2000);
    return { nombreArchivo, modo: 'web' };
  }

  const destino = `${FileSystem.documentDirectory}${nombreArchivo}`;
  const resultado = await FileSystem.downloadAsync(url, destino, {
    headers: {
      Authorization: `Bearer ${token}`
    }
  });

  if (resultado.status !== 200) {
    let mensaje = `Error al generar reporte (${resultado.status})`;
    let detalles = [];
    try {
      const texto = await FileSystem.readAsStringAsync(resultado.uri);
      const json = JSON.parse(texto);
      if (json?.error) mensaje = json.error;
      if (Array.isArray(json?.detalles)) detalles = json.detalles;
    } catch {
      // ignorar si no es JSON
    }
    throw new ApiError(mensaje, resultado.status, detalles);
  }

  const puedeCompartir = await Sharing.isAvailableAsync();
  if (puedeCompartir) {
    await Sharing.shareAsync(resultado.uri, {
      mimeType: 'application/pdf',
      dialogTitle: 'Reporte General de Personal'
    });
  }

  return { nombreArchivo, uri: resultado.uri, modo: 'nativo' };
}
