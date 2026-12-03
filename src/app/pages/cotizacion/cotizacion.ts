import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { catchError, finalize, map, of, switchMap } from 'rxjs';
import { Article, SUCURSALES_STOCK, stockTotal } from '../../interface/articulos';
import { OrderResponse } from '../../interface/pedidos';
import { mensajeError } from '../../services/api-utils';
import { AuthService } from '../../services/auth';
import { CatalogoService, imagenArticulo, medidaTexto } from '../../services/catalogo';
import { CorreoService } from '../../services/correo';
import { CotizacionService, MAX_CANTIDAD } from '../../services/cotizacion';
import { ConfirmarPedido } from '../../shared/confirmar-pedido/confirmar-pedido';

const MAX_COMENTARIO = 2000;

@Component({
  selector: 'app-cotizacion',
  imports: [RouterLink, ConfirmarPedido],
  templateUrl: './cotizacion.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Cotizacion {
  protected readonly cotizacion = inject(CotizacionService);
  protected readonly auth = inject(AuthService);
  private readonly correo = inject(CorreoService);
  protected readonly imagen = imagenArticulo;
  protected readonly medida = medidaTexto;
  protected readonly maxComentario = MAX_COMENTARIO;

  // ---- Confirmación (POST /api/orders + correo) ----
  readonly comentario = signal('');
  readonly enviando = signal(false);
  readonly errorPedido = signal<string | null>(null);
  readonly pedidoCreado = signal<OrderResponse | null>(null);

  /** Popup que pide el correo */
  readonly popupAbierto = signal(false);
  /** Resultado del envío del correo: a qué dirección y si falló, por qué */
  readonly correoEnviado = signal<{ destino: string; error: string | null } | null>(null);

  readonly puedeConfirmar = computed(
    () => this.cotizacion.items().length > 0 && this.auth.puedeComprar() && !this.enviando(),
  );

  constructor() {
    // Refresca precios y stock de lo cotizado
    inject(CatalogoService).cargar();
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timerAlerta));
  }

  private readonly formatoPrecio = new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 0,
  });

  precio(valor: number): string {
    return this.formatoPrecio.format(valor);
  }

  stockDe(a: Article): number {
    return stockTotal(a);
  }

  estadoStock(a: Article): string {
    const total = stockTotal(a);
    if (total <= 0) return 'bg-red-100 text-red-700 ring-red-200';
    if (total <= 10) return 'bg-amber-100 text-amber-800 ring-amber-200';
    return 'bg-emerald-100 text-emerald-800 ring-emerald-200';
  }

  /** Sucursales con unidades, para el desglose debajo del total */
  sucursalesConStock(a: Article): { nombre: string; cantidad: number }[] {
    return SUCURSALES_STOCK.flatMap((s) => (a[s.campo] > 0 ? [{ nombre: s.nombre, cantidad: a[s.campo] }] : []));
  }

  onComentario(event: Event): void {
    this.comentario.set((event.target as HTMLTextAreaElement).value.slice(0, MAX_COMENTARIO));
  }

  /** Botón "Confirmar pedido": abre el popup del correo */
  confirmar(): void {
    if (!this.puedeConfirmar()) return;
    this.errorPedido.set(null);
    this.popupAbierto.set(true);
  }

  cerrarPopup(): void {
    if (!this.enviando()) this.popupAbierto.set(false);
  }

  /**
   * 1) Graba el pedido (POST /api/orders).
   * 2) Envía el detalle al correo. Si el correo falla, el pedido igual queda grabado.
   */
  confirmarYEnviar(destino: string): void {
    this.enviando.set(true);
    this.errorPedido.set(null);

    this.cotizacion
      .confirmar(this.comentario())
      .pipe(
        switchMap((pedido) => {
          this.pedidoCreado.set(pedido);
          return this.correo.enviarPedido(destino, pedido, this.auth.user()).pipe(
            map(() => ({ destino, error: null })),
            catchError((err) => of({ destino, error: mensajeError(err) })),
          );
        }),
        finalize(() => this.enviando.set(false)),
      )
      .subscribe({
        next: (resultado) => {
          this.correoEnviado.set(resultado);
          this.comentario.set('');
          this.popupAbierto.set(false);
        },
        // Falló el POST /api/orders: el popup queda abierto con el error
        // (403 "El cliente no puede comprar", 404 "Artículo X no encontrado", etc.)
        error: (err) => this.errorPedido.set(mensajeError(err)),
      });
  }

  // ---- Cantidad con control de stock ----

  readonly alerta = signal<string | null>(null);
  private timerAlerta?: ReturnType<typeof setTimeout>;

  sumar(a: Article, delta: number): void {
    const actual = this.cotizacion.cantidades().get(a.articulo) ?? 0;
    this.validarYSetear(a, actual + delta);
  }

  onCantidad(a: Article, event: Event): void {
    const input = event.target as HTMLInputElement;
    const valor = Number(input.value);
    const final = this.validarYSetear(a, Number.isFinite(valor) ? valor : 1);
    input.value = String(final); // refleja el valor corregido aunque el signal no cambie
  }

  cerrarAlerta(): void {
    clearTimeout(this.timerAlerta);
    this.alerta.set(null);
  }

  /** Si supera el stock (o el máximo de la API), avisa y ajusta. */
  private validarYSetear(a: Article, pedida: number): number {
    const max = Math.min(stockTotal(a), MAX_CANTIDAD);
    const nombre = a.descripcion ?? `artículo ${a.articulo}`;
    let cantidad = Math.max(1, Math.floor(pedida));

    if (cantidad > max) {
      this.mostrarAlerta(
        max <= 0
          ? `No hay stock disponible de ${nombre}.`
          : `Solo hay ${max} ${max === 1 ? 'unidad disponible' : 'unidades disponibles'} de ${nombre}.`,
      );
      cantidad = Math.max(1, max);
    }

    this.cotizacion.setCantidad(a.articulo, cantidad);
    return cantidad;
  }

  private mostrarAlerta(mensaje: string): void {
    clearTimeout(this.timerAlerta);
    this.alerta.set(mensaje);
    this.timerAlerta = setTimeout(() => this.alerta.set(null), 4000);
  }
}