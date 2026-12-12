import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { ApiHttpError } from '../../../core/http/api-error';
import { Rol, Usuario } from '../../../shared/models/usuario';
import { ETIQUETA_ROL } from '../../../layout/menu';
import { UserService, UsuarioDatos } from './user.service';

/**
 * Datos que recibe el diálogo de usuario.
 *
 * `modo` decide si el formulario es de alta o de edición; `usuario` sólo
 * está presente en modo edición.
 */
export interface UsuarioDialogData {
  /** Modo del formulario. */
  modo: 'crear' | 'editar';
  /** Usuario a editar (`undefined` en el alta). */
  usuario?: Usuario;
}

/**
 * Diálogo de **alta y edición** de un usuario (HU-011).
 *
 * - El **correo es único**: el backend responde **409** con
 *   `errors.correo` y ese mensaje se pinta **en el campo correo**.
 * - La **contraseña** sólo se pide en el alta (en la edición el usuario
 *   conserva la suya).
 * - El **rol** se elige del catálogo que devuelve `GET /api/roles`.
 */
@Component({
  selector: 'app-usuario-dialog',
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatButtonModule,
    MatCheckboxModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
  ],
  templateUrl: './usuario-dialog.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UsuarioDialog {
  private readonly fb = inject(FormBuilder);
  private readonly usuarios = inject(UserService);

  /** Referencia al diálogo, para cerrarlo desde la plantilla. */
  protected readonly ref = inject<MatDialogRef<UsuarioDialog, Usuario | null>>(MatDialogRef);

  /** Datos con los que se abre el diálogo. */
  protected readonly datos = inject<UsuarioDialogData>(MAT_DIALOG_DATA);

  /** `true` mientras se guarda. */
  protected readonly guardando = signal(false);

  /** Errores por campo que devuelve el backend. */
  protected readonly errores = signal<Record<string, string>>({});

  /** Error general (sin errores por campo). */
  protected readonly errorGeneral = signal<string | null>(null);

  /** Catálogo de roles para el desplegable. */
  protected readonly roles = signal<Rol[]>([]);

  /** `true` mientras se carga el catálogo de roles. */
  protected readonly rolesCargando = signal(true);

  /** Error al cargar el catálogo de roles. */
  protected readonly rolesError = signal<string | null>(null);

  /** `true` si el formulario es de alta (pide contraseña). */
  protected readonly esAlta = this.datos.modo === 'crear';

  /** Formulario del diálogo. */
  protected readonly formulario = this.fb.nonNullable.group({
    nombres: ['', [Validators.required, Validators.maxLength(60)]],
    apellidos: ['', [Validators.required, Validators.maxLength(60)]],
    correo: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.minLength(8)]],
    rolId: ['', [Validators.required]],
    activo: [true],
  });

  constructor() {
    const usuario = this.datos.usuario;

    if (usuario) {
      this.formulario.setValue({
        nombres: usuario.nombres,
        apellidos: usuario.apellidos,
        correo: usuario.correo,
        password: '',
        rolId: usuario.rolId ?? '',
        activo: usuario.activo,
      });
    }

    if (this.esAlta) {
      // En el alta la contraseña es obligatoria (el backend exige 8 caracteres
      // como mínimo); en la edición el usuario conserva la suya.
      this.formulario.controls.password.setValidators([
        Validators.required,
        Validators.minLength(8),
      ]);
      this.formulario.controls.password.updateValueAndValidity();
    }

    this.cargarRoles();
  }

  /** Carga el catálogo de roles que alimenta el desplegable. */
  private cargarRoles(): void {
    this.rolesCargando.set(true);
    this.rolesError.set(null);

    this.usuarios.listarRoles().subscribe({
      next: (roles) => {
        this.roles.set(roles);
        this.rolesCargando.set(false);

        // Si el usuario editado no traía `rolId` explícito (el backend devuelve `rol`),
        // se resuelve su identificador desde el catálogo de roles cargado.
        const actual = this.formulario.controls.rolId.value;
        const usuario = this.datos.usuario;

        if (!actual && usuario?.rol) {
          const encontrado = roles.find((rol) => rol.nombre === usuario.rol);
          if (encontrado) {
            this.formulario.controls.rolId.setValue(encontrado.id);
          }
        } else if (actual && !roles.some((rol) => rol.id === actual)) {
          this.formulario.controls.rolId.setValue(actual);
        }
      },
      error: (err: ApiHttpError) => {
        this.rolesError.set(err.message);
        this.rolesCargando.set(false);
      },
    });
  }

  /** Etiqueta legible de un rol (reutiliza el mapa canónico del layout). */
  protected etiquetaRol(nombre: string): string {
    return ETIQUETA_ROL[nombre as keyof typeof ETIQUETA_ROL] ?? nombre;
  }

  /** Quita el error de un campo cuando el usuario vuelve a escribir en él. */
  protected limpiarError(campo: string): void {
    if (!this.errores()[campo]) {
      return;
    }

    const mapa = { ...this.errores() };
    delete mapa[campo];
    this.errores.set(mapa);
    this.formulario.get(campo)?.updateValueAndValidity();
  }

  /** Guarda el usuario (alta o edición) y cierra el diálogo. */
  protected guardar(): void {
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      return;
    }

    this.guardando.set(true);
    this.errores.set({});
    this.errorGeneral.set(null);

    const valor = this.formulario.getRawValue();
    const datos: UsuarioDatos = {
      nombres: valor.nombres.trim(),
      apellidos: valor.apellidos.trim(),
      correo: valor.correo.trim().toLowerCase(),
      rolId: valor.rolId,
      activo: valor.activo,
      ...(this.esAlta ? { password: valor.password } : {}),
    };

    const existente = this.datos.usuario;
    const peticion =
      this.esAlta || !existente
        ? this.usuarios.crearUsuario(datos)
        : this.usuarios.actualizarUsuario(existente.id, datos);

    peticion.subscribe({
      next: (usuario) => this.ref.close(usuario),
      error: (err: ApiHttpError) => {
        this.guardando.set(false);
        this.pintarError(err);
      },
    });
  }

  /**
   * Traduce el error del backend a los mensajes que se pintan.
   *
   * Los errores por campo van a su campo: el **correo duplicado** (409 con
   * `errors.correo`) se muestra, por tanto, **junto al campo correo**; el
   * resto se muestra como mensaje general.
   */
  private pintarError(err: ApiHttpError): void {
    const campos = Object.entries(err.errors);

    if (campos.length > 0) {
      const mapa: Record<string, string> = {};

      for (const [campo, mensaje] of campos) {
        mapa[campo] = mensaje;
        this.formulario.get(campo)?.setErrors({ backend: true });
        this.formulario.get(campo)?.markAsTouched();
      }

      this.errores.set(mapa);
      return;
    }

    this.errorGeneral.set(err.message);
  }
}
