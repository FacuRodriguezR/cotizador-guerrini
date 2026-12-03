import { ChangeDetectionStrategy, Component, computed, inject, linkedSignal, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Article, SUCURSALES_STOCK, grupoDeArticulo, gruposDeAgrupamiento } from '../../interface/articulos';
import { AuthService } from '../../services/auth';
import {
  CatalogoService,
  FILTRO_MEDIDA_VACIO,
  FiltroMedida,
  coincideMedida,
  imagenArticulo,
  medidaTexto,
} from '../../services/catalogo';
import { CotizacionService, MAX_ITEMS_PEDIDO } from '../../services/cotizacion';
import { BuscadorMedida } from '../../shared/buscador-medida/buscador-medida';
import { ProductDetail } from '../product-detail/product-detail';

const LOGOS_MARCA: Record<string, string> = {
  DIAMONDBACK: 'diamondback.png',
  DOUBLESTAR: 'doublestar-2.png',
  KUMHO: 'G_kumho_2024.png',
  KPATOS: 'kpatos.png',
  MARSHAL: 'Logo_Marshal.png',
  FIREMAX: 'Marcas_Firemax.png',
  TRIANGLE: 'Marcas_Triangle.png',
  RECONSTRU: 'reconstruccion.png',
  SPEEDWAY: 'speedways.png',
  ZETUM: 'Zetum.png',
};

/** Ruta del logo de una marca, o null si no tenemos logo */
function logoDeMarca(marca: string): string | null {
  const sinEspacios = marca.replace(/[\s-]/g, '');
  const clave = Object.keys(LOGOS_MARCA).find((k) => sinEspacios.includes(k));
  return clave ? `assets/images/brand-guerrini/${LOGOS_MARCA[clave]}` : null;
}

