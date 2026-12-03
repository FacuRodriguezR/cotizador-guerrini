import { Injectable, computed, effect, inject, signal, untracked } from '@angular/core';
import { finalize, from, mergeMap, reduce, switchMap } from 'rxjs';
import { Article } from '../interface/articulos';
import { ArticlesService } from './articles';
import { AuthService } from './auth';
import { mensajeError } from './api-utils';

const POR_PAGINA = 100; // máximo que acepta la API
const PEDIDOS_EN_PARALELO = 4;

// ---------- Helpers de presentación ----------

export interface MedidaArticulo {
  ancho: string;
  perfil: string;
  rodado: string;
}

/** seccion/perfil/llanta de la API → ancho/perfil/rodado ("R15" → "15") */
export function medidaDe(a: Article): MedidaArticulo | null {
  const { seccion, perfil, llanta } = a.medidas;
  if (!seccion?.trim() || !llanta?.trim()) return null;
  return {
    ancho: seccion.trim(),
    perfil: perfil?.trim() ?? '',
    rodado: llanta.trim().replace(/^Z?R/i, ''),
  };
}

/** "195/65 R15" (o "" si el artículo no tiene medidas) */
export function medidaTexto(a: Article): string {
  const { seccion, perfil, llanta } = a.medidas;
  if (!seccion?.trim()) return '';
  return `${seccion.trim()}${perfil?.trim() ? '/' + perfil.trim() : ''} ${llanta?.trim() ?? ''}`.trim();
}

/** Imagen por diseño: FM601 → assets/images/neumaticos/1-FM601-m.webp (null si no tiene diseño) */
export function imagenArticulo(a: Article): string | null {
  const diseno = a.medidas.diseno?.trim();
  return diseno ? `assets/images/neumaticos/1-${diseno.toUpperCase()}-m.webp` : null;
}

// ---------- Filtro por medida ----------

export type FiltroMedida = MedidaArticulo;
export const FILTRO_MEDIDA_VACIO: FiltroMedida = { ancho: '', perfil: '', rodado: '' };

export function coincideMedida(a: Article, f: FiltroMedida): boolean {
  if (!f.ancho && !f.perfil && !f.rodado) return true;
  const m = medidaDe(a);
  if (!m) return false;
  return (
    (!f.ancho || m.ancho === f.ancho) &&
    (!f.perfil || m.perfil === f.perfil) &&
    (!f.rodado || m.rodado === f.rodado)
  );
}

// ---------- Servicio ----------

/**
 * Catálogo completo del cliente, cacheado en memoria.
 * Se trae de a 100 artículos (límite de la API) para poder filtrar y
 * armar el buscador por medida sin búsquedas vacías.
 */
@Injectable({ providedIn: 'root' })
export class CatalogoService {
  private readonly api = inject(ArticlesService);
  private readonly auth = inject(AuthService);

  private readonly _articulos = signal<Article[]>([]);
  readonly articulos = this._articulos.asReadonly();
  readonly cargando = signal(false);
  readonly error = signal<string | null>(null);
  readonly cargado = signal(false);

  private readonly porId = computed(() => new Map(this._articulos().map((a) => [a.articulo, a])));

  constructor() {
    // El catálogo depende del cliente: se descarta al cambiar de sesión
    effect(() => {
      this.auth.token();
      untracked(() => {
        this._articulos.set([]);
        this.cargado.set(false);
        this.error.set(null);
      });
    });
  }

  buscar(articulo: number): Article | undefined {
    return this.porId().get(articulo);
  }

  /** Trae todas las páginas. No hace nada si ya está cargado (salvo forzar). */
  cargar(forzar = false): void {
    if (this.cargando() || (this.cargado() && !forzar)) return;

    this.cargando.set(true);
    this.error.set(null);

    this.api
      .list({ page: 1, limit: POR_PAGINA })
      .pipe(
        switchMap((primera) => {
          const resto = Array.from({ length: Math.max(0, primera.meta.totalPages - 1) }, (_, i) => i + 2);
          return from(resto).pipe(
            mergeMap((page) => this.api.list({ page, limit: POR_PAGINA }), PEDIDOS_EN_PARALELO),
            reduce((acc, res) => acc.concat(res.data), primera.data),
          );
        }),
        finalize(() => this.cargando.set(false)),
      )
      .subscribe({
        next: (data) => {
          // Las páginas llegan en paralelo: se reordena como la API (descripción, artículo)
          data.sort(
            (a, b) =>
              (a.descripcion ?? '').localeCompare(b.descripcion ?? '', 'es') || a.articulo - b.articulo,
          );
          this._articulos.set(data);
          this.cargado.set(true);
        },
        error: (err) => this.error.set(mensajeError(err)),
      });
  }
}