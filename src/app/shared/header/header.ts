import { Component, computed, inject, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth';

@Component({
  selector: 'app-header',
  imports: [RouterLink],
  templateUrl: './header.html',
})
export class Header {
  private readonly auth = inject(AuthService);

  /** Botón ☰ (solo mobile): abre / cierra el sidenav */
  readonly menu = output<void>();

  /** El logo lleva al inicio de cada rol */
  readonly inicio = computed(() => (this.auth.isAdmin() ? '/admin/clientes' : '/productos'));
}