/** Minúsculas y sin tildes, para comparar sin importar cómo se escribió */
function normalizar(texto: string): string {
  return texto.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

/** Marca del artículo (el proveedor), normalizada para agrupar */
function marcaDe(a: Article): string {
  return a.proveedor?.trim().toUpperCase() || 'SIN MARCA';
}

const FILAS_POR_TANDA = 50;

@Component({
  selector: 'app-products',
  imports: [RouterLink, ProductDetail, BuscadorMedida],
  templateUrl: './products.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Products {
  protected readonly catalogo = inject(CatalogoService);
  private readonly auth = inject(AuthService);
  private readonly cotizacionService = inject(CotizacionService);

  readonly sucursales = SUCURSALES_STOCK;
  readonly imagen = imagenArticulo;
  readonly medida = medidaTexto;

  readonly busqueda = signal('');



  // ---- Grupos de proveedor (A / B): etiqueta del título y columna Grupo ----

  /** Grupos que ve el cliente según su agrupamiento ("GRUPO A/B" → A y B) */
  readonly gruposCliente = computed(() => {
    const delCliente = gruposDeAgrupamiento(this.auth.user()?.agrupamiento);
    if (delCliente.length) return delCliente;
    // Si el agrupamiento no se pudo leer, se usan los grupos que vinieron en el catálogo
    const enCatalogo = this.catalogo.articulos().map((a) => grupoDeArticulo(a)).filter((g): g is string => !!g);
    return [...new Set(enCatalogo)].sort();
  });
  /** Texto para mostrar: "A", "B" o "A/B" */
  readonly etiquetaGrupos = computed(() => this.gruposCliente().join('/'));

  grupo(a: Article): string | null {
    return grupoDeArticulo(a);
  }

  /** A en azul, B en violeta, cualquier otro en gris */
  claseGrupo(grupo: string | null): string {
    if (grupo === 'A') return 'bg-blue-50 text-blue-700 ring-blue-200';
    if (grupo === 'B') return 'bg-violet-50 text-violet-700 ring-violet-200';
    return 'bg-slate-100 text-slate-600 ring-slate-200';
  }

  // ---- Filtro por marca ----

  /** 'todas' o el nombre de una marca */
  readonly marcaFiltro = signal<string>('todas');

  /** Marcas del catálogo con su cantidad de artículos, de la que más tiene a la que menos */
  readonly marcas = computed(() => {
    const conteo = new Map<string, number>();
    for (const a of this.catalogo.articulos()) {
      const marca = marcaDe(a);
      conteo.set(marca, (conteo.get(marca) ?? 0) + 1);
    }
    return [...conteo]
      .map(([nombre, cantidad]) => ({ nombre, cantidad, logo: logoDeMarca(nombre) }))
      .sort((x, y) => y.cantidad - x.cantidad || x.nombre.localeCompare(y.nombre, 'es'));
  });

  /** Catálogo filtrado por marca (base del resto de los filtros y del buscador por medida) */
  readonly porMarca = computed(() => {
    const m = this.marcaFiltro();
    const articulos = this.catalogo.articulos();
    return m === 'todas' ? articulos : articulos.filter((a) => marcaDe(a) === m);
  });

  readonly logosRotos = signal<ReadonlySet<string>>(new Set());

  logoRoto(logo: string): void {
    this.logosRotos.update((s) => new Set(s).add(logo));
  }

  elegirMarca(marca: string): void {
    this.marcaFiltro.set(marca);
  }

  // ---- Búsqueda ----

  readonly filtroMedida = signal<FiltroMedida>(FILTRO_MEDIDA_VACIO);
  readonly seleccionado = signal<Article | null>(null);
  readonly aviso = signal<string | null>(null);

  /** Map articulo → cantidad. El template usa cotizacion().size */
  readonly cotizacion = this.cotizacionService.cantidades;

  constructor() {
    this.catalogo.cargar();
  }

  readonly filtrados = computed(() => {
    const filtro = this.filtroMedida();
    const base = this.porMarca().filter((a) => coincideMedida(a, filtro));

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

    return base.filter((a) => {
      const texto = normalizar(
        `${a.articulo} ${a.descripcion ?? ''} ${a.proveedor ?? ''} ${medidaTexto(a)} ${a.medidas.diseno ?? ''}`,
      ).replace(/[\/\-]/g, ' ');
      const coincideTokens = tokens.every((t) => texto.includes(t));
      const coincideMedidaJunta =
        soloDigitos.length >= 3 && medidaTexto(a).replace(/\D/g, '').startsWith(soloDigitos);
      return coincideTokens || coincideMedidaJunta;
    });
  });

  /** Se muestran de a 50 filas; vuelve a 50 cada vez que cambian los filtros */
  readonly limite = linkedSignal({ source: this.filtrados, computation: () => FILAS_POR_TANDA });
  readonly visibles = computed(() => this.filtrados().slice(0, this.limite()));

  verMas(): void {
    this.limite.update((n) => n + FILAS_POR_TANDA);
  }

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

  abrirDetalle(a: Article): void {
    this.seleccionado.set(a);
  }

  cerrarDetalle(): void {
    this.seleccionado.set(null);
  }

  estaCotizado(articulo: number): boolean {
    return this.cotizacionService.esta(articulo);
  }

  toggleCotizar(a: Article): void {
    if (!this.cotizacionService.toggle(a)) {
      this.aviso.set(`La cotización admite hasta ${MAX_ITEMS_PEDIDO} artículos distintos.`);
      setTimeout(() => this.aviso.set(null), 4000);
    }
  }

  /** Rojo: sin stock o negativo · Ámbar: stock bajo · Verde: stock OK */
  claseStock(valor: number): string {
    if (valor <= 0) return 'bg-red-100 text-red-700 ring-1 ring-inset ring-red-200';
    if (valor <= 10) return 'bg-amber-100 text-amber-800 ring-1 ring-inset ring-amber-200';
    return 'bg-emerald-100 text-emerald-800 ring-1 ring-inset ring-emerald-200';
  }
}