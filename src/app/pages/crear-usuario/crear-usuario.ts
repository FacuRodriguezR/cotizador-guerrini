import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  ValidatorFn,
  Validators,
} from '@angular/forms';
import { RouterLink } from '@angular/router';
import { catchError, debounceTime, finalize, map, of, startWith, switchMap } from 'rxjs';
import { CreateClientWebResponse } from '../../interface/admin';
import { AdminClientSummary, AdminClientesQuery } from '../../interface/admin-clientes';
import { AdminClientsService } from '../../services/admin-clients';
import { mensajeError } from '../../services/api-utils';

/** usuario: 3 a 50 caracteres luego de trim() y sin espacios (mismas reglas que el backend) */
const usuarioValido: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const valor = String(control.value ?? '').trim();
  if (!valor) return null; // de "requerido" se encarga Validators.required
  if (/\s/.test(valor)) return { espacios: true };
  if (valor.length < 3) return { corto: true };
  if (valor.length > 50) return { largo: true };
  return null;
};

/** password y confirmación tienen que coincidir */
const clavesIguales: ValidatorFn = (grupo: AbstractControl): ValidationErrors | null => {
  const password = grupo.get('password')?.value;
  const confirmacion = grupo.get('confirmacion')?.value;
  return password && confirmacion && password !== confirmacion ? { distintas: true } : null;
};

const ES_NUMERO = /^[1-9]\d*$/;
const MAX_SUGERENCIAS = 8;

interface EstadoSugerencias {
  cargando: boolean;
  clientes: AdminClientSummary[];
}

@Component({
  selector: 'app-crear-usuario',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './crear-usuario.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CrearUsuario {
  private readonly fb = inject(FormBuilder);
  private readonly admin = inject(AdminClientsService);

  // =====================================================
  // Formulario: POST /api/admin/clients
  // =====================================================

  readonly form = this.fb.nonNullable.group(
    {
      nroCuenta: ['', [Validators.required, Validators.pattern(ES_NUMERO)]],
      usuario: ['', [Validators.required, usuarioValido]],
      password: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(72)]],
      confirmacion: ['', [Validators.required]],
    },
    { validators: clavesIguales },
  );

  readonly enviando = signal(false);
  readonly error = signal<string | null>(null);
  readonly creado = signal<CreateClientWebResponse | null>(null);
  readonly verPassword = signal(false);

  // =====================================================
  // Buscador de cuenta: GET /api/admin/clients (en el servidor)
  // =====================================================

  /** Lo que se escribe en el campo de cuenta */
  readonly textoCuenta = signal('');
  readonly sugerenciasAbiertas = signal(false);
  readonly indiceActivo = signal(-1);
  /** Cliente elegido de la lista (con sus cuentas de cotizador) */
  readonly clienteElegido = signal<AdminClientSummary | null>(null);

  /** Qué buscar: número → nroCuenta exacto; texto → nombre o CUIT. null = no buscar */
  private readonly consulta = computed<AdminClientesQuery | null>(() => {
    const texto = this.textoCuenta().trim();
    if (this.clienteElegido() || !texto) return null;
    if (ES_NUMERO.test(texto)) return { nroCuenta: Number(texto), limit: MAX_SUGERENCIAS };
    if (texto.length < 2) return null;
    return { search: texto.slice(0, 50), limit: MAX_SUGERENCIAS };
  });

  readonly sugerencias = toSignal(
    toObservable(this.consulta).pipe(
      debounceTime(300),
      switchMap((q) =>
        !q
          ? of<EstadoSugerencias>({ cargando: false, clientes: [] })
          : this.admin.list(q).pipe(
            map((res): EstadoSugerencias => ({ cargando: false, clientes: res.data })),
            catchError(() => of<EstadoSugerencias>({ cargando: false, clientes: [] })),
            startWith<EstadoSugerencias>({ cargando: true, clientes: [] }),
          ),
      ),
    ),
    { initialValue: { cargando: false, clientes: [] } as EstadoSugerencias },
  );

  readonly mostrarSugerencias = computed(
    () => this.sugerenciasAbiertas() && !this.clienteElegido() && !!this.consulta(),
  );

  onTextoCuenta(event: Event): void {
    const valor = (event.target as HTMLInputElement).value;
    this.textoCuenta.set(valor);
    this.clienteElegido.set(null);
    this.sugerenciasAbiertas.set(true);
    this.indiceActivo.set(-1);
    // Si escribió un número, se usa directo aunque no lo elija de la lista
    const numero = valor.trim();
    this.form.controls.nroCuenta.setValue(ES_NUMERO.test(numero) ? numero : '');
    this.form.controls.nroCuenta.markAsTouched();
  }

  elegirCliente(c: AdminClientSummary): void {
    this.clienteElegido.set(c);
    this.textoCuenta.set(`${c.nroCuenta} · ${c.nombre ?? 'Sin nombre'}`);
    this.form.controls.nroCuenta.setValue(String(c.nroCuenta));
    this.sugerenciasAbiertas.set(false);
  }

  limpiarCuenta(): void {
    this.clienteElegido.set(null);
    this.textoCuenta.set('');
    this.form.controls.nroCuenta.setValue('');
  }

  /** Flechas para moverse, Enter para elegir, Escape para cerrar */
  onTeclaCuenta(event: KeyboardEvent): void {
    const lista = this.sugerencias().clientes;
    if (!this.mostrarSugerencias() || !lista.length) return;

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      this.indiceActivo.update((i) => (i + 1) % lista.length);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      this.indiceActivo.update((i) => (i <= 0 ? lista.length - 1 : i - 1));
    } else if (event.key === 'Enter' && this.indiceActivo() >= 0) {
      event.preventDefault(); // que no envíe el formulario
      this.elegirCliente(lista[this.indiceActivo()]);
    } else if (event.key === 'Escape') {
      this.sugerenciasAbiertas.set(false);
    }
  }

  cerrarSugerencias(): void {
    // Espera un instante para que el click en una sugerencia llegue antes del blur
    setTimeout(() => this.sugerenciasAbiertas.set(false), 150);
  }

  // =====================================================
  // Envío
  // =====================================================

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const { nroCuenta, usuario, password } = this.form.getRawValue();

    this.enviando.set(true);
    this.error.set(null);

    this.admin
      .create({ nroCuenta: Number(nroCuenta), usuario, password })
      .pipe(finalize(() => this.enviando.set(false)))
      .subscribe({
        next: (res) => {
          this.creado.set(res);
          this.form.reset();
          this.limpiarCuenta();
        },
        // 404 "Cliente no encontrado", 403 sin permisos, 400 validaciones…
        error: (err) => this.error.set(mensajeError(err)),
      });
  }

  crearOtro(): void {
    this.creado.set(null);
    this.error.set(null);
    this.verPassword.set(false);
  }

  invalido(campo: 'nroCuenta' | 'usuario' | 'password' | 'confirmacion'): boolean {
    const c = this.form.controls[campo];
    return c.touched && (c.invalid || (campo === 'confirmacion' && this.form.hasError('distintas')));
  }

  tieneError(campo: 'nroCuenta' | 'usuario' | 'password' | 'confirmacion', error: string): boolean {
    const c = this.form.controls[campo];
    return c.touched && c.hasError(error);
  }
}