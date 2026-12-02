// Tipos de autenticación (POST /api/clients/login y GET /api/clients/me)

/** Forma de todos los errores de la API */
export interface ApiError {
    error: string;
}

export interface LoginRequest {
    /** Máx. 50 caracteres. Se envía recortado */
    usuario: string;
    /** Máx. 50 caracteres. NO se recorta */
    claveWeb: string;
}

export interface LoginResponse {
    auth: boolean;
    token: string;
}

/** GET /api/clients/me cuando el token es de un cliente */
export interface Client {
    esAdmin: false;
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

/** GET /api/clients/me cuando el token es de un administrador (rol admin_web) */
export interface Admin {
    esAdmin: true;
}

/** Respuesta de GET /api/clients/me */
export type MeResponse = Client | Admin;