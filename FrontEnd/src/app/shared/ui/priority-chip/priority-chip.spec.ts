import { ComponentFixture, TestBed } from '@angular/core/testing';
import { PriorityChip } from './priority-chip';

describe('PriorityChip', () => {
  let component: PriorityChip;
  let fixture: ComponentFixture<PriorityChip>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [PriorityChip] }).compileComponents();

    fixture = TestBed.createComponent(PriorityChip);
    component = fixture.componentInstance;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('muestra el nombre de la prioridad', () => {
    fixture.componentRef.setInput('prioridad', 'Alta');
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Alta');
  });

  it.each([
    ['Alta', 'text-priority-alta'],
    ['Media', 'text-priority-media'],
    ['Baja', 'text-priority-baja'],
  ] as const)('usa el token de prioridad %s', (prioridad, token) => {
    fixture.componentRef.setInput('prioridad', prioridad);
    fixture.detectChanges();

    const clase = (fixture.nativeElement as HTMLElement).querySelector('span')?.className ?? '';

    expect(clase).toContain(token);
  });

  it('normaliza el nombre de la prioridad', () => {
    fixture.componentRef.setInput('prioridad', 'ALTA');
    fixture.detectChanges();

    const clase = (fixture.nativeElement as HTMLElement).querySelector('span')?.className ?? '';

    expect(clase).toContain('text-priority-alta');
  });

  it('usa un color neutro para una prioridad desconocida', () => {
    fixture.componentRef.setInput('prioridad', 'Crítica');
    fixture.detectChanges();

    const clase = (fixture.nativeElement as HTMLElement).querySelector('span')?.className ?? '';

    expect(clase).toContain('text-text-muted');
    expect(clase).not.toContain('text-priority-alta');
  });
});
