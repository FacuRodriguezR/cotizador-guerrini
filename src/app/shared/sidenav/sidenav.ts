import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../services/auth';
import { CotizacionService } from '../../services/cotizacion';

type Icono = 'catalogo' | 'cotizacion' | 'pedidos' | 'clientes' | 'crear';

interface LinkNav {
  label: string;
  ruta: string;
  icono: Icono;
}

/** Links para clientes */
const LINKS_CLIENTE: LinkNav[] = [
  { label: 'Catálogo', ruta: '/productos', icono: 'catalogo' },
  { label: 'Cotización', ruta: '/cotizacion', icono: 'cotizacion' },
  { label: 'Mis pedidos', ruta: '/pedidos', icono: 'pedidos' },
];

/** Links para administradores */
const LINKS_ADMIN: LinkNav[] = [
  { label: 'Clientes', ruta: '/admin/clientes', icono: 'clientes' },
  { label: 'Crear usuario', ruta: '/crear-usuario', icono: 'crear' },
];

@Component({
  selector: 'app-sidenav',
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './sidenav.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {

    class: 'contents lg:block lg:w-64 lg:shrink-0',
    '(document:keydown.escape)': 'cerrar.emit()',
  },
})
export class Sidenav {
  protected readonly auth = inject(AuthService);
  protected readonly cotizacion = inject(CotizacionService);

  /** Solo en mobile: si el panel está abierto */
  readonly abierto = input(false);
  readonly cerrar = output<void>();

  readonly links = computed(() => (this.auth.isAdmin() ? LINKS_ADMIN : LINKS_CLIENTE));
  readonly titulo = computed(() => (this.auth.isAdmin() ? 'Administración' : 'Cotizador'));

  /** Iniciales para el avatar: "Juan Perez" → "JP" */
  readonly iniciales = computed(() => {
    if (this.auth.isAdmin()) return 'AD';
    const nombre = this.auth.user()?.nombre?.trim();
    if (!nombre) return '?';
    return nombre
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0])
      .join('')
      .toUpperCase();
  });

  logout(): void {
    this.cerrar.emit();
    this.auth.logout();
  }
}