import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { catchError, firstValueFrom, map, of } from 'rxjs';
import { AuthService } from '../auth/auth-service';
import { APP_CONFIG } from '../config/app-config';
import { ApiHttpError } from '../http/api-error';
import { mockApiInterceptor } from './mock-api.interceptor';
import { reiniciarDb } from './mock-db';

describe('mockApiInterceptor', () => {
  let http: HttpClient;
  let httpMock: HttpTestingController;
  let auth: AuthService;
  let router: Router;

  /** Ejecuta la petición y devuelve el error normalizado, si lo hay. */
  const pedirError = (url: string): Promise<ApiHttpError> =>
    firstValueFrom(
      http.get<unknown>(url).pipe(
        catchError((error: unknown) => of(error as ApiHttpError)),
        map((valor) => valor as ApiHttpError),
      ),
    );

  beforeEach(() => {
    localStorage.clear();
    reiniciarDb();

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([mockApiInterceptor])),
        provideHttpClientTesting(),
        provideRouter([]),
      ],
    });

    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
    auth = TestBed.inject(AuthService);
    router = TestBed.inject(Router);

    vi.spyOn(router, 'navigate').mockResolvedValue(true);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  it('resuelve el login contra los usuarios semilla y guarda la sesión', async () => {
    const sesion = await firstValueFrom(
      auth.login({ email: 'tecnico@upc.edu.pe', password: 'Password123!' }),
    );

    expect(sesion.token).toBe('mock-token-usr-002');
    expect(sesion.user.email).toBe('tecnico@upc.edu.pe');
    expect(sesion.user.roles).toEqual(['TECNICO']);
    expect(localStorage.getItem(APP_CONFIG.sessionStorageKey)).not.toBeNull();
  });

  it('rechaza las credenciales incorrectas con 401 (CP-012)', async () => {
    const error = (await firstValueFrom(
      auth
        .login({ email: 'tecnico@upc.edu.pe', password: 'incorrecta' })
        .pipe(catchError((fallo: unknown) => of(fallo as ApiHttpError))),
    )) as ApiHttpError;

    expect(error).toBeInstanceOf(ApiHttpError);
    expect(error.status).toBe(401);
  });

  it('devuelve 401 cuando la petición no lleva token (CP-002)', async () => {
    const error = await pedirError('/api/tickets');

    expect(error).toBeInstanceOf(ApiHttpError);
    expect(error.status).toBe(401);
    expect(error.message).toContain('Token');
  });

  it('cierra la sesión ante un 401, como hace el errorInterceptor', async () => {
    await pedirError('/api/tickets');

    expect(localStorage.getItem(APP_CONFIG.sessionStorageKey)).toBeNull();
    expect(router.navigate).toHaveBeenCalledWith(['/login'], { queryParams: { returnUrl: '/' } });
  });

  it('responde con el sobre { data, message } cuando hay sesión', async () => {
    await firstValueFrom(auth.login({ email: 'tecnico@upc.edu.pe', password: 'Password123!' }));

    const sobre = await firstValueFrom<{ data: { total: number }; message?: string }>(
      http.get<{ data: { total: number }; message?: string }>('/api/tickets'),
    );

    expect(sobre.data.total).toBe(13);
    expect(sobre.message).toBeTruthy();
  });

  it('redirige a /403 cuando el solicitante pide un ticket ajeno (CP-013)', async () => {
    await firstValueFrom(auth.login({ email: 'solicitante@upc.edu.pe', password: 'Password123!' }));

    const error = await pedirError('/api/tickets/tkt-0011');

    expect(error.status).toBe(403);
    expect(router.navigate).toHaveBeenCalledWith(['/403'], { queryParams: { returnUrl: '/' } });
  });

  it('no intercepta las peticiones que no son de la API', () => {
    http.get('/otra/ruta').subscribe();

    const req = httpMock.expectOne('/otra/ruta');
    expect(req.request.method).toBe('GET');
    req.flush({});
  });
});
