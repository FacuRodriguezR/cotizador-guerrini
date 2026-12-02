import { HttpErrorResponse, HttpParams } from '@angular/common/http';
import { environment } from '../../environment/environment';

/** Arma una URL de la API: api('/articles') → https://.../api/articles */
export function api(path: string): string {
  return `${environment.apiUrl}/api${path}`;
}

/** Convierte un objeto de filtros en query params, salteando undefined, null y strings vacíos. */
export function toParams(query: object = {}): HttpParams {
  let params = new HttpParams();
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null) continue;
    const texto = String(value).trim();
    if (texto) params = params.set(key, texto);
  }
  return params;
}

/** Mensaje legible a partir de un error de la API ({ error: "..." }) */
export function mensajeError(err: unknown): string {
  if (err instanceof HttpErrorResponse) {
    if (err.status === 0) return 'No se pudo conectar con el servidor.';
    if (typeof err.error?.error === 'string') return err.error.error;
    if (err.status >= 500) return 'El servidor no está disponible. Probá de nuevo en unos minutos.';
    return `Error ${err.status}`;
  }
  return err instanceof Error ? err.message : 'Ocurrió un error inesperado.';
}
