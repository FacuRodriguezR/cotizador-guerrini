import { Injectable, PLATFORM_ID, computed, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { Router } from '@angular/router';
import { Observable, map, tap, timer } from 'rxjs';
// import { HttpClient } from '@angular/common/http';
// import { environment } from '../../../environments/environment';

// ---- Contratos con el backend (ajustar cuando tengas el endpoint real) ----
export interface LoginRequest {
  email: string;
  password: string;
}

export interface User {
  id: number;
  name: string;
  email: string;
}

export interface LoginResponse {
  token: string;
  user: User;
}

const TOKEN_KEY = 'auth_token';
const USER_KEY = 'auth_user';

// Credenciales de prueba hasta que el backend tenga el endpoint
const MOCK_CREDENTIALS = { email: 'admin@test.com', password: '123456' };

@Injectable({ providedIn: 'root' })
export class AuthService {
  // private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  // En SSR (Node) no existe localStorage: solo lo usamos en el navegador
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  private readonly _token = signal<string | null>(this.getItem(TOKEN_KEY));
  private readonly _user = signal<User | null>(this.readStoredUser());

  readonly token = this._token.asReadonly();
  readonly user = this._user.asReadonly();
  readonly isAuthenticated = computed(() => !!this._token());

  login(credentials: LoginRequest): Observable<LoginResponse> {
    // Cuando tengas el endpoint, reemplazá mockLogin por:
    // return this.http
    //   .post<LoginResponse>(`${environment.apiUrl}/auth/login`, credentials)
    //   .pipe(tap((res) => this.setSession(res)));
    return this.mockLogin(credentials).pipe(tap((res) => this.setSession(res)));
  }

  logout(): void {
    this.removeItem(TOKEN_KEY);
    this.removeItem(USER_KEY);
    this._token.set(null);
    this._user.set(null);
    this.router.navigate(['/login']);
  }

  private setSession({ token, user }: LoginResponse): void {
    this.setItem(TOKEN_KEY, token);
    this.setItem(USER_KEY, JSON.stringify(user));
    this._token.set(token);
    this._user.set(user);
  }

  private readStoredUser(): User | null {
    try {
      const raw = this.getItem(USER_KEY);
      return raw ? (JSON.parse(raw) as User) : null;
    } catch {
      return null;
    }
  }

  // ---- Acceso seguro a localStorage (no-op en el servidor) ----
  private getItem(key: string): string | null {
    return this.isBrowser ? localStorage.getItem(key) : null;
  }

  private setItem(key: string, value: string): void {
    if (this.isBrowser) localStorage.setItem(key, value);
  }

  private removeItem(key: string): void {
    if (this.isBrowser) localStorage.removeItem(key);
  }

  /** Simula la llamada HTTP con 800 ms de latencia. */
  private mockLogin({ email, password }: LoginRequest): Observable<LoginResponse> {
    return timer(800).pipe(
      map(() => {
        const valid =
          email.trim().toLowerCase() === MOCK_CREDENTIALS.email &&
          password === MOCK_CREDENTIALS.password;

        if (!valid) {
          throw new Error('Email o contraseña incorrectos');
        }

        return {
          token: `mock-token-${Date.now()}`,
          user: { id: 1, name: 'Admin', email: MOCK_CREDENTIALS.email },
        };
      }),
    );
  }
}