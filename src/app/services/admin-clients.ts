import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import {
  AdminClientsQuery,
  ClientWebSummary,
  CreateClientWebRequest,
  CreateClientWebResponse,
} from '../interface/admin';

import { api, toParams } from './api-utils';
import { Paginated } from '../interface/paginado';

/** Endpoints de administración: el backend exige rol admin_web */
@Injectable({ providedIn: 'root' })
export class AdminClientsService {
  private readonly http = inject(HttpClient);

  /** GET /api/admin/clients — usuarios web paginados, con búsqueda y filtros */
  list(query: AdminClientsQuery = {}): Observable<Paginated<ClientWebSummary>> {
    return this.http.get<Paginated<ClientWebSummary>>(api('/admin/clients'), { params: toParams(query) });
  }

  /** POST /api/admin/clients — crea un usuario web para una cuenta existente */
  create(body: CreateClientWebRequest): Observable<CreateClientWebResponse> {
    return this.http.post<CreateClientWebResponse>(api('/admin/clients'), {
      nroCuenta: body.nroCuenta,
      usuario: body.usuario.trim(),
      password: body.password, // la contraseña no se recorta
    });
  }
}