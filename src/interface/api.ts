// Tipos de la API del cotizador (según la documentación del backend)

// ---------- Comunes ----------

export interface ApiError {
    error: string;
}

export interface PaginationMeta {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
}

export interface Paginated<T> {
    data: T[];
    meta: PaginationMeta;
}

export interface PaginationQuery {
    /** Default 1 */
    page?: number;
    /** Default 20, máximo 100 */
    limit?: number;
}

// ---------- Auth / Clientes ----------

export interface LoginRequest {
    /** Máx. 50 caracteres, se envía recortado */
    usuario: string;
    /** Máx. 50 caracteres, NO se recorta */
    claveWeb: string;
}

export interface LoginResponse {
    auth: boolean;
    token: string;
}

export interface Client {
    nroCuenta: number;
    nombre: string | null;
    cuit: string | null;
    agrupamiento: string | null;
    tipoCliente: string | null;
    categoriaCliente: string | null;
    condicion: string | null;
    bloqueado: boolean;
    puedeComprar: boolean;
    direccion: {
        calleNro: string | null;
        localidad: string | null;
        provincia: string | null;
        codigoPostal: string | null;
    };
    contacto: {
        telefono: string | null;
        celular: string | null;
        correo: string | null;
    };
}

// ---------- Artículos ----------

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
    tipoProveedor: string | null;
    tipoAgrupador: string | null;
    /** Precio sugerido */
    precio: number;
    /** Stock por sucursal (nulos llegan como 0). No hay campo total: usar stockTotal() */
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

/** Sucursales del stock, en el orden en que se muestran */
export const SUCURSALES_STOCK = [
    { campo: 'stockMatriz', nombre: 'Matriz' },
    { campo: 'stockBsAs', nombre: 'Bs As' },
    { campo: 'stockNeuquen', nombre: 'Neuquén' },
    { campo: 'stockLujan', nombre: 'Luján' },
    { campo: 'stockLaPlata', nombre: 'La Plata' },
] as const satisfies readonly { campo: keyof Article; nombre: string }[];

/** Suma del stock de todas las sucursales (la API no lo devuelve). Los saldos negativos cuentan como 0. */
export function stockTotal(a: Article): number {
    return SUCURSALES_STOCK.reduce((total, s) => total + Math.max(0, a[s.campo] ?? 0), 0);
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

// ---------- Pedidos ----------

export interface OrderItemRequest {
    articulo: number;
    /** Entre 1 y 9999 */
    cantidad: number;
}

export interface CreateOrderRequest {
    /** Entre 1 y 100 ítems, sin artículos repetidos */
    items: OrderItemRequest[];
    /** Máx. 2000 caracteres */
    comentario?: string | null;
}

export interface OrderResponse {
    nroPedido: number;
    nroCuenta: number;
    fecha: string;
    items: {
        articulo: number;
        descripcion: string | null;
        cantidad: number;
        unitario: number;
        subtotal: number;
    }[];
    total: number;
}

export interface OrdersQuery extends PaginationQuery {
    nroPedido?: number;
    /** YYYY-MM-DD o ISO */
    desde?: string;
    /** YYYY-MM-DD o ISO */
    hasta?: string;
}

export interface OrderSummary {
    nroPedido: number;
    fecha: string | null;
    cantidadItems: number;
    total: number;
    importado: boolean;
    comentario: string | null;
}

export interface OrderDetail extends OrderSummary {
    nroCuenta: number;
    items: {
        articulo: number;
        descripcionActual: string | null;
        cantidad: number;
        unitario: number;
        subtotal: number;
    }[];
}

// ---------- Administración (rol admin_web) ----------

export type RolWeb = 'usuario_web' | 'admin_web';

export interface AdminClientsQuery extends PaginationQuery {
    /** Contención sobre usuario. Máx. 50 caracteres */
    search?: string;
    nroCuenta?: number;
    web?: boolean;
    /** Default usuario_web. 'all' no filtra */
    rol?: RolWeb | 'all';
}

export interface ClientWebSummary {
    idUsuario: number;
    nroCuenta: number | null;
    usuario: string | null;
    web: boolean | null;
    rol: string | null;
    nombre: string | null;
    cuit: string | null;
}

export interface ClientWeb {
    idUsuario: number;
    nroCuenta: number | null;
    usuario: string | null;
    web: boolean | null;
    rol: string | null;
    cliente: Client | null;
}

export interface CreateClientWebRequest {
    nroCuenta: number;
    /** 3 a 50 caracteres, sin espacios */
    usuario: string;
    /** 8 a 72 caracteres */
    password: string;
}

export interface CreateClientWebResponse {
    idUsuario: number;
    nroCuenta: number;
    usuario: string;
    rol: string;
}

export interface ToggleClientWebStatusResponse {
    idUsuario: number;
    /** Estado resultante */
    web: boolean;
}