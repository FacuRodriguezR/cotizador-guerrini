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
import { catchError, debounceTime, finalize, map, of, startWith, switchMap } from 'rxjs';
import { AdminClientsQuery, ClientWebSummary, CreateClientWebResponse } from '../../interface/admin';

import { AdminClientsService } from '../../services/admin-clients';
import { mensajeError } from '../../services/api-utils';
import { Paginated } from '../../interface/paginado';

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

type TipoBusqueda = 'usuario' | 'cuenta';

interface EstadoListado {
  cargando: boolean;
  resultado: Paginated<ClientWebSummary> | null;
  error: string | null;
}

const POR_PAGINA = 20;

@Component({
  selector: 'app-crear-usuario',
  imports: [ReactiveFormsModule],
  templateUrl: './crear-usuario.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CrearUsuario {
  private readonly fb = inject(FormBuilder);
  private readonly admin = inject(AdminClientsService);

  // =====================================================
  // Listado: GET /api/admin/clients
  // =====================================================

  readonly tipoBusqueda = signal<TipoBusqueda>('usuario');
  readonly busqueda = signal('');
  readonly page = signal(1);
  /** Se incrementa para volver a pedir el listado (por ejemplo, después de crear un usuario) */
  private readonly recargar = signal(0);

  /** Buscando por cuenta, solo se aceptan enteros > 0 */
  readonly cuentaInvalida = computed(
    () => this.tipoBusqueda() === 'cuenta' && !!this.busqueda().trim() && !/^[1-9]\d*$/.test(this.busqueda().trim()),
  );

  private readonly query = computed<AdminClientsQuery & { _r: number }>(() => {
    const texto = this.busqueda().trim();
    const porCuenta = this.tipoBusqueda() === 'cuenta';
    return {
      page: this.page(),
      limit: POR_PAGINA,
      rol: 'all',
      web: true,
      search: !porCuenta && texto ? texto.slice(0, 50) : undefined,
      nroCuenta: porCuenta && /^[1-9]\d*$/.test(texto) ? Number(texto) : undefined,
      _r: this.recargar(),
    };
  });

  readonly estado = toSignal(
    toObservable(this.query).pipe(
      debounceTime(300),
      switchMap(({ _r, ...q }) =>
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

  readonly usuarios = computed(() => this.estado().resultado?.data ?? []);
  readonly meta = computed(() => this.estado().resultado?.meta ?? null);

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

  // =====================================================
  // Alta: POST /api/admin/clients
  // =====================================================

  readonly enviando = signal(false);
  readonly error = signal<string | null>(null);
  readonly creado = signal<CreateClientWebResponse | null>(null);
  readonly verPassword = signal(false);

  readonly form = this.fb.nonNullable.group(
    {
      nroCuenta: ['', [Validators.required, Validators.pattern(/^[1-9]\d*$/)]],
      usuario: ['', [Validators.required, usuarioValido]],
      password: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(72)]],
      confirmacion: ['', [Validators.required]],
    },
    { validators: clavesIguales },
  );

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
          this.recargar.update((n) => n + 1); // el nuevo usuario aparece en el listado
        },
        // 404 "Cliente no encontrado", 409 "La cuenta ya tiene un usuario web activo", 403 sin permisos…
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