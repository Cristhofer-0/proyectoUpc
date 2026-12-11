import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Card } from '../../shared/ui/card/card';

@Component({
  selector: 'app-dashboard',
  imports: [RouterLink, Card],
  templateUrl: './dashboard.html',
  host: { class: 'block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Dashboard {}
