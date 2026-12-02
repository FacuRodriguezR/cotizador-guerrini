import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { environment } from '../../environment/environment';
import { AuthService } from '../services/auth';

/**
 * Agrega "Authorization: Bearer <token>" a las requests de la API
 * y cierra la sesión local si el backend responde 401.
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  if (!req.url.startsWith(environment.apiUrl)) return next(req);

  const auth = inject(AuthService);
  const token = auth.token();
  const esLogin = req.url.endsWith('/clients/login');

  const authReq =
    token && !esLogin ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;

  return next(authReq).pipe(
    catchError((err: HttpErrorResponse) => {
      // En el login, 401 = credenciales inválidas: lo maneja el formulario
      if (err.status === 401 && !esLogin) auth.cerrarSesionLocal();
      return throwError(() => err);
    }),
  );
};