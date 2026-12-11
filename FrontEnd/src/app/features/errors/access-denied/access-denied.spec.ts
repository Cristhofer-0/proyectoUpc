import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AccessDenied } from './access-denied';

describe('AccessDenied', () => {
  let component: AccessDenied;
  let fixture: ComponentFixture<AccessDenied>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AccessDenied],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(AccessDenied);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('explica el acceso denegado', () => {
    const el = fixture.nativeElement as HTMLElement;

    expect(el.textContent).toContain('403');
    expect(el.textContent).toContain('Acceso denegado');
  });

  it('ofrece una vuelta al inicio', () => {
    const enlace = (fixture.nativeElement as HTMLElement).querySelector('a[href="/"]');

    expect(enlace?.textContent).toContain('Volver al inicio');
  });

  it('indica cómo resolver el problema', () => {
    expect((fixture.nativeElement as HTMLElement).textContent).toContain(
      'escribe al administrador del sistema',
    );
  });

  it('es accesible: la pantalla se anuncia como alerta', () => {
    expect((fixture.nativeElement as HTMLElement).querySelector('[role="alert"]')).toBeTruthy();
  });

  it('ocupa la pantalla completa, fuera del shell de la aplicación', () => {
    const seccion = (fixture.nativeElement as HTMLElement).querySelector('section');

    expect(seccion?.className).toContain('min-h-screen');
  });
});
