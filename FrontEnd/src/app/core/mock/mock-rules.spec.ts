import { Bitacora } from '../../shared/models/bitacora';
import { EstadoTicket } from '../../shared/models/ticket';
import { UsuarioResumen } from '../../shared/models/usuario';
import {
  calcularIndicadores,
  calcularSla,
  esEstadoTicket,
  generarCodigoTicket,
  MATRIZ_TRANSICIONES,
  mensajeTransicionInvalida,
  ORDEN_ESTADOS,
  puedeAsignarTicket,
  puedeCambiarEstado,
  puedeCrearTicket,
  puedeReabrir,
  puedeReabrirTicket,
  puedeTransicionar,
  puedeVerIndicadores,
  puedeVerTicket,
  puedeVerTodos,
  transicionesPermitidas,
  transicionesParaRol,
} from './mock-rules';

describe('mock-rules', () => {
  describe('matriz de transiciones', () => {
    it('contiene los 7 estados del ciclo de vida', () => {
      expect(Object.keys(MATRIZ_TRANSICIONES).sort()).toEqual([...ORDEN_ESTADOS].sort());
    });

    it('permite Nuevo → En análisis', () => {
      expect(transicionesPermitidas('Nuevo')).toEqual(['En análisis']);
    });

    it('permite En análisis → En atención | En espera de terceros', () => {
      expect(transicionesPermitidas('En análisis')).toEqual([
        'En atención',
        'En espera de terceros',
      ]);
    });

    it('permite En espera de terceros → En atención', () => {
      expect(transicionesPermitidas('En espera de terceros')).toEqual(['En atención']);
    });

    it('permite En atención → En espera de terceros | Resuelto', () => {
      expect(transicionesPermitidas('En atención')).toEqual(['En espera de terceros', 'Resuelto']);
    });

    it('permite Resuelto → Cerrado', () => {
      expect(transicionesPermitidas('Resuelto')).toEqual(['Cerrado']);
    });

    it('no permite ninguna salida directa desde Cerrado', () => {
      expect(transicionesPermitidas('Cerrado')).toEqual([]);
    });

    it('permite Reabierto → En análisis', () => {
      expect(transicionesPermitidas('Reabierto')).toEqual(['En análisis']);
    });

    it('rechaza la transición Cerrado → En atención (CP-001)', () => {
      expect(puedeTransicionar('Cerrado', 'En atención')).toBe(false);
    });

    it('acepta las transiciones de la matriz y rechaza el resto', () => {
      const permitidas: [EstadoTicket, EstadoTicket][] = [
        ['Nuevo', 'En análisis'],
        ['En análisis', 'En atención'],
        ['En análisis', 'En espera de terceros'],
        ['En espera de terceros', 'En atención'],
        ['En atención', 'En espera de terceros'],
        ['En atención', 'Resuelto'],
        ['Resuelto', 'Cerrado'],
        ['Reabierto', 'En análisis'],
      ];

      for (const [desde, hacia] of permitidas) {
        expect(puedeTransicionar(desde, hacia)).toBe(true);
      }

      expect(puedeTransicionar('Nuevo', 'Resuelto')).toBe(false);
      expect(puedeTransicionar('Nuevo', 'Cerrado')).toBe(false);
      expect(puedeTransicionar('Resuelto', 'En atención')).toBe(false);
    });

    it('explica la regla incumplida en el mensaje del 409 (CP-015)', () => {
      const mensaje = mensajeTransicionInvalida('Cerrado', 'En atención');

      expect(mensaje).toContain('Cerrado');
      expect(mensaje).toContain('En atención');
      expect(mensaje).toContain('reapertura');
    });

    it('indica las transiciones válidas cuando el estado tiene salidas', () => {
      const mensaje = mensajeTransicionInvalida('Nuevo', 'Resuelto');

      expect(mensaje).toContain('En análisis');
    });
  });

  describe('validación de estados', () => {
    it('reconoce los 7 estados del flujo', () => {
      for (const estado of ORDEN_ESTADOS) {
        expect(esEstadoTicket(estado)).toBe(true);
      }
    });

    it('rechaza un estado ajeno al flujo', () => {
      expect(esEstadoTicket('En pruebas')).toBe(false);
    });
  });

  describe('cálculo del SLA (CP-010)', () => {
    const ahora = new Date('2026-12-10T12:00:00.000Z');
    const creadoEn = '2026-12-10T08:00:00.000Z';

    it('informa las horas restantes cuando el ticket está dentro del plazo', () => {
      const sla = calcularSla(creadoEn, 24, 'Nuevo', ahora);

      expect(sla.slaVencido).toBe(false);
      expect(sla.horasRestantesSla).toBe(20);
    });

    it('marca el ticket como vencido cuando se supera el SLA', () => {
      const sla = calcularSla(creadoEn, 2, 'En atención', ahora);

      expect(sla.slaVencido).toBe(true);
      expect(sla.horasRestantesSla).toBeNull();
    });

    it('no cuenta el SLA de un ticket ya resuelto', () => {
      const sla = calcularSla(creadoEn, 2, 'Resuelto', ahora);

      expect(sla.slaVencido).toBe(false);
      expect(sla.horasRestantesSla).toBeNull();
    });

    it('no cuenta el SLA de un ticket cerrado', () => {
      const sla = calcularSla(creadoEn, 2, 'Cerrado', ahora);

      expect(sla.slaVencido).toBe(false);
      expect(sla.horasRestantesSla).toBeNull();
    });

    it('vuelve a contar el SLA de un ticket reabierto', () => {
      const sla = calcularSla(creadoEn, 2, 'Reabierto', ahora);

      expect(sla.slaVencido).toBe(true);
    });
  });

  describe('reapertura (CP-008)', () => {
    it('permite reabrir un ticket resuelto', () => {
      expect(puedeReabrir('Resuelto')).toBe(true);
    });

    it('permite reabrir un ticket cerrado', () => {
      expect(puedeReabrir('Cerrado')).toBe(true);
    });

    it('no permite reabrir un ticket en curso', () => {
      expect(puedeReabrir('Nuevo')).toBe(false);
      expect(puedeReabrir('En análisis')).toBe(false);
      expect(puedeReabrir('En atención')).toBe(false);
      expect(puedeReabrir('En espera de terceros')).toBe(false);
      expect(puedeReabrir('Reabierto')).toBe(false);
    });
  });

  describe('permisos por rol (CP-007 / CP-013)', () => {
    const solicitante: UsuarioResumen = { id: 'usr-001', nombre: 'M. Quispe' };
    const tecnico: UsuarioResumen = { id: 'usr-002', nombre: 'L. Torres' };
    const ticketPropio = { solicitante, tecnico };
    const ticketDeOtro = { solicitante: { id: 'usr-009', nombre: 'Otro' }, tecnico };

    it('sólo el coordinador asigna tickets', () => {
      expect(puedeAsignarTicket('COORDINADOR')).toBe(true);
      expect(puedeAsignarTicket('TECNICO')).toBe(false);
      expect(puedeAsignarTicket('SOLICITANTE')).toBe(false);
      expect(puedeAsignarTicket('ADMINISTRADOR')).toBe(false);
    });

    it('sólo el solicitante registra tickets', () => {
      expect(puedeCrearTicket('SOLICITANTE')).toBe(true);
      expect(puedeCrearTicket('TECNICO')).toBe(false);
      expect(puedeCrearTicket('COORDINADOR')).toBe(false);
    });

    it('el técnico y el coordinador cambian el estado', () => {
      expect(puedeCambiarEstado('TECNICO')).toBe(true);
      expect(puedeCambiarEstado('COORDINADOR')).toBe(true);
      expect(puedeCambiarEstado('SOLICITANTE')).toBe(false);
      expect(puedeCambiarEstado('ADMINISTRADOR')).toBe(false);
    });

    it('sólo el solicitante reabre tickets', () => {
      expect(puedeReabrirTicket('SOLICITANTE')).toBe(true);
      expect(puedeReabrirTicket('TECNICO')).toBe(false);
      expect(puedeReabrirTicket('COORDINADOR')).toBe(false);
    });

    it('el coordinador y el administrador ven todos los tickets', () => {
      expect(puedeVerTodos('COORDINADOR')).toBe(true);
      expect(puedeVerTodos('ADMINISTRADOR')).toBe(true);
      expect(puedeVerTodos('TECNICO')).toBe(false);
      expect(puedeVerTodos('SOLICITANTE')).toBe(false);
    });

    it('el solicitante sólo ve sus propios tickets (CP-013)', () => {
      expect(puedeVerTicket('SOLICITANTE', 'usr-001', ticketPropio)).toBe(true);
      expect(puedeVerTicket('SOLICITANTE', 'usr-001', ticketDeOtro)).toBe(false);
    });

    it('el técnico ve los tickets asignados y los no asignados', () => {
      expect(puedeVerTicket('TECNICO', 'usr-002', ticketPropio)).toBe(true);
      expect(puedeVerTicket('TECNICO', 'usr-002', { solicitante, tecnico: null })).toBe(true);
      expect(
        puedeVerTicket('TECNICO', 'usr-002', {
          solicitante,
          tecnico: { id: 'usr-003', nombre: 'Otro técnico' },
        }),
      ).toBe(false);
    });

    it('el coordinador y el administrador ven el ticket de cualquiera', () => {
      expect(puedeVerTicket('COORDINADOR', 'usr-003', ticketDeOtro)).toBe(true);
      expect(puedeVerTicket('ADMINISTRADOR', 'usr-004', ticketDeOtro)).toBe(true);
    });

    it('sólo el coordinador y el administrador consultan los indicadores', () => {
      expect(puedeVerIndicadores('COORDINADOR')).toBe(true);
      expect(puedeVerIndicadores('ADMINISTRADOR')).toBe(true);
      expect(puedeVerIndicadores('TECNICO')).toBe(false);
      expect(puedeVerIndicadores('SOLICITANTE')).toBe(false);
    });
  });

  describe('transiciones según el rol', () => {
    it('ofrece las transiciones al técnico', () => {
      expect(transicionesParaRol('Nuevo', 'TECNICO')).toEqual(['En análisis']);
    });

    it('no ofrece transiciones a quien no puede cambiar el estado', () => {
      expect(transicionesParaRol('Nuevo', 'SOLICITANTE')).toEqual([]);
    });
  });

  describe('código correlativo (CP-006)', () => {
    it('genera el código con 4 dígitos y prefijo TKT', () => {
      expect(generarCodigoTicket(1)).toBe('TKT-0001');
      expect(generarCodigoTicket(12)).toBe('TKT-0012');
      expect(generarCodigoTicket(1234)).toBe('TKT-1234');
    });
  });

  describe('indicadores (CP-010 / CP-019)', () => {
    const ahora = new Date('2026-12-10T12:00:00.000Z');

    const entrada = (id: string, fechaHora: string): Bitacora => ({
      id,
      autor: { id: 'usr-002', nombre: 'L. Torres' },
      fechaHora,
      tipo: 'COMENTARIO',
      comentario: 'Avance',
    });

    const ticketBase = {
      prioridad: { id: 'pri-002', nombre: 'Media' },
      tecnico: { id: 'usr-002', nombre: 'L. Torres' } as UsuarioResumen | null,
      slaHoras: 24,
      creadoEn: '2026-12-10T06:00:00.000Z',
      fechaResolucion: null as string | null,
      bitacora: [] as Bitacora[],
    };

    it('cuenta los tickets por estado, prioridad y técnico', () => {
      const indicadores = calcularIndicadores(
        [
          { ...ticketBase, estado: 'Nuevo' },
          {
            ...ticketBase,
            estado: 'Resuelto',
            prioridad: { id: 'pri-001', nombre: 'Alta' },
            fechaResolucion: '2026-12-10T09:00:00.000Z',
            bitacora: [entrada('b1', '2026-12-10T08:00:00.000Z')],
          },
        ],
        ahora,
      );

      expect(indicadores.totalTickets).toBe(2);
      expect(indicadores.porEstado.find((item) => item.estado === 'Nuevo')?.total).toBe(1);
      expect(indicadores.porEstado.find((item) => item.estado === 'Resuelto')?.total).toBe(1);
      expect(indicadores.porEstado).toHaveLength(7);
      expect(indicadores.porPrioridad).toEqual([
        { prioridad: 'Alta', total: 1 },
        { prioridad: 'Media', total: 1 },
      ]);
      expect(indicadores.porTecnico).toEqual([{ tecnico: 'L. Torres', total: 2 }]);
    });

    it('calcula el tiempo medio de primera respuesta', () => {
      const indicadores = calcularIndicadores(
        [
          {
            ...ticketBase,
            estado: 'En atención',
            bitacora: [entrada('b1', '2026-12-10T08:00:00.000Z')],
          },
          {
            ...ticketBase,
            estado: 'En atención',
            bitacora: [entrada('b2', '2026-12-10T10:00:00.000Z')],
          },
        ],
        ahora,
      );

      // 2 h y 4 h desde la creación (06:00) → media de 3 h.
      expect(indicadores.tiempoPromedioPrimeraRespuestaHoras).toBe(3);
    });

    it('calcula el tiempo medio de resolución', () => {
      const indicadores = calcularIndicadores(
        [
          {
            ...ticketBase,
            estado: 'Resuelto',
            fechaResolucion: '2026-12-10T09:00:00.000Z',
          },
          {
            ...ticketBase,
            estado: 'Resuelto',
            fechaResolucion: '2026-12-10T08:00:00.000Z',
          },
        ],
        ahora,
      );

      // 3 h y 2 h → media de 2.5 h.
      expect(indicadores.tiempoPromedioResolucionHoras).toBe(2.5);
    });

    it('calcula el cumplimiento y el vencimiento del SLA', () => {
      const indicadores = calcularIndicadores(
        [
          { ...ticketBase, estado: 'Nuevo' },
          {
            ...ticketBase,
            estado: 'Nuevo',
            creadoEn: '2026-12-01T06:00:00.000Z',
          },
          { ...ticketBase, estado: 'Resuelto', fechaResolucion: '2026-12-10T07:00:00.000Z' },
          { ...ticketBase, estado: 'Cerrado', fechaResolucion: '2026-12-10T07:00:00.000Z' },
        ],
        ahora,
      );

      expect(indicadores.totalTickets).toBe(4);
      expect(indicadores.slaVencidoPorcentaje).toBe(25);
      expect(indicadores.cumplimientoSlaPorcentaje).toBe(75);
    });

    it('devuelve ceros cuando no hay tickets', () => {
      const indicadores = calcularIndicadores([], ahora);

      expect(indicadores.totalTickets).toBe(0);
      expect(indicadores.tiempoPromedioPrimeraRespuestaHoras).toBe(0);
      expect(indicadores.tiempoPromedioResolucionHoras).toBe(0);
      expect(indicadores.cumplimientoSlaPorcentaje).toBe(0);
      expect(indicadores.slaVencidoPorcentaje).toBe(0);
    });
  });
});
