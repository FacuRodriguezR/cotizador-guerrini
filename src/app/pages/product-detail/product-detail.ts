import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { catchError, map, of, startWith, switchMap } from 'rxjs';
import { Article, ArticleDetail, SUCURSALES_STOCK, grupoDeArticulo, stockTotal } from '../../interface/articulos';
import { mensajeError } from '../../services/api-utils';
import { ArticlesService } from '../../services/articles';
import { imagenArticulo, medidaDe, medidaTexto } from '../../services/catalogo';
import { CotizacionService } from '../../services/cotizacion';

interface EstadoDetalle {
  cargando: boolean;
  detalle: ArticleDetail | null;
  error: string | null;
}

@Component({
  selector: 'app-product-detail',
  templateUrl: './product-detail.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:keydown.escape)': 'cerrar.emit()',
  },
})
export class ProductDetail {
  private readonly api = inject(ArticlesService);
  private readonly cotizacionService = inject(CotizacionService);

  /** Artículo del listado (se muestra al instante mientras llega el detalle) */
  readonly articulo = input.required<Article>();
  readonly cerrar = output<void>();

  readonly sucursales = SUCURSALES_STOCK;

  /** GET /api/articles/:articulo — agrega los datos comerciales */
  readonly estado = toSignal(
    toObservable(this.articulo).pipe(
      switchMap((a) =>
        this.api.get(a.articulo).pipe(
          map((detalle): EstadoDetalle => ({ cargando: false, detalle, error: null })),
          catchError((err) => of<EstadoDetalle>({ cargando: false, detalle: null, error: mensajeError(err) })),
          startWith<EstadoDetalle>({ cargando: true, detalle: null, error: null }),
        ),
      ),
    ),
    { initialValue: { cargando: true, detalle: null, error: null } as EstadoDetalle },
  );

  /** El detalle si ya llegó; si no, el artículo del listado */
  readonly a = computed<Article>(() => this.estado().detalle ?? this.articulo());
  readonly comercial = computed(() => this.estado().detalle?.comercial ?? null);

  readonly imagen = computed(() => imagenArticulo(this.a()));
  readonly grupo = computed(() => grupoDeArticulo(this.a()));
  readonly medida = computed(() => medidaDe(this.a()));
  readonly medidaTexto = computed(() => medidaTexto(this.a()));
  readonly stockTotal = computed(() => stockTotal(this.a()));
  readonly cotizado = computed(() => this.cotizacionService.esta(this.a().articulo));

  readonly estadoStock = computed(() => {
    const total = this.stockTotal();
    if (total <= 0) return { label: 'Sin stock', clase: 'bg-red-100 text-red-700 ring-red-200' };
    if (total <= 10) return { label: 'Stock bajo', clase: 'bg-amber-100 text-amber-800 ring-amber-200' };
    return { label: 'Disponible', clase: 'bg-emerald-100 text-emerald-800 ring-emerald-200' };
  });

  /** Filas de la ficha: solo las que tienen dato */
  readonly ficha = computed(() => {
    const a = this.a();
    const c = this.comercial();
    const filas: { label: string; valor: string | number | null | undefined }[] = [
      { label: 'Medida', valor: this.medidaTexto() },
      { label: 'Diseño', valor: a.medidas.diseno },
      { label: 'Tipo', valor: a.medidas.tipo },
      { label: 'Uso', valor: a.medidas.uso },
      { label: 'Telas', valor: a.telas },
      { label: 'Válvula', valor: a.valvula },
      { label: 'Mínimo de compra', valor: c?.minimoCompra },
      { label: 'Unidades por caja', valor: c?.unidadesxCaja },
      { label: 'Peso', valor: c?.peso != null ? `${c.peso} kg` : null },
      { label: 'Volumen', valor: c?.volumen != null ? `${c.volumen} m³` : null },
      { label: 'Origen', valor: c?.origen },
      { label: 'EAN', valor: c?.ean },
      { label: 'Certificado', valor: c?.certificado },
    ];
    return filas.filter((f) => f.valor !== null && f.valor !== undefined && f.valor !== '');
  });

  private readonly formatoPrecio = new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 0,
  });

  precio(valor: number): string {
    return this.formatoPrecio.format(valor);
  }

  claseStock(valor: number): string {
    if (valor <= 0) return 'bg-red-100 text-red-700';
    if (valor <= 10) return 'bg-amber-100 text-amber-800';
    return 'bg-emerald-100 text-emerald-800';
  }

  toggleCotizar(): void {
    this.cotizacionService.toggle(this.a());
  }
}