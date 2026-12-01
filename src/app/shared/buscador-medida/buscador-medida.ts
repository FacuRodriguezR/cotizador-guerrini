import { ChangeDetectionStrategy, Component, computed, input, model } from '@angular/core';
import { Neumatico, parsearMedida, MedidaParseada, FILTRO_MEDIDA_VACIO, FiltroMedida } from '../../interface/catalogo';


type Campo = keyof FiltroMedida;
const CAMPOS: Campo[] = ['ancho', 'perfil', 'rodado'];

/**
 * Buscador por medida: cada select ofrece solo los valores que existen
 * combinados con lo ya elegido en los otros, así nunca da cero resultados.
 */
@Component({
  selector: 'app-buscador-medida',
  templateUrl: './buscador-medida.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BuscadorMedida {
  readonly neumaticos = input.required<Neumatico[]>();
  readonly filtro = model<FiltroMedida>(FILTRO_MEDIDA_VACIO);

  /** Medidas del catálogo ya desarmadas en ancho/perfil/rodado */
  private readonly medidas = computed(() =>
    this.neumaticos()
      .map((n) => parsearMedida(n.medida))
      .filter((m): m is MedidaParseada => m !== null),
  );

  readonly anchos = computed(() => this.opciones('ancho'));
  readonly perfiles = computed(() => this.opciones('perfil'));
  readonly rodados = computed(() => this.opciones('rodado'));

  readonly activo = computed(() => CAMPOS.some((c) => this.filtro()[c]));

  seleccionar(campo: Campo, event: Event): void {
    const valor = (event.target as HTMLSelectElement).value;
    this.filtro.update((f) => ({ ...f, [campo]: valor }));
  }

  limpiar(): void {
    this.filtro.set(FILTRO_MEDIDA_VACIO);
  }

  /** Valores posibles de un campo, respetando lo elegido en los otros dos */
  private opciones(campo: Campo): string[] {
    const f = this.filtro();
    const valores = this.medidas()
      .filter((m) => CAMPOS.every((c) => c === campo || !f[c] || m[c] === f[c]))
      .map((m) => m[campo]);
    return [...new Set(valores)].sort((a, b) => Number(a) - Number(b));
  }
}