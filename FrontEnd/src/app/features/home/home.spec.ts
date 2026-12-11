import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { APP_CONFIG } from '../../core/config/app-config';
import { AuthSession } from '../../core/models/auth';
import { RolNombre } from '../../shared/models/usuario';
import { Home } from './home';

describe('Home', () => {
  let component: Home;
  let fixture: ComponentFixture<Home>;

  beforeEach(async () => {
    localStorage.clear();

    await TestBed.configureTestingModule({
      imports: [Home],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();
  });

  afterEach(() => localStorage.clear());

  /** Inicia sesión con los roles indicados y renderiza el inicio. */
  const render = (roles: RolNombre[]): ComponentFixture<Home> => {
    const sesion: AuthSession = {
      token: 'abc',
      user: { id: '1', email: 'user@upc.edu.pe', fullName: 'Ada Lovelace', roles },
    };
    localStorage.setItem(APP_CONFIG.sessionStorageKey, JSON.stringify(sesion));

    const nuevo = TestBed.createComponent(Home);
    nuevo.detectChanges();
    return nuevo;
  };

  /** Título de la acción principal del rol. */
  const principal = (renderizado: ComponentFixture<Home>): string =>
    (renderizado.nativeElement as HTMLElement)
      .querySelector('#area-principal')
      ?.textContent?.trim() ?? '';

  /** Títulos de las demás áreas del rol. */
  const otras = (renderizado: ComponentFixture<Home>): string[] =>
    Array.from(
      (renderizado.nativeElement as HTMLElement).querySelectorAll('article [data-area]'),
    ).map((titulo) => titulo.textContent?.trim() ?? '');

  it('should create', () => {
    fixture = render(['SOLICITANTE']);
    component = fixture.componentInstance;

    expect(component).toBeTruthy();
  });

  it('identifica el producto y su propósito', () => {
    fixture = render(['SOLICITANTE']);

    expect((fixture.nativeElement as HTMLElement).textContent).toContain(
      'Sistema de Gestión de Tickets de Soporte Técnico',
    );
  });

  it('el solicitante registra un ticket y consulta los suyos', () => {
    fixture = render(['SOLICITANTE']);

    expect(principal(fixture)).toBe('Registrar ticket');
    expect(otras(fixture)).toEqual(['Mis tickets']);
  });

  it('el técnico abre la bandeja de trabajo', () => {
    fixture = render(['TECNICO']);

    expect(principal(fixture)).toBe('Tickets');
    expect(otras(fixture)).toEqual([]);
  });

  it('el coordinador ve la bandeja de trabajo y el tablero', () => {
    fixture = render(['COORDINADOR']);

    expect(principal(fixture)).toBe('Tickets');
    expect(otras(fixture)).toEqual(['Tablero']);
  });

  it('el administrador ve todas las áreas de administración', () => {
    fixture = render(['ADMINISTRADOR']);

    expect(principal(fixture)).toBe('Tickets');
    expect(otras(fixture)).toEqual(['Tablero', 'Catálogos', 'Usuarios']);
  });

  it('enlaza cada área con su ruta', () => {
    fixture = render(['ADMINISTRADOR']);

    const enlaces = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('a')).map(
      (a) => a.getAttribute('href'),
    );

    expect(enlaces).toEqual(['/tickets', '/tablero', '/admin/catalogos', '/admin/usuarios']);
  });

  it('explica el ciclo de vida de un ticket', () => {
    fixture = render(['SOLICITANTE']);

    const texto = (fixture.nativeElement as HTMLElement).textContent;

    expect(texto).toContain('Registra');
    expect(texto).toContain('Analiza');
    expect(texto).toContain('Resuelve');
  });

  it('no muestra nada de la infraestructura del proyecto', () => {
    fixture = render(['ADMINISTRADOR']);

    const texto = (fixture.nativeElement as HTMLElement).textContent;

    expect(texto).not.toContain('Frontend');
    expect(texto).not.toContain('Backend');
    expect(texto).not.toContain('Spring Boot');
  });
});
