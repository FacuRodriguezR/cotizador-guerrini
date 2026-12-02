import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { catchError, map, of } from 'rxjs';
import { AuthService, INICIO } from '../services/auth';

/** Rutas privadas: con token pasa, sin token → /login. */
export const authGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  return auth.isAuthenticated()
    ? true
    : inject(Router).createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
};

/** Login: si ya tiene token, va directo a /home. */
export const guestGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  return auth.isAuthenticated() ? inject(Router).createUrlTree([INICIO]) : true;
};

/**
 * Rutas de administración.
 * Cada vez que se entra consulta GET /api/clients/me: solo pasa si devuelve esAdmin: true.
 * Sin token → /login. No admin o error → /home.
 */
export const adminGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  if (!auth.isAuthenticated()) {
    return router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
  }

  return auth.me().pipe(
    map((sesion) => (sesion.esAdmin ? true : router.createUrlTree([INICIO]))),
    catchError(() => of(router.createUrlTree([INICIO]))),
  );
};