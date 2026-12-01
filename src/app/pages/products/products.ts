import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SUCURSALES, imagenNeumatico, NEUMATICOS, FiltroMedida, FILTRO_MEDIDA_VACIO, Neumatico, coincideMedida } from '../../interface/catalogo';
import { CotizacionService } from '../../services/cotizacion';
import { BuscadorMedida } from '../../shared/buscador-medida/buscador-medida';
import { ProductDetail } from '../product-detail/product-detail';


/** Minúsculas y sin tildes, para comparar sin importar cómo se escribió */
function normalizar(texto: string): string {
  return texto.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
}

@Component({
  selector: 'app-products',
  imports: [RouterLink, ProductDetail, BuscadorMedida],
  templateUrl: './products.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Products {
  private readonly cotizacionService = inject(CotizacionService);

  readonly sucursales = SUCURSALES;
  readonly imagen = imagenNeumatico;
  private readonly neumaticos = signal(NEUMATICOS);
  readonly busqueda = signal('');
  readonly neumaticosLista = this.neumaticos.asReadonly();

  /** Filtro del buscador por medida (ancho / perfil / rodado) */
  readonly filtroMedida = signal<FiltroMedida>(FILTRO_MEDIDA_VACIO);

  /** Neumático abierto en el popup de detalle (null = cerrado) */
  readonly seleccionado = signal<Neumatico | null>(null);

  abrirDetalle(n: Neumatico): void {
    this.seleccionado.set(n);
  }

  cerrarDetalle(): void {
    this.seleccionado.set(null);
  }

  /** Map articulo → cantidad. El template usa cotizacion().size */
  readonly cotizacion = this.cotizacionService.cantidades;

  readonly filtrados = computed(() => {
    // Primero el buscador por medida, después el de texto
    const filtro = this.filtroMedida();
    const base = this.neumaticos().filter((n) => coincideMedida(n, filtro));

    const q = normalizar(this.busqueda()).trim();
    if (!q) return base;

    // "175/65R14", "175-65 r14", "175 65 14" → ["175", "65", "14"]
    const tokens = q
      .replace(/[\/\-]/g, ' ')
      .replace(/r(?=\d)/g, ' ')
      .split(/\s+/)
      .filter(Boolean);

    // "1756514" → compara solo los dígitos de la medida
    const soloDigitos = q.replace(/\D/g, '');

    return base.filter((n) => {
      const texto = normalizar(`${n.articulo} ${n.proveedor} ${n.medida} ${n.diseno}`).replace(/[\/\-]/g, ' ');
      const coincideTokens = tokens.every((t) => texto.includes(t));
      const coincideMedidaJunta =
        soloDigitos.length >= 3 && n.medida.replace(/\D/g, '').startsWith(soloDigitos);
      return coincideTokens || coincideMedidaJunta;
    });
  });

  private readonly formatoPrecio = new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 0,
  });

  precio(valor: number): string {
    return this.formatoPrecio.format(valor);
  }

  onBusqueda(event: Event): void {
    this.busqueda.set((event.target as HTMLInputElement).value);
  }

  estaCotizado(articulo: number): boolean {
    return this.cotizacionService.esta(articulo);
  }

  toggleCotizar(articulo: number): void {
    this.cotizacionService.toggle(articulo);
  }

  /** Rojo: sin stock o negativo · Ámbar: stock bajo · Verde: stock OK */
  claseStock(valor: number, semaforo: boolean): string {
    if (!semaforo) {
      return valor < 0
        ? 'bg-slate-100 text-red-700 ring-1 ring-inset ring-slate-200'
        : 'bg-slate-100 text-slate-700 ring-1 ring-inset ring-slate-200';
    }
    if (valor <= 0) return 'bg-red-100 text-red-700 ring-1 ring-inset ring-red-200';
    if (valor <= 10) return 'bg-amber-100 text-amber-800 ring-1 ring-inset ring-amber-200';
    return 'bg-emerald-100 text-emerald-800 ring-1 ring-inset ring-emerald-200';
  }
}