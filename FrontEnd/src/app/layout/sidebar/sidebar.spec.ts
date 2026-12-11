import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { APP_CONFIG } from '../../core/config/app-config';
import { AuthSession } from '../../core/models/auth';
import { RolNombre } from '../../shared/models/usuario';
import { MENU_ENTRIES } from '../menu';
import { SIDEBAR_COLLAPSED_KEY, Sidebar } from './sidebar';

describe('Sidebar', () => {
  let component: Sidebar;
  let fixture: ComponentFixture<Sidebar>;

  beforeEach(async () => {
    localStorage.clear();

    await TestBed.configureTestingModule({
      imports: [Sidebar],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([{ path: 'login', children: [] }]),
      ],
    }).compileComponents();
  });

  afterEach(() => localStorage.clear());

  /** Crea una sesión con los roles indicados y renderiza el menú. */
  const render = (roles: RolNombre[]): ComponentFixture<Sidebar> => {
    const sesion: AuthSession = {
      token: 'abc',
      user: { id: '1', email: 'user@upc.edu.pe', fullName: 'Ada Lovelace', roles },
    };
    localStorage.setItem(APP_CONFIG.sessionStorageKey, JSON.stringify(sesion));

    const nuevo = TestBed.createComponent(Sidebar);
    nuevo.detectChanges();
    return nuevo;
  };

  /** Etiquetas de las entradas visibles en el menú. */
  const etiquetas = (renderizado: ComponentFixture<Sidebar>): string[] =>
    Array.from((renderizado.nativeElement as HTMLElement).querySelectorAll('nav a')).map(
      (a) => a.textContent?.trim() ?? '',
    );

  it('should create', () => {
    fixture = render(['SOLICITANTE']);
    component = fixture.componentInstance;

    expect(component).toBeTruthy();
  });

  it('el solicitante sólo ve Inicio y Mis tickets', () => {
    fixture = render(['SOLICITANTE']);

    expect(etiquetas(fixture)).toEqual(['Inicio', 'Mis tickets']);
  });

  it('el técnico ve Inicio y Tickets', () => {
    fixture = render(['TECNICO']);

    expect(etiquetas(fixture)).toEqual(['Inicio', 'Tickets']);
  });

  it('el coordinador ve Inicio, Tickets y Tablero', () => {
    fixture = render(['COORDINADOR']);

    expect(etiquetas(fixture)).toEqual(['Inicio', 'Tickets', 'Tablero']);
  });

  it('el administrador ve todas las entradas', () => {
    fixture = render(['ADMINISTRADOR']);

    expect(etiquetas(fixture)).toEqual(['Inicio', 'Tickets', 'Tablero', 'Catálogos', 'Usuarios']);
  });

  it('enlaza a las rutas de cada entrada', () => {
    fixture = render(['ADMINISTRADOR']);

    const enlaces = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll('nav a'),
    ).map((a) => a.getAttribute('href'));

    expect(enlaces).toEqual(['/', '/tickets', '/tablero', '/admin/catalogos', '/admin/usuarios']);
  });

  it('no pinta el menú si no hay sesión', () => {
    fixture = TestBed.createComponent(Sidebar);
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).querySelector('nav')).toBeNull();
    expect((fixture.nativeElement as HTMLElement).querySelector('aside')).toBeNull();
  });

  it('la lista declarativa declara los roles de cada entrada', () => {
    const porEtiqueta = new Map(MENU_ENTRIES.map((entrada) => [entrada.etiqueta, entrada.roles]));

    expect(porEtiqueta.get('Inicio')).toEqual([
      'SOLICITANTE',
      'TECNICO',
      'COORDINADOR',
      'ADMINISTRADOR',
    ]);
    expect(porEtiqueta.get('Tickets')).toEqual(['TECNICO', 'COORDINADOR', 'ADMINISTRADOR']);
    expect(porEtiqueta.get('Mis tickets')).toEqual(['SOLICITANTE']);
    expect(porEtiqueta.get('Tablero')).toEqual(['COORDINADOR', 'ADMINISTRADOR']);
    expect(porEtiqueta.get('Catálogos')).toEqual(['ADMINISTRADOR']);
    expect(porEtiqueta.get('Usuarios')).toEqual(['ADMINISTRADOR']);
  });

  it('inicia expandido por defecto', () => {
    fixture = render(['ADMINISTRADOR']);
    const el = fixture.nativeElement as HTMLElement;
    const boton = el.querySelector('button[aria-expanded]');
    const aside = el.querySelector('aside');

    expect(boton?.getAttribute('aria-expanded')).toBe('true');
    expect(aside?.className).toContain('md:w-[240px]');
  });

  it('alterna entre modo compacto y expandido al hacer clic y persiste en localStorage', () => {
    fixture = render(['ADMINISTRADOR']);
    const el = fixture.nativeElement as HTMLElement;
    const boton = el.querySelector<HTMLButtonElement>('button[aria-expanded]');
    const aside = el.querySelector('aside');

    expect(boton).toBeTruthy();

    boton!.click();
    fixture.detectChanges();

    expect(boton!.getAttribute('aria-expanded')).toBe('false');
    expect(aside?.className).toContain('md:w-[72px]');
    expect(localStorage.getItem(SIDEBAR_COLLAPSED_KEY)).toBe('true');

    boton!.click();
    fixture.detectChanges();

    expect(boton!.getAttribute('aria-expanded')).toBe('true');
    expect(aside?.className).toContain('md:w-[240px]');
    expect(localStorage.getItem(SIDEBAR_COLLAPSED_KEY)).toBe('false');
  });

  it('restaura el estado contraído desde localStorage al crearse', () => {
    localStorage.setItem(SIDEBAR_COLLAPSED_KEY, 'true');
    fixture = render(['TECNICO']);
    const el = fixture.nativeElement as HTMLElement;
    const boton = el.querySelector('button[aria-expanded]');
    const aside = el.querySelector('aside');

    expect(boton?.getAttribute('aria-expanded')).toBe('false');
    expect(aside?.className).toContain('md:w-[72px]');
  });

  it('muestra un icono SVG en cada enlace de navegación', () => {
    fixture = render(['ADMINISTRADOR']);
    const enlaces = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll('nav a'),
    );

    expect(enlaces.length).toBeGreaterThan(0);
    for (const enlace of enlaces) {
      expect(enlace.querySelector('svg')).toBeTruthy();
    }
  });

  it('muestra los datos del usuario, iniciales y rol al pie de la barra lateral', () => {
    fixture = render(['SOLICITANTE']);
    const el = fixture.nativeElement as HTMLElement;

    expect(el.textContent).toContain('Ada Lovelace');
    expect(el.textContent).toContain('AL');
    expect(el.textContent).toContain('Solicitante');
  });

  it('cierra la sesión al pulsar "Salir" en el pie de la barra lateral', async () => {
    fixture = render(['SOLICITANTE']);
    const el = fixture.nativeElement as HTMLElement;
    const botonSalir = el.querySelector<HTMLButtonElement>('button[aria-label="Cerrar sesión"]');

    expect(botonSalir?.textContent).toContain('Salir');

    botonSalir?.click();
    await fixture.whenStable();

    expect(TestBed.inject(Router).url).toBe('/login');
    expect(localStorage.getItem(APP_CONFIG.sessionStorageKey)).toBeNull();
  });
});
