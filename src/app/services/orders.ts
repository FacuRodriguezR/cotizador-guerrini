import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { CreateOrderRequest, OrderDetail, OrderResponse, OrderSummary, OrdersQuery } from '../interface/pedidos';
import { Paginated } from '../interface/paginado';
import { api, toParams } from './api-utils';

@Injectable({ providedIn: 'root' })
export class OrdersService {
  private readonly http = inject(HttpClient);

  /** POST /api/orders — crea un pedido (el precio lo pone el backend) */
  create(pedido: CreateOrderRequest): Observable<OrderResponse> {
    const body: CreateOrderRequest = {
      items: pedido.items,
      comentario: pedido.comentario?.trim() || null,
    };
    return this.http.post<OrderResponse>(api('/orders'), body);
  }

  /** GET /api/orders — pedidos del cliente, paginados y con filtros de fecha */
  list(query: OrdersQuery = {}): Observable<Paginated<OrderSummary>> {
    return this.http.get<Paginated<OrderSummary>>(api('/orders'), { params: toParams(query) });
  }

  /** GET /api/orders/:nroPedido — detalle de un pedido */
  get(nroPedido: number): Observable<OrderDetail> {
    return this.http.get<OrderDetail>(api(`/orders/${nroPedido}`));
  }
}