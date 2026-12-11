import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { NotFound } from './not-found';

describe('NotFound', () => {
  let component: NotFound;
  let fixture: ComponentFixture<NotFound>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [NotFound],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(NotFound);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('indica que la página no existe', () => {
    const el = fixture.nativeElement as HTMLElement;

    expect(el.textContent).toContain('404');
    expect(el.textContent).toContain('Página no encontrada');
  });

  it('ofrece una vuelta al inicio', () => {
    const enlace = (fixture.nativeElement as HTMLElement).querySelector('a[href="/"]');

    expect(enlace?.textContent).toContain('Volver al inicio');
  });

  it('explica qué ha ocurrido', () => {
    expect((fixture.nativeElement as HTMLElement).textContent).toContain(
      'La dirección que buscas no existe o ha cambiado',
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
