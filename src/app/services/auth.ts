import { Injectable, PLATFORM_ID, computed, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, catchError, finalize, of, switchMap, tap } from 'rxjs';
import { Client, LoginRequest, LoginResponse, MeResponse } from '../interface/auth';
import { api } from './api-utils';

const TOKEN_KEY = 'auth_token';
const SESION_KEY = 'auth_user';

/** Ruta a la que se entra después del login */
export const INICIO = '/home';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  private readonly _token = signal<string | null>(this.getItem(TOKEN_KEY));
  /** Lo que devolvió GET /api/clients/me (cliente o admin) */
  private readonly _sesion = signal<MeResponse | null>(this.leerSesion());

  readonly token = this._token.asReadonly();
  readonly isAuthenticated = computed(() => !!this._token());
  readonly isAdmin = computed(() => this._sesion()?.esAdmin === true);

  /** Datos del cliente logueado. null si no hay sesión o si es un administrador. */
  readonly user = computed<Client | null>(() => {
    const sesion = this._sesion();
    return sesion && !sesion.esAdmin ? sesion : null;
  });
  readonly puedeComprar = computed(() => this.user()?.puedeComprar ?? false);

  /**
   * POST /api/clients/login. Si devuelve el token, el login es válido.
   * Después pide GET /api/clients/me para los datos del header; si /me falla, igual entra.
   */
  login(credenciales: LoginRequest): Observable<MeResponse | null> {
    const body: LoginRequest = { usuario: credenciales.usuario.trim(), claveWeb: credenciales.claveWeb };

    return this.http.post<LoginResponse>(api('/clients/login'), body).pipe(
      tap((res) => {
        if (!res.auth || !res.token) throw new Error('No se pudo iniciar sesión');
        this._token.set(res.token);
        this.setItem(TOKEN_KEY, res.token);
      }),
      switchMap(() => this.me().pipe(catchError(() => of(null)))),
    );
  }

  /** GET /api/clients/me — cliente con sus datos, o { esAdmin: true } */
  me(): Observable<MeResponse> {
    return this.http.get<MeResponse>(api('/clients/me')).pipe(
      tap((sesion) => {
        this._sesion.set(sesion);
        this.setItem(SESION_KEY, JSON.stringify(sesion));
      }),
    );
  }

  /** POST /api/clients/logout. La sesión local se limpia aunque el backend falle. */
  logout(): void {
    if (!this._token()) {
      this.cerrarSesionLocal();
      return;
    }
    this.http
      .post<void>(api('/clients/logout'), null)
      .pipe(
        catchError(() => of(undefined)),
        finalize(() => this.cerrarSesionLocal()),
      )
      .subscribe();
  }

  /** Borra token y sesión sin llamar al backend (lo usa el interceptor ante un 401). */
  cerrarSesionLocal(): void {
    this.removeItem(TOKEN_KEY);
    this.removeItem(SESION_KEY);
    this._token.set(null);
    this._sesion.set(null);
    this.router.navigate(['/login']);
  }

  // ---- localStorage (no-op en el servidor por SSR) ----
  private leerSesion(): MeResponse | null {
    try {
      const raw = this.getItem(SESION_KEY);
      if (!raw) return null;
      const data = JSON.parse(raw);
      // Sesiones guardadas antes de este cambio no traen esAdmin: son clientes
      return data.esAdmin === true ? { esAdmin: true } : { ...data, esAdmin: false };
    } catch {
      return null;
    }
  }

  private getItem(key: string): string | null {
    return this.isBrowser ? localStorage.getItem(key) : null;
  }

  private setItem(key: string, value: string): void {
    if (this.isBrowser) localStorage.setItem(key, value);
  }

  private removeItem(key: string): void {
    if (this.isBrowser) localStorage.removeItem(key);
  }
}