import { ChangeDetectionStrategy, Component, OnInit, input, output } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';

/**
 * Popup de confirmación del pedido: pide el correo al que se envía el detalle.
 * No llama a la API: emite (confirmar) con el correo y el padre graba el pedido.
 */
@Component({
  selector: 'app-confirmar-pedido',
  imports: [ReactiveFormsModule],
  templateUrl: './confirmar-pedido.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:keydown.escape)': 'onCancelar()',
  },
})
export class ConfirmarPedido implements OnInit {
  /** Correo precargado (el del cliente, si tiene) */
  readonly correoInicial = input<string | null | undefined>('');
  readonly articulos = input.required<number>();
  readonly unidades = input.required<number>();
  /** Total ya formateado, ej. "$ 107.250" */
  readonly total = input.required<string>();
  readonly enviando = input(false);
  readonly error = input<string | null>(null);

  readonly confirmar = output<string>();
  readonly cancelar = output<void>();

  readonly correo = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required, Validators.email, Validators.maxLength(254)],
  });

  ngOnInit(): void {
    this.correo.setValue(this.correoInicial() ?? '');
  }

  onConfirmar(): void {
    if (this.enviando()) return;
    if (this.correo.invalid) {
      this.correo.markAsTouched();
      return;
    }
    this.confirmar.emit(this.correo.value.trim());
  }

  onCancelar(): void {
    if (!this.enviando()) this.cancelar.emit();
  }
}