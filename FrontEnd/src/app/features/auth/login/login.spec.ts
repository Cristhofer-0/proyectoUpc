import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { APP_CONFIG } from '../../../core/config/app-config';
import { Login } from './login';

describe('Login', () => {
  let component: Login;
  let fixture: ComponentFixture<Login>;
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [Login],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([{ path: 'dashboard', children: [] }]),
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

  it('no llama al backend si el formulario es inválido', () => {
    component['form'].setValue({ email: 'no-es-un-correo', password: '123' });
    component['submit']();

    httpMock.expectNone(`${APP_CONFIG.apiUrl}/auth/login`);
  });

  it('envía las credenciales al backend', () => {
    component['form'].setValue({ email: 'user@upc.edu.pe', password: '12345678' });
    component['submit']();

    const req = httpMock.expectOne(`${APP_CONFIG.apiUrl}/auth/login`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ email: 'user@upc.edu.pe', password: '12345678' });
    req.flush({
      token: 'abc',
      user: { id: '1', email: 'user@upc.edu.pe', fullName: 'A B', roles: [] },
    });
  });
});
