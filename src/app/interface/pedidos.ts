// Tipos de POST /api/orders, GET /api/orders y GET /api/orders/:nroPedido
import { PaginationQuery } from './paginado';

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