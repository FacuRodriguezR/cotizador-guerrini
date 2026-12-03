// Tipos de GET /api/admin/clients y POST /api/admin/clients/:idUsuario/toggle-status
import { PaginationQuery } from './paginado';

/** Query params de GET /api/admin/clients */
export interface AdminClientesQuery extends PaginationQuery {
    /** Contiene, sobre nombre o CUIT. Máx. 50 caracteres */
    search?: string;
    /** Filtro exacto por número de cuenta */
    nroCuenta?: number;
}

/** Usuario web (cuenta de cotizador) asociado a un cliente */
export interface CuentaCotizador {
    idUsuario: number;
    usuario: string | null;
    /** true = activa, false = desactivada */
    web: boolean | null;
    /** usuario_web o admin_web */
    rol: string | null;
}

/** Ítem de GET /api/admin/clients (cliente de MaeCtaCte + sus cuentas de cotizador) */
export interface AdminClientSummary {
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
    /** Cantidad de elementos de `cuentas` */
    cuentasCotizador: number;
    /** Activas e inactivas */
    cuentas: CuentaCotizador[];
}

/** Respuesta de POST /api/admin/clients/:idUsuario/toggle-status */
export interface ToggleClientWebStatusResponse {
    idUsuario: number;
    /** Estado resultante */
    web: boolean;
}