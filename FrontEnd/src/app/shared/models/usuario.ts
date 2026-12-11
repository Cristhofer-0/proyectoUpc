/**
 * Modelos de usuario y rol del dominio SIGET.
 *
 * Estos tipos son **puros**: no contienen lógica ni dependen de Angular. Sólo
 * describen la forma del JSON que devuelve el backend (Spring Boot) para los
 * endpoints de `/api/usuarios` y del login.
 *
 * Convenciones aplicadas en todo `shared/models/`:
 * - Los identificadores son `string` (UUID o código correlativo), nunca `number`.
 * - Las fechas son cadenas **ISO-8601** (`string`), no `Date`: es lo que emite
 *   JSON y evita desfases de zona horaria entre el servidor y el navegador.
 */

/**
 * Nombres de los roles de acceso del sistema.
 *
 * Esta es la **fuente canónica** de los roles del dominio SIGET. Cualquier otro
 * sitio (sesión, guardas, menú lateral) debe reutilizar esta unión en lugar de
 * repetir literales sueltos, para que un cambio de rol sea un cambio en un
 * único fichero.
 *
 * - `SOLICITANTE`: registra tickets y consulta los suyos.
 * - `TECNICO`: atiende tickets asignados, cambia estados y registra avances.
 * - `COORDINADOR`: asigna tickets a técnicos y consulta el tablero de indicadores.
 * - `ADMINISTRADOR`: gestiona catálogos y usuarios.
 */
export type RolNombre = 'SOLICITANTE' | 'TECNICO' | 'COORDINADOR' | 'ADMINISTRADOR';

/**
 * Entidad de rol, tal como la expone el catálogo de roles.
 *
 * No es una constante: el backend puede devolver el catálogo completo para
 * poblar listas desplegables o listados de administración.
 */
export interface Rol {
  /** Identificador del rol en la base de datos. */
  id: string;
  /** Nombre del rol; coincide con un valor de {@link RolNombre}. */
  nombre: RolNombre;
  /** Descripción funcional del alcance del rol. */
  descripcion?: string;
  /** Si el rol está activo. Los roles inactivos no se asignan a usuarios nuevos. */
  activo?: boolean;
}

/**
 * Usuario del sistema (entidad de administración de usuarios, HU-011).
 *
 * El cuerpo de alta y edición que espera el backend es
 * `{ nombres, apellidos, correo, password, rolId, activo }`; `password` sólo
 * viaja en las operaciones de escritura, nunca en las respuestas de lectura.
 */
export interface Usuario {
  /** Identificador único del usuario. */
  id: string;
  /** Nombres (primer nombre y nombres intermedios). */
  nombres: string;
  /** Apellidos (paterno y materno). */
  apellidos: string;
  /** Correo institucional; es único en el sistema y sirve de identidad de acceso. */
  correo: string;
  /** Rol asignado al usuario. */
  rol: RolNombre;
  /**
   * Identificador del rol en el catálogo.
   *
   * Opcional porque en las respuestas de lectura suele venir ya el nombre del
   * rol; es obligatorio en las peticiones de escritura (`rolId`).
   */
  rolId?: string;
  /** Si el usuario está activo. Un usuario desactivado no puede autenticarse. */
  activo: boolean;
  /** Fecha de alta (ISO-8601). */
  fechaCreacion?: string;
  /** Fecha de la última actividad del usuario (ISO-8601) o `null` si nunca entró. */
  fechaUltimaActividad?: string | null;
}

/**
 * Proyección ligera de un usuario, usada dentro de otras entidades
 * (tickets, bitácora) donde no tiene sentido arrastrar el expediente completo.
 *
 * Es de **sólo lectura**: el backend la incrusta ya resuelta para evitar que el
 * frontend tenga que encadenar llamadas para mostrar un nombre.
 */
export interface UsuarioResumen {
  /** Identificador del usuario. */
  id: string;
  /** Nombre completo listo para mostrar (por ejemplo, "A. Pérez"). */
  nombre: string;
  /** Rol del usuario en el momento de la consulta. */
  rol?: RolNombre;
}
