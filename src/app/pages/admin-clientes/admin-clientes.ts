import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { catchError, debounceTime, map, of, startWith, switchMap } from 'rxjs';
import { AdminClientSummary, AdminClientesQuery } from '../../interface/admin-clientes';
import { Paginated } from '../../interface/paginado';
import { AdminClientsService } from '../../services/admin-clients';
import { mensajeError } from '../../services/api-utils';
import { ClienteDetalle } from '../cliente-detalle/cliente-detalle';

type TipoBusqueda = 'nombre' | 'cuenta';

interface EstadoListado {
  cargando: boolean;
  resultado: Paginated<AdminClientSummary> | null;
  error: string | null;
}

const POR_PAGINA = 20;

/** Listado de clientes para administradores (GET /api/admin/clients) */
@Component({
  selector: 'app-admin-clientes',
  imports: [ClienteDetalle],
  templateUrl: './admin-clientes.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminClientes {
  private readonly admin = inject(AdminClientsService);

  readonly tipoBusqueda = signal<TipoBusqueda>('nombre');
  readonly busqueda = signal('');
  readonly page = signal(1);
  /** Se incrementa para volver a pedir el listado */
  private readonly recargar = signal(0);

  /** Cliente abierto en el popup */
  readonly seleccionado = signal<AdminClientSummary | null>(null);
  /** Si en el popup se activó / desactivó alguna cuenta, al cerrar se recarga el listado */
  private huboCambios = false;

  readonly cuentaInvalida = computed(
    () => this.tipoBusqueda() === 'cuenta' && !!this.busqueda().trim() && !/^[1-9]\d*$/.test(this.busqueda().trim()),
  );

  private readonly query = computed(() => {
    const texto = this.busqueda().trim();
    const porCuenta = this.tipoBusqueda() === 'cuenta';
    const q: AdminClientesQuery = {
      page: this.page(),
      limit: POR_PAGINA,
      search: !porCuenta && texto ? texto.slice(0, 50) : undefined,
      nroCuenta: porCuenta && /^[1-9]\d*$/.test(texto) ? Number(texto) : undefined,
    };
    return { q, recarga: this.recargar() };
  });

  readonly estado = toSignal(
    toObservable(this.query).pipe(
      debounceTime(300),
      switchMap(({ q }) =>
        this.cuentaInvalida()
          ? of<EstadoListado>({ cargando: false, resultado: null, error: null })
          : this.admin.list(q).pipe(
            map((resultado): EstadoListado => ({ cargando: false, resultado, error: null })),
            catchError((err) => of<EstadoListado>({ cargando: false, resultado: null, error: mensajeError(err) })),
            startWith<EstadoListado>({ cargando: true, resultado: null, error: null }),
          ),
      ),
    ),
    { initialValue: { cargando: true, resultado: null, error: null } as EstadoListado },
  );

  readonly clientes = computed(() => this.estado().resultado?.data ?? []);
  readonly meta = computed(() => this.estado().resultado?.meta ?? null);

  activas(c: AdminClientSummary): number {
    return c.cuentas.filter((x) => x.web).length;
  }

  cambiarTipo(tipo: TipoBusqueda): void {
    this.tipoBusqueda.set(tipo);
    this.busqueda.set('');
    this.page.set(1);
  }

  onBusqueda(event: Event): void {
    this.busqueda.set((event.target as HTMLInputElement).value);
    this.page.set(1);
  }

  irA(page: number): void {
    const total = this.meta()?.totalPages ?? 1;
    this.page.set(Math.min(Math.max(1, page), total));
  }

  abrir(c: AdminClientSummary): void {
    this.huboCambios = false;
    this.seleccionado.set(c);
  }

  onCambio(): void {
    this.huboCambios = true;
  }

  cerrar(): void {
    this.seleccionado.set(null);
    if (this.huboCambios) this.recargar.update((n) => n + 1);
  }
}