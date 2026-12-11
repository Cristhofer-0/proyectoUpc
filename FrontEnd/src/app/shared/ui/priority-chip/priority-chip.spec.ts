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

  it('usa el token de prioridad alta', () => {
    fixture.componentRef.setInput('prioridad', 'Alta');
    fixture.detectChanges();

    const clase = (fixture.nativeElement as HTMLElement).querySelector('span')?.className ?? '';

    expect(clase).toContain('text-priority-alta');
  });

  it('usa el token de prioridad media', () => {
    fixture.componentRef.setInput('prioridad', 'Media');
    fixture.detectChanges();

    const clase = (fixture.nativeElement as HTMLElement).querySelector('span')?.className ?? '';

    expect(clase).toContain('text-priority-media');
  });

  it('usa el token de prioridad baja', () => {
    fixture.componentRef.setInput('prioridad', 'Baja');
    fixture.detectChanges();

    const clase = (fixture.nativeElement as HTMLElement).querySelector('span')?.className ?? '';

    expect(clase).toContain('text-priority-baja');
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
