import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { Neumatico, SUCURSALES, parsearMedida, cargaKg, velocidadKmh, stockDisponible, imagenNeumatico } from '../../interface/catalogo';
import { CotizacionService, DESCUENTO_CONTADO, precioContado } from '../../services/cotizacion';


@Component({
  selector: 'app-product-detail',
  templateUrl: './product-detail.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:keydown.escape)': 'cerrar.emit()',
  },
})
export class ProductDetail {
  private readonly cotizacionService = inject(CotizacionService);

  readonly neumatico = input.required<Neumatico>();
  readonly cerrar = output<void>();

  readonly sucursales = SUCURSALES;
  readonly descuento = Math.round(DESCUENTO_CONTADO * 100);

  readonly imagen = computed(() => imagenNeumatico(this.neumatico()));
  readonly medida = computed(() => parsearMedida(this.neumatico().medida));
  readonly carga = computed(() => cargaKg(this.neumatico().indiceCarga));
  readonly velocidad = computed(() => velocidadKmh(this.neumatico().indiceVelocidad));
  readonly contado = computed(() => precioContado(this.neumatico().precio));
  readonly cotizado = computed(() => this.cotizacionService.esta(this.neumatico().articulo));

  readonly stockTotal = computed(() => stockDisponible(this.neumatico()));
  readonly estadoStock = computed(() => {
    const total = this.stockTotal();
    if (total <= 0) return { label: 'Sin stock', clase: 'bg-red-100 text-red-700 ring-red-200' };
    if (total <= 10) return { label: 'Stock bajo', clase: 'bg-amber-100 text-amber-800 ring-amber-200' };
    return { label: 'Disponible', clase: 'bg-emerald-100 text-emerald-800 ring-emerald-200' };
  });

  /** Filas de la ficha técnica: solo se muestran las que tienen dato */
  readonly ficha = computed(() => {
    const n = this.neumatico();
    const filas: { label: string; valor: string }[] = [
      { label: 'Medida', valor: n.medida },
      { label: 'Diseño', valor: n.diseno },
      { label: 'Tipo de vehículo', valor: n.tipo ?? '' },
      { label: 'Temporada', valor: n.temporada ?? '' },
      {
        label: 'Índice de carga',
        valor: n.indiceCarga ? `${n.indiceCarga}${this.carga() ? ` · ${this.carga()} kg` : ''}` : '',
      },
      {
        label: 'Índice de velocidad',
        valor: n.indiceVelocidad ? `${n.indiceVelocidad}${this.velocidad() ? ` · ${this.velocidad()} km/h` : ''}` : '',
      },
      { label: 'Run Flat', valor: n.runFlat === undefined ? '' : n.runFlat ? 'Sí' : 'No' },
      { label: 'Origen', valor: n.origen ?? '' },
    ];
    return filas.filter((f) => f.valor);
  });

  private readonly formatoPrecio = new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 0,
  });

  precio(valor: number): string {
    return this.formatoPrecio.format(valor);
  }

  claseStock(valor: number, semaforo: boolean): string {
    if (!semaforo) return valor < 0 ? 'bg-slate-100 text-red-700' : 'bg-slate-100 text-slate-700';
    if (valor <= 0) return 'bg-red-100 text-red-700';
    if (valor <= 10) return 'bg-amber-100 text-amber-800';
    return 'bg-emerald-100 text-emerald-800';
  }

  toggleCotizar(): void {
    this.cotizacionService.toggle(this.neumatico().articulo);
  }
}