import { ChangeDetectionStrategy, Component, computed, inject, input, linkedSignal, output, signal } from '@angular/core';
import { finalize } from 'rxjs';
import { AdminClientSummary, CuentaCotizador } from '../../interface/admin-clientes';
import { AdminClientsService } from '../../services/admin-clients';
import { mensajeError } from '../../services/api-utils';

/**
 * Popup (solo admin) con el detalle de un cliente y sus cuentas de cotizador.
 * Cada cuenta tiene un switch para activarla / desactivarla.
 */
@Component({
  selector: 'app-cliente-detalle',
  templateUrl: './cliente-detalle.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:keydown.escape)': 'cerrar.emit()',
  },
})
export class ClienteDetalle {
  private readonly admin = inject(AdminClientsService);

  readonly cliente = input.required<AdminClientSummary>();
  readonly cerrar = output<void>();
  /** Se emite cada vez que se activa / desactiva una cuenta (para refrescar el listado) */
  readonly cambio = output<CuentaCotizador>();

  /** Copia local de las cuentas, para reflejar el toggle sin recargar */
  readonly cuentas = linkedSignal(() => this.cliente().cuentas);
  readonly activas = computed(() => this.cuentas().filter((c) => c.web).length);

  /** idUsuario que se está cambiando ahora */
  readonly procesando = signal<number | null>(null);
  /** Error por cuenta: idUsuario → mensaje */
  readonly errores = signal<Record<number, string>>({});

  esAdmin(c: CuentaCotizador): boolean {
    return c.rol === 'admin_web';
  }

  toggle(c: CuentaCotizador): void {
    if (this.procesando() !== null || this.esAdmin(c)) return;

    this.procesando.set(c.idUsuario);
    this.errores.update(({ [c.idUsuario]: _, ...resto }) => resto);

    this.admin
      .toggleStatus(c.idUsuario)
      .pipe(finalize(() => this.procesando.set(null)))
      .subscribe({
        next: (res) => {
          const actualizada = { ...c, web: res.web };
          this.cuentas.update((lista) => lista.map((x) => (x.idUsuario === res.idUsuario ? actualizada : x)));
          this.cambio.emit(actualizada);
        },
        // 409 "No se puede cambiar el estado del usuario autenticado", etc.
        error: (err) => this.errores.update((e) => ({ ...e, [c.idUsuario]: mensajeError(err) })),
      });
  }

  /** "Av. Siempre Viva 123, Buenos Aires, BA (1420)" sin los campos vacíos */
  direccion(): string {
    const d = this.cliente().direccion;
    const partes = [d.calleNro, d.localidad, d.provincia].filter(Boolean).join(', ');
    return [partes, d.codigoPostal ? `(${d.codigoPostal})` : ''].filter(Boolean).join(' ') || '—';
  }
}