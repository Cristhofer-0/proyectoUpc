import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { APP_CONFIG } from '../../../core/config/app-config';
import { ApiHttpError } from '../../../core/http/api-error';
import { AuthSession } from '../../../core/models/auth';
import { Login } from './login';

describe('Login', () => {
  let component: Login;
  let fixture: ComponentFixture<Login>;
  let httpMock: HttpTestingController;

  const loginUrl = `${APP_CONFIG.apiUrl}/auth/login`;

  const sesion: AuthSession = {
    token: 'abc',
    user: { id: '1', email: 'user@upc.edu.pe', fullName: 'A B', roles: ['SOLICITANTE'] },
  };

  const fillForm = (email: string, password: string) =>
    component['form'].setValue({ email, password });

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [Login],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([{ path: '', children: [] }]),
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Login);
    component = fixture.componentInstance;
    httpMock = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('renderiza la marca, el encabezado y los campos', () => {
    const el = fixture.nativeElement as HTMLElement;

    expect(el.querySelector('.login__wordmark')?.textContent).toContain('SIGET');
    expect(el.querySelector('.login__heading')?.textContent).toContain('Acceso');
    expect(el.querySelector('label[for="email"]')).toBeTruthy();
    expect(el.querySelector('label[for="password"]')).toBeTruthy();
    expect(el.querySelector('app-button button[type="submit"]')).toBeTruthy();
  });

  it('no llama al backend si el formulario es inválido', () => {
    fillForm('no-es-un-correo', '123');

    component['submit']();

    expect(httpMock.match(loginUrl)).toHaveLength(0);
  });

  it('envía las credenciales al backend', () => {
    fillForm('user@upc.edu.pe', '12345678');

    component['submit']();

    const req = httpMock.expectOne(loginUrl);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ email: 'user@upc.edu.pe', password: '12345678' });
    req.flush({ data: sesion });
  });

  it('distingue credenciales incorrectas (401)', () => {
    fillForm('user@upc.edu.pe', '12345678');

    component['submit']();
    httpMock.expectOne(loginUrl).flush({ message: 'Credenciales incorrectas' }, { status: 401, statusText: 'Unauthorized' });

    expect(component['error']()).toContain('incorrectos');
    expect(component['submitting']()).toBe(false);
  });

  it('distingue el backend caído (status 0)', () => {
    fillForm('user@upc.edu.pe', '12345678');

    component['submit']();
    httpMock
      .expectOne(loginUrl)
      .error(new ProgressEvent('error'), { status: 0, statusText: 'Unknown Error' });

    expect(component['error']()).toContain('No hay conexión');
  });

  it('distingue el error del servidor (500)', () => {
    fillForm('user@upc.edu.pe', '12345678');

    component['submit']();
    httpMock.expectOne(loginUrl).flush('boom', { status: 500, statusText: 'Server Error' });

    expect(component['error']()).toContain('El servidor falló');
  });

  it('distingue una respuesta que no es JSON (otro servicio en el puerto)', () => {
    // El parseo JSON ocurre en el HttpClient real, no en HttpTestingController.
    const err = new ApiHttpError(200, 'Unexpected token <');

    expect(component['describeError'](err)).toContain('no es válida');
  });

  it('alterna la visibilidad de la contraseña', () => {
    component['togglePassword']();
    fixture.detectChanges();

    const input = (fixture.nativeElement as HTMLElement).querySelector('#password');
    expect(component['showPassword']()).toBe(true);
    expect(input?.getAttribute('type')).toBe('text');
  });

  it('redirige al inicio si ya hay sesión activa', () => {
    localStorage.setItem(APP_CONFIG.sessionStorageKey, JSON.stringify(sesion));
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

    TestBed.createComponent(Login).detectChanges();

    expect(navigate).toHaveBeenCalledWith(['/']);
  });
});
