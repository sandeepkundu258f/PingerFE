import { Component, inject } from '@angular/core';
import { effect } from '@angular/core';
import { RouterOutlet, RouterLink, RouterLinkActive } from '@angular/router';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { AuthService } from './core/services/auth.service';
import { SignalRService } from './core/services/signalr.service';

@Component({
  selector: 'app-root',
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    MatToolbarModule,
    MatButtonModule,
    MatIconModule,
  ],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  readonly auth = inject(AuthService);
  private readonly signalr = inject(SignalRService);

  constructor() {
    // Fetch the logged-in user's full name whenever a token becomes available.
    effect(() => {
      if (this.auth.isAuthenticated()) {
        this.auth.loadFullName();
      } else {
        this.auth.fullName.set(null);
      }
    });
  }

  logout(): void {
    this.signalr.stop();
    this.auth.logout();
  }
}
