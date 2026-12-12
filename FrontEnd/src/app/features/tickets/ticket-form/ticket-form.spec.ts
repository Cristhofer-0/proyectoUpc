import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { APP_CONFIG } from '../../../core/config/app-config';
import {
  BackendCategoriaDto,
  BackendPrioridadDto,
  BackendTicketDetalleDto,
} from '../../../core/http/backend-mappers';
import { TicketForm } from './ticket-form';

describe('TicketForm', () => {
  let fixture: ComponentFixture<TicketForm>;
  let httpMock: HttpTestingController;

  const base = APP_CONFIG.apiUrl;

  const categorias: BackendCategoriaDto[] = [
    { id: 1, nombre: 'Hardware', descripcion: 'Equipos', activo: true },
  ];

  const prioridades: BackendPrioridadDto[] = [
    {
      id: 2,
      nombre: 'Alta',
      nivel: 2,
      tiempoRespuestaMin: 60,
      tiempoResolucionMin: 480,
      descripcion: null,
      activo: true,
    },
  ];

  const ticketCreado: BackendTicketDetalleDto = {
    ticket: {
      id: 10,
      codigo: 'TKT-0010',
      titulo: 'Falla de monitor',
      estado: { codigo: 'NUEVO', nombre: 'Nuevo', color: '#6B7280' },
      categoria: { id: 1, nombre: 'Hardware' },
      prioridad: { id: 2, nombre: 'Alta', nivel: 2 },
      tecnico: null,
      solicitante: { id: 4, nombre: 'Solicitante SIGET' },
      creadoEn: '2026-12-11T19:50:00Z',
      actualizadoEn: '2026-12-11T19:50:00Z',
      limiteRespuesta: '2026-12-11T20:50:00Z',
      limiteResolucion: '2026-12-12T03:50:00Z',
      sla: {
        respuestaCumplida: null,
        resolucionCumplida: null,
        respuestaVencida: false,
        resolucionVencida: false,
      },
    },
    descripcion: 'El monitor no enciende desde hoy por la manana.',
    fechaAsignacion: null,
    fechaPrimeraRespuesta: null,
    fechaResolucion: null,
    fechaCierre: null,
    cantidadReaperturas: 0,
    bitacora: [],
    version: 0,
    accionesPermitidas: {
      puedeAsignar: false,
      puedeCambiarEstado: false,
      puedeComentar: false,
      puedeReabrir: false,
      transicionesPermitidas: [],
    },
  };

  function responderCatalogos(): void {
    httpMock.expectOne((r) => r.url === `${base}/categorias`).flush(categorias);
    httpMock.expectOne((r) => r.url === `${base}/prioridades`).flush(prioridades);
  }

  beforeEach(async () => {
    TestBed.resetTestingModule();

    await TestBed.configureTestingModule({
      imports: [TicketForm],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([{ path: 'tickets/:id', component: TicketForm }]),
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(TicketForm);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('mantiene el botón deshabilitado con campos vacíos y lo habilita al completar los 4 campos', () => {
    fixture.detectChanges();
    responderCatalogos();
    fixture.detectChanges();

    const botonVisible = fixture.nativeElement.querySelector(
      'app-button[type="submit"] button',
    ) as HTMLButtonElement;
    expect(botonVisible.disabled).toBe(true);

    const component = fixture.componentInstance as unknown as {
      form: { setValue: (v: Record<string, string>) => void };
      enviar: () => void;
    };
    component.form.setValue({
      titulo: 'Falla de monitor',
      descripcion: 'El monitor no enciende desde hoy por la manana.',
      categoriaId: '1',
      prioridadId: '2',
    });
    fixture.detectChanges();

    expect(botonVisible.disabled).toBe(false);

    component.enviar();
    const req = httpMock.expectOne((r) => r.url === `${base}/tickets` && r.method === 'POST');
    expect(req.request.body).toEqual({
      titulo: 'Falla de monitor',
      descripcion: 'El monitor no enciende desde hoy por la manana.',
      categoriaId: 1,
      prioridadId: 2,
    });
    req.flush(ticketCreado);
  });
});
