import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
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

  it('no muestra avatar ni acciones de sesión cuando hay sesión activa', () => {
    localStorage.setItem(APP_CONFIG.sessionStorageKey, JSON.stringify(sesion));

    fixture = render();

    const el = fixture.nativeElement as HTMLElement;

    expect(el.querySelector('a[href="/login"]')).toBeNull();
    expect(el.querySelector('header button')).toBeNull();
    expect(el.textContent).not.toContain('AL');
  });
});
