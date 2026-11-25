import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { ButtonModule } from '@openng/optimus-ui/button';
import { ToolbarModule } from '@openng/optimus-ui/toolbar';
import { AuthService } from './services/auth.service';

/** Shell da aplicação: navegação, ação de sair e `router-outlet`. */
@Component({
  imports: [RouterOutlet, RouterLink, RouterLinkActive, ButtonModule, ToolbarModule],
  selector: 'app-root',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  protected readonly auth = inject(AuthService);

  protected sair(): void {
    this.auth.sair();
  }
}
