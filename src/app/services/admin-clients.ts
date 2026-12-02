import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import {
  AdminClientsQuery,
  ClientWeb,
  ClientWebSummary,
  CreateClientWebRequest,
  CreateClientWebResponse,
  Paginated,
  ToggleClientWebStatusResponse,
} from '../interface/api';
import { api, toParams } from './api-utils';

/** Endpoints de administración: requieren rol admin_web */
@Injectable({ providedIn: 'root' })
export class AdminClientsService {
  private readonly http = inject(HttpClient);

  /** GET /api/admin/clients — usuarios web paginados */
  list(query: AdminClientsQuery = {}): Observable<Paginated<ClientWebSummary>> {
    return this.http.get<Paginated<ClientWebSummary>>(api('/admin/clients'), { params: toParams(query) });
  }

  /** GET /api/admin/clients/:idUsuario — usuario web con su cliente */
  get(idUsuario: number): Observable<ClientWeb> {
    return this.http.get<ClientWeb>(api(`/admin/clients/${idUsuario}`));
  }

  /** POST /api/admin/clients — crea un usuario web para una cuenta existente */
  create(body: CreateClientWebRequest): Observable<CreateClientWebResponse> {
    return this.http.post<CreateClientWebResponse>(api('/admin/clients'), {
      ...body,
      usuario: body.usuario.trim(),
    });
  }

  /** POST /api/admin/clients/:idUsuario/toggle-status — activa/desactiva el acceso web */
  toggleStatus(idUsuario: number): Observable<ToggleClientWebStatusResponse> {
    return this.http.post<ToggleClientWebStatusResponse>(
      api(`/admin/clients/${idUsuario}/toggle-status`),
      null,
    );
  }
}
