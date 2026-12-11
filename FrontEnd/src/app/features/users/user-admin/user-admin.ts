import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatTableModule } from '@angular/material/table';
import { AuthService } from '../../../core/auth/auth-service';
import { ApiHttpError } from '../../../core/http/api-error';
import { ETIQUETA_ROL } from '../../../layout/menu';
import { RolNombre, Usuario } from '../../../shared/models/usuario';
import { Button } from '../../../shared/ui/button/button';
import { ConfirmDialog, ConfirmDialogData } from '../../../shared/ui/confirm-dialog/confirm-dialog';
import { EmptyState } from '../../../shared/ui/empty-state/empty-state';
import { ErrorState } from '../../../shared/ui/error-state/error-state';
import { LoadingState } from '../../../shared/ui/loading-state/loading-state';
import { PageHeader } from '../../../shared/ui/page-header/page-header';
import { UserService } from './user.service';
import { UsuarioDialog, UsuarioDialogData } from './usuario-dialog';

/**
 * Administración de **usuarios y roles** (HU-011, E3-T2).
 *
 * Listado con `MatTable` (nombres, apellidos, correo, rol, estado y fecha de
 * alta), alta y edición en `MatDialog` y activación/desactivación del
 * usuario.
 *
 * El **correo es único**: cuando el backend responde **409** con
 * `errors.correo`, el mensaje se pinta en el campo correo del formulario, que
 * es donde lo resuelve el diálogo.
 */
@Component({
  selector: 'app-user-admin',
  imports: [
    DatePipe,
    MatDialogModule,
    MatSnackBarModule,
    MatTableModule,
    PageHeader,
    Button,
    LoadingState,
    EmptyState,
    ErrorState,
  ],
  templateUrl: './user-admin.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UserAdmin implements OnInit {
  private readonly usuarios = inject(UserService);
  private readonly auth = inject(AuthService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);

  /** Directorio de usuarios. */
  protected readonly usuariosListado = signal<Usuario[]>([]);

  /** `true` mientras se carga el directorio. */
  protected readonly cargando = signal(true);

  /** Error de la última carga del directorio. */
  protected readonly error = signal<string | null>(null);

  /** Error de una operación que no ocurre dentro de un diálogo. */
  protected readonly errorOperacion = signal<string | null>(null);

  /** Columnas de la tabla de usuarios. */
  protected readonly columnas = [
    'nombres',
    'apellidos',
    'correo',
    'rol',
    'activo',
    'fechaCreacion',
    'acciones',
  ];

  ngOnInit(): void {
    this.cargar();
  }

  /** Vuelve a pedir el directorio de usuarios al servidor. */
  protected cargar(): void {
    this.cargando.set(true);
    this.error.set(null);

    this.usuarios.listarUsuarios().subscribe({
      next: (usuarios) => {
        this.usuariosListado.set(usuarios);
        this.cargando.set(false);
      },
      error: (err: ApiHttpError) => {
        this.error.set(err.message);
        this.cargando.set(false);
      },
    });
  }

  /** Etiqueta legible del rol (reutiliza el mapa canónico del layout). */
  protected etiquetaRol(rol: RolNombre): string {
    return ETIQUETA_ROL[rol] ?? rol;
  }

  /** Abre el diálogo de alta o de edición de un usuario. */
  protected abrirDialogo(usuario?: Usuario): void {
    const datos: UsuarioDialogData = {
      modo: usuario ? 'editar' : 'crear',
      ...(usuario ? { usuario } : {}),
    };

    this.dialog
      .open<UsuarioDialog, UsuarioDialogData, Usuario>(UsuarioDialog, {
        data: datos,
        width: '34rem',
        maxWidth: '95vw',
      })
      .afterClosed()
      .subscribe((guardado) => {
        if (!guardado) {
          return;
        }

        this.cargar();
        this.confirmar(
          `Usuario ${guardado.correo} ${datos.modo === 'crear' ? 'creado' : 'actualizado'}.`,
        );
      });
  }

  /** Indica si la fila corresponde al usuario autenticado actualmente. */
  protected esUsuarioActual(usuario: Usuario): boolean {
    const actual = this.auth.user();
    if (!actual) {
      return false;
    }

    return (
      usuario.id === actual.id ||
      usuario.correo.toLowerCase() === actual.email.toLowerCase()
    );
  }

  /** Activa o desactiva un usuario (con confirmación al desactivar). */
  protected alternarActivo(usuario: Usuario): void {
    if (usuario.activo && this.esUsuarioActual(usuario)) {
      return;
    }

    if (usuario.activo) {
      this.dialog
        .open<ConfirmDialog, ConfirmDialogData, boolean>(ConfirmDialog, {
          data: {
            titulo: 'Desactivar usuario',
            mensaje: `¿Desactivar a ${usuario.nombres} ${usuario.apellidos}? El usuario no podrá iniciar sesión, pero su historial se conserva.`,
            confirmarTexto: 'Desactivar',
            destructivo: true,
          },
          width: '28rem',
          maxWidth: '95vw',
        })
        .afterClosed()
        .subscribe((confirmado) => {
          if (confirmado) {
            this.ejecutarAlternarActivo(usuario);
          }
        });
      return;
    }

    this.ejecutarAlternarActivo(usuario);
  }

  private ejecutarAlternarActivo(usuario: Usuario): void {
    this.usuarios.actualizarUsuario(usuario.id, { activo: !usuario.activo }).subscribe({
      next: () => {
        this.cargar();
        this.confirmar(
          `Usuario ${usuario.correo} ${usuario.activo ? 'desactivado' : 'activado'}.`,
        );
      },
      error: (err: ApiHttpError) => this.errorOperacion.set(err.message),
    });
  }

  /** Muestra la confirmación de la operación (Tabla 3 del §5.1.3). */
  private confirmar(mensaje: string): void {
    this.snackBar.open(mensaje, 'Cerrar', { duration: 4000 });
  }
}
