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