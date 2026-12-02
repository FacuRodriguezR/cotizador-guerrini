import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService, INICIO } from '../../services/auth';
import { mensajeError } from '../../services/api-utils';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule],
  templateUrl: './login.html',
})
export class Login {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly showPassword = signal(false);

  readonly form = this.fb.nonNullable.group({
    usuario: ['', [Validators.required, Validators.maxLength(50)]],
    claveWeb: ['', [Validators.required, Validators.maxLength(50)]],
  });

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.loading.set(true);
    this.error.set(null);

    this.auth
      .login(this.form.getRawValue())
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        // Hay token: entra a /home (o a la página que quería ver antes del login)
        next: () => {
          const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
          this.router.navigateByUrl(returnUrl ?? INICIO);
        },
        // 401 "Credenciales inválidas", 429 "Demasiados intentos de login", etc.
        error: (err) => this.error.set(mensajeError(err)),
      });
  }

  hasError(control: 'usuario' | 'claveWeb', error: string): boolean {
    const c = this.form.controls[control];
    return c.touched && c.hasError(error);
  }
}