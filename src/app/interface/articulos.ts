// Tipos de GET /api/articles y GET /api/articles/:articulo
import { PaginationQuery } from './paginado';

export interface ArticleMedidas {
    seccion: string | null;
    perfil: string | null;
    tipo: string | null;
    llanta: string | null;
    diseno: string | null;
    uso: string | null;
}

export interface Article {
    articulo: number;
    descripcion: string | null;
    proveedor: string | null;
    /** Grupo del proveedor, ej. "Grupo A" */
    tipoProveedor: string | null;
    tipoAgrupador: string | null;
    /** Precio sugerido */
    precio: number;
    /** Stock por sucursal (nulos llegan como 0). No hay total: usar stockTotal() */
    stockMatriz: number;
    stockBsAs: number;
    stockNeuquen: number;
    stockLujan: number;
    stockLaPlata: number;
    medidas: ArticleMedidas;
    telas: string | null;
    valvula: string | null;
}

export interface ArticleComercial {
    minimoCompra: number;
    unidadesxCaja: string | null;
    peso: number | null;
    volumen: number | null;
    ean: string | null;
    origen: string | null;
    certificado: string | null;
    ecee4: string | null;
}

export interface ArticleDetail extends Article {
    /** null si el artículo no tiene datos comerciales */
    comercial: ArticleComercial | null;
}

export interface ArticlesQuery extends PaginationQuery {
    /** LIKE sobre descripción o proveedor. Máx. 50 caracteres */
    search?: string;
    seccion?: string;
    perfil?: string;
    llanta?: string;
    tipo?: string;
    diseno?: string;
    uso?: string;
    tipoAgrupador?: string;
}

// ---------- Stock ----------

/** Sucursales del stock, en el orden en que se muestran */
export const SUCURSALES_STOCK = [
    { campo: 'stockMatriz', nombre: 'Matriz' },
    { campo: 'stockBsAs', nombre: 'Bs As' },
    { campo: 'stockNeuquen', nombre: 'Neuquén' },
    { campo: 'stockLujan', nombre: 'Luján' },
    { campo: 'stockLaPlata', nombre: 'La Plata' },
] as const satisfies readonly { campo: keyof Article; nombre: string }[];

/** Suma del stock de todas las sucursales (la API no lo devuelve). Los negativos cuentan como 0. */
export function stockTotal(a: Article): number {
    return SUCURSALES_STOCK.reduce((total, s) => total + Math.max(0, a[s.campo] ?? 0), 0);
}

// ---------- Grupos de proveedor (A / B) ----------

/** "Grupo A" → "A". null si el artículo no trae grupo. */
export function grupoDeArticulo(a: Article): string | null {
    const texto = a.tipoProveedor?.trim();
    if (!texto) return null;
    const m = texto.match(/grupo\s*(\S+)/i);
    return (m ? m[1] : texto).toUpperCase();
}

/** Agrupamiento del cliente → grupos que puede ver. "GRUPO A" → ["A"], "GRUPO A/B" → ["A", "B"] */
export function gruposDeAgrupamiento(agrupamiento: string | null | undefined): string[] {
    if (!agrupamiento?.trim()) return [];
    return agrupamiento
        .toUpperCase()
        .replace(/GRUPO/g, ' ')
        .split(/[\/,;\s-]+/)
        .map((g) => g.trim())
        .filter(Boolean);
}