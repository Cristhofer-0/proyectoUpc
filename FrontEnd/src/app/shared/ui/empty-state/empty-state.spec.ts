import { ComponentFixture, TestBed } from '@angular/core/testing';
import { EmptyState } from './empty-state';

describe('EmptyState', () => {
  let component: EmptyState;
  let fixture: ComponentFixture<EmptyState>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [EmptyState] }).compileComponents();

    fixture = TestBed.createComponent(EmptyState);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('title', 'No hay tickets');
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('muestra el titular y el mensaje', () => {
    fixture.componentRef.setInput('message', 'Todavía no has registrado ninguna solicitud.');
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;

    expect(el.querySelector('h3')?.textContent).toContain('No hay tickets');
    expect(el.textContent).toContain('Todavía no has registrado ninguna solicitud.');
  });

  it('omite el botón si no hay acción', () => {
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).querySelector('button')).toBeNull();
  });

  it('pinta el botón de acción cuando se le pasa la etiqueta', () => {
    fixture.componentRef.setInput('actionLabel', 'Nuevo ticket');
    fixture.detectChanges();

    const boton = (fixture.nativeElement as HTMLElement).querySelector('button');

    expect(boton?.textContent).toContain('Nuevo ticket');
  });

  it('emite la acción al pulsar el botón', () => {
    let emitido = false;
    component.action.subscribe(() => (emitido = true));

    fixture.componentRef.setInput('actionLabel', 'Limpiar filtros');
    fixture.detectChanges();

    (fixture.nativeElement as HTMLElement).querySelector('button')?.click();

    expect(emitido).toBe(true);
  });
});
