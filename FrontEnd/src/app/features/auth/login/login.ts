import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../../core/auth/auth-service';
import { Button } from '../../../shared/ui/button/button';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, Button],
  templateUrl: './login.html',
  styleUrl: './login.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Login implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly submitting = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly showPassword = signal(false);

  protected readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8)]],
  });

  ngOnInit(): void {
    if (this.auth.isAuthenticated()) {
      this.router.navigate(['/dashboard']);
    }
  }

  protected togglePassword(): void {
    this.showPassword.update((visible) => !visible);
  }

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.submitting.set(true);
    this.error.set(null);

    this.auth.login(this.form.getRawValue()).subscribe({
      next: () => this.router.navigate(['/dashboard']),
      error: (err: HttpErrorResponse) => {
        this.submitting.set(false);
        this.error.set(this.describeError(err));
      },
    });
  }

  /** El backend aún no existe, así que distingue "caído" de "credenciales malas". */
  protected describeError(err: HttpErrorResponse): string {
    if (err.status === 0) {
      return 'No hay conexión con el servidor. Verifica que el backend esté corriendo en el puerto 8080.';
    }
    if (err.status === 401 || err.status === 403) {
      return 'Correo o contraseña incorrectos.';
    }
    if (err.status >= 500) {
      return 'El servidor falló al procesar la solicitud. Inténtalo de nuevo en un momento.';
    }
    if (err.status === 200) {
      // Otro servicio ocupa el puerto y respondió HTML en lugar de JSON.
      return 'La respuesta del servidor no es válida. Revisa que el backend correcto esté ejecutándose.';
    }
    return 'No pudimos iniciar sesión. Inténtalo de nuevo.';
  }
}
