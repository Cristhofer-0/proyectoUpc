import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { APP_CONFIG } from '../config/app-config';
import { AuthSession, LoginCredentials } from '../models/auth';

/** Sesión del usuario: login, logout y acceso al token JWT. */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);

  login(credentials: LoginCredentials): Observable<AuthSession> {
    return this.http
      .post<AuthSession>(`${APP_CONFIG.apiUrl}/auth/login`, credentials)
      .pipe(tap((session) => this.storeToken(session.token)));
  }

  logout(): void {
    localStorage.removeItem(APP_CONFIG.tokenStorageKey);
    this.router.navigate(['/login']);
  }

  get token(): string | null {
    return localStorage.getItem(APP_CONFIG.tokenStorageKey);
  }

  isAuthenticated(): boolean {
    return this.token !== null;
  }

  private storeToken(token: string): void {
    localStorage.setItem(APP_CONFIG.tokenStorageKey, token);
  }
}
