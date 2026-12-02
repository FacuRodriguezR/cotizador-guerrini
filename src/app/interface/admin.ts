// Tipos de los endpoints de administración (requieren rol admin_web)

/** Body de POST /api/admin/clients */
export interface CreateClientWebRequest {
    /** Entero > 0. Tiene que existir el cliente */
    nroCuenta: number;
    /** 3 a 50 caracteres luego de trim(), sin espacios */
    usuario: string;
    /** 8 a 72 caracteres. No se recorta */
    password: string;
}

/** Respuesta 201 de POST /api/admin/clients */
export interface CreateClientWebResponse {
    idUsuario: number;
    nroCuenta: number;
    usuario: string;
    rol: string;
}

/** Query params de GET /api/admin/clients */
export interface AdminClientsQuery {
    /** Default 1 */
    page?: number;
    /** Default 20, máximo 100 */
    limit?: number;
    /** Contiene, sobre `usuario`. Máx. 50 caracteres */
    search?: string;
    /** Filtro exacto por número de cuenta */
    nroCuenta?: number;
    /** Filtra por estado web (activo / inactivo) */
    web?: boolean;
    /** Default usuario_web. 'all' no filtra por rol */
    rol?: 'usuario_web' | 'admin_web' | 'all';
}

/** Ítem de GET /api/admin/clients */
export interface ClientWebSummary {
    idUsuario: number;
    nroCuenta: number | null;
    usuario: string | null;
    web: boolean | null;
    rol: string | null;
    /** null si el usuario no tiene cliente asociado */
    nombre: string | null;
    cuit: string | null;
}