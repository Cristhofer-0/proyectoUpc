import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { APP_CONFIG } from '../../core/config/app-config';
import { AuthSession } from '../../core/models/auth';
import { Header } from './header';

describe('Header', () => {
  let component: Header;
  let fixture: ComponentFixture<Header>;

  const sesion: AuthSession = {
    token: 'abc',
    user: { id: '1', email: 'user@upc.edu.pe', fullName: 'Ada Lovelace', roles: ['SOLICITANTE'] },
  };

  beforeEach(async () => {
    localStorage.clear();

    await TestBed.configureTestingModule({
      imports: [Header],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([{ path: 'login', children: [] }]),
      ],
    }).compileComponents();
  });

  afterEach(() => localStorage.clear());

  /** Crea la cabecera y la renderiza con el estado de sesión actual. */
  const render = (): ComponentFixture<Header> => {
    const nuevo = TestBed.createComponent(Header);
    nuevo.detectChanges();
    return nuevo;
  };

  it('should create', () => {
    fixture = render();
    component = fixture.componentInstance;

    expect(component).toBeTruthy();
  });

  it('muestra la marca del producto', () => {
    fixture = render();

    const marca = (fixture.nativeElement as HTMLElement).querySelector('header a');
    expect(marca?.textContent).toContain('SIGET');
  });

  it('muestra "Iniciar sesión" sin sesión activa', () => {
    fixture = render();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('a[href="/login"]')).toBeTruthy();
    expect(el.querySelector('header button')).toBeNull();
  });

  it('muestra "Salir" con sesión activa', () => {
    localStorage.setItem(APP_CONFIG.sessionStorageKey, JSON.stringify(sesion));

    fixture = render();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('header button')?.textContent).toContain('Salir');
    expect(el.querySelector('a[href="/login"]')).toBeNull();
  });

  it('muestra el badge del rol del usuario', () => {
    localStorage.setItem(APP_CONFIG.sessionStorageKey, JSON.stringify(sesion));

    fixture = render();

    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Solicitante');
  });

  it('muestra el nombre y las iniciales del usuario', () => {
    localStorage.setItem(APP_CONFIG.sessionStorageKey, JSON.stringify(sesion));

    fixture = render();

    const el = fixture.nativeElement as HTMLElement;
    const avatar = el.querySelector('header span[aria-hidden="true"]');

    expect(el.textContent).toContain('Ada Lovelace');
    expect(avatar?.textContent?.trim()).toBe('AL');
  });

  it('cierra la sesión al pulsar "Salir"', async () => {
    localStorage.setItem(APP_CONFIG.sessionStorageKey, JSON.stringify(sesion));

    fixture = render();

    (fixture.nativeElement as HTMLElement)
      .querySelector<HTMLButtonElement>('header button')
      ?.click();
    await fixture.whenStable();

    expect(TestBed.inject(Router).url).toBe('/login');
    expect(localStorage.getItem(APP_CONFIG.sessionStorageKey)).toBeNull();
  });
});
