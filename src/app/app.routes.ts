import { Routes } from '@angular/router';
import { adminGuard, authGuard, guestGuard } from './guards/auth-guard';


export const routes: Routes = [
    {
        path: 'login',
        canActivate: [guestGuard],
        loadComponent: () => import('./pages/login/login').then((m) => m.Login),
    },
    {
        // Todo lo que cuelgue de acá queda protegido
        path: '',
        canActivateChild: [authGuard],
        children: [
            { path: '', pathMatch: 'full', redirectTo: 'home' },
            {
                path: 'home',
                loadComponent: () => import('./pages/products/products').then((m) => m.Products),
            },
            // { path: 'otra-ruta', loadComponent: () => import(...) },
        ],
    },
    {
        path: 'cotizacion',
        loadComponent: () => import('./pages/cotizacion/cotizacion').then((m) => m.Cotizacion),
    },
    {
        path: 'crear-usuario',
        canActivate: [adminGuard],
        loadComponent: () => import('./pages/crear-usuario/crear-usuario').then((m) => m.CrearUsuario),
    },
    {
        path: 'pedidos',
        canActivate: [authGuard],
        loadComponent: () => import('./pages/pedidos/pedidos').then((m) => m.Pedidos),
    },
    {
        path: 'admin/clientes',
        canActivate: [adminGuard],
        loadComponent: () => import('./pages/admin-clientes/admin-clientes').then((m) => m.AdminClientes),
    },

    { path: '**', redirectTo: 'login' },
];