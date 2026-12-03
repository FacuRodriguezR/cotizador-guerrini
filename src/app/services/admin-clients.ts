import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { CreateClientWebRequest, CreateClientWebResponse } from '../interface/admin';
import {
  AdminClientSummary,
  AdminClientesQuery,
  ToggleClientWebStatusResponse,
} from '../interface/admin-clientes';
import { Paginated } from '../interface/paginado';
import { api, toParams } from './api-utils';

/** Endpoints de administración: el backend exige rol admin_web */
@Injectable({ providedIn: 'root' })
export class AdminClientsService {
  private readonly http = inject(HttpClient);

  /** GET /api/admin/clients — clientes de MaeCtaCte con sus cuentas de cotizador */
  list(query: AdminClientesQuery = {}): Observable<Paginated<AdminClientSummary>> {
    return this.http.get<Paginated<AdminClientSummary>>(api('/admin/clients'), { params: toParams(query) });
  }

  /** POST /api/admin/clients — crea un usuario web para una cuenta existente */
  create(body: CreateClientWebRequest): Observable<CreateClientWebResponse> {
    return this.http.post<CreateClientWebResponse>(api('/admin/clients'), {
      nroCuenta: body.nroCuenta,
      usuario: body.usuario.trim(),
      password: body.password, // la contraseña no se recorta
    });
  }

  /** POST /api/admin/clients/:idUsuario/toggle-status — activa / desactiva una cuenta */
  toggleStatus(idUsuario: number): Observable<ToggleClientWebStatusResponse> {
    return this.http.post<ToggleClientWebStatusResponse>(api(`/admin/clients/${idUsuario}/toggle-status`), null);
  }
}