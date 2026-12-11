import { ComponentFixture, TestBed } from '@angular/core/testing';
import { LoadingState } from './loading-state';

describe('LoadingState', () => {
  let component: LoadingState;
  let fixture: ComponentFixture<LoadingState>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [LoadingState] }).compileComponents();

    fixture = TestBed.createComponent(LoadingState);
    component = fixture.componentInstance;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('muestra el texto por defecto', () => {
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Cargando');
  });

  it('muestra el texto configurado', () => {
    fixture.componentRef.setInput('message', 'Cargando tickets…');
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Cargando tickets…');
  });

  it('muestra el mensaje de contexto cuando se le pasa', () => {
    fixture.componentRef.setInput('context', 'Consultando al servidor');
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Consultando al servidor');
  });

  it('omite el mensaje de contexto si no se le pasa', () => {
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).textContent).not.toContain('Consultando');
  });

  it('es accesible: rol status y región viva', () => {
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const region = el.querySelector('[role="status"]');

    expect(region).toBeTruthy();
    expect(region?.getAttribute('aria-live')).toBe('polite');
  });
});
