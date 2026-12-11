import { ComponentFixture, TestBed } from '@angular/core/testing';
import { EstadoTicket } from '../../models/ticket';
import { StatusChip } from './status-chip';

describe('StatusChip', () => {
  let component: StatusChip;
  let fixture: ComponentFixture<StatusChip>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [StatusChip] }).compileComponents();

    fixture = TestBed.createComponent(StatusChip);
    component = fixture.componentInstance;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('muestra el nombre del estado', () => {
    fixture.componentRef.setInput('estado', 'En análisis');
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).textContent).toContain('En análisis');
  });

  it('pinta cada estado con un color distinto', () => {
    const estados: EstadoTicket[] = [
      'Nuevo',
      'En análisis',
      'En atención',
      'En espera de terceros',
      'Resuelto',
      'Cerrado',
      'Reabierto',
    ];

    const clases = estados.map((estado) => {
      fixture.componentRef.setInput('estado', estado);
      fixture.detectChanges();

      return (fixture.nativeElement as HTMLElement).querySelector('span')?.className ?? '';
    });

    expect(new Set(clases).size).toBe(estados.length);
  });

  it('usa los tokens del tema para cada estado', () => {
    fixture.componentRef.setInput('estado', 'Resuelto');
    fixture.detectChanges();

    const clase = (fixture.nativeElement as HTMLElement).querySelector('span')?.className ?? '';

    expect(clase).toContain('text-status-resuelto');
  });

  it('distingue el estado reabierto con el color de error', () => {
    fixture.componentRef.setInput('estado', 'Reabierto');
    fixture.detectChanges();

    const clase = (fixture.nativeElement as HTMLElement).querySelector('span')?.className ?? '';

    expect(clase).toContain('text-sla-vencido');
  });
});
