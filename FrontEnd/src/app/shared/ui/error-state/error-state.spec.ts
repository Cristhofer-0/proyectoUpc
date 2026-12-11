import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ErrorState } from './error-state';

describe('ErrorState', () => {
  let component: ErrorState;
  let fixture: ComponentFixture<ErrorState>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [ErrorState] }).compileComponents();

    fixture = TestBed.createComponent(ErrorState);
    component = fixture.componentInstance;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('muestra el mensaje del error', () => {
    fixture.componentRef.setInput('message', 'No se pudieron cargar los tickets.');
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).textContent).toContain(
      'No se pudieron cargar los tickets.',
    );
  });

  it('muestra el titular cuando se le pasa', () => {
    fixture.componentRef.setInput('title', 'Error de conexión');
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).querySelector('h3')?.textContent).toContain(
      'Error de conexión',
    );
  });

  it('es accesible: rol alert', () => {
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).querySelector('[role="alert"]')).toBeTruthy();
  });

  it('ofrece la acción "Reintentar" por defecto', () => {
    fixture.detectChanges();

    const boton = (fixture.nativeElement as HTMLElement).querySelector('button');

    expect(boton?.textContent).toContain('Reintentar');
  });

  it('omite el botón si se vacía la etiqueta de la acción', () => {
    fixture.componentRef.setInput('actionLabel', '');
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).querySelector('button')).toBeNull();
  });

  it('emite el reintento al pulsar el botón', () => {
    let emitido = false;
    component.retry.subscribe(() => (emitido = true));

    fixture.detectChanges();

    (fixture.nativeElement as HTMLElement).querySelector('button')?.click();

    expect(emitido).toBe(true);
  });
});
