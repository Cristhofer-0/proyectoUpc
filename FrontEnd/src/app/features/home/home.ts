import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { APP_CONFIG } from '../../core/config/app-config';
import { Button } from '../../shared/ui/button/button';
import { Card } from '../../shared/ui/card/card';

@Component({
  selector: 'app-home',
  imports: [Button, Card],
  templateUrl: './home.html',
  host: { class: 'block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Home {
  private readonly router = inject(Router);

  /** Nombre del producto. */
  protected readonly appName = APP_CONFIG.appName;

  /** Descripción oficial del producto. */
  protected readonly appDescription = APP_CONFIG.appDescription;

  protected openDashboard(): void {
    this.router.navigate(['/dashboard']);
  }
}
