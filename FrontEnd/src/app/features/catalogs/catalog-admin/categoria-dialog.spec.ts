import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { APP_CONFIG } from '../../../core/config/app-config';
import { CategoriaDialog } from './categoria-dialog';

describe('CategoriaDialog', () => {
  let component: CategoriaDialog;
  let fixture: ComponentFixture<CategoriaDialog>;
  let httpMock: HttpTestingController;

  /** Cierra el diálogo (no hay ventana real en la prueba). */
  const cerrar = vi.fn();

  beforeEach(async () => {
    TestBed.resetTestingModule();

    await TestBed.configureTestingModule({
      imports: [CategoriaDialog],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: MAT_DIALOG_DATA, useValue: { modo: 'crear' } },
        { provide: MatDialogRef, useValue: { close: cerrar } as unknown as MatDialogRef<CategoriaDialog> },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(CategoriaDialog);
    component = fixture.componentInstance;
    httpMock = TestBed.inject(HttpTestingController);
    cerrar.mockClear();
    fixture.detectChanges();
  });

  afterEach(() => httpMock.verify());

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('exige el nombre antes de enviar nada', () => {
    const boton = (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>(
      'button[type="submit"]',
    );

    boton?.click();

    // Con el formulario inválido no sale ninguna petición.
    httpMock.expectNone(() => true);
    expect(cerrar).not.toHaveBeenCalled();
  });

  it('envía la categoría al backend y cierra el diálogo', () => {
    const campo = (fixture.nativeElement as HTMLElement).querySelector<HTMLInputElement>(
      'input[formcontrolname="nombre"]',
    );

    campo!.value = 'Accesos';
    campo!.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    const boton = (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>(
      'button[type="submit"]',
    );
    boton?.click();

    const peticion = httpMock.expectOne(`${APP_CONFIG.apiUrl}/categorias`);
    expect(peticion.request.method).toBe('POST');
    expect(peticion.request.body.nombre).toBe('Accesos');

    peticion.flush({ data: { id: 'cat-9', nombre: 'Accesos', activo: true } });

    expect(cerrar).toHaveBeenCalledWith({ id: 'cat-9', nombre: 'Accesos', activo: true });
  });

  it('pinta el error del backend junto al campo que lo produjo', () => {
    const campo = (fixture.nativeElement as HTMLElement).querySelector<HTMLInputElement>(
      'input[formcontrolname="nombre"]',
    );

    campo!.value = 'Accesos';
    campo!.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    const boton = (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>(
      'button[type="submit"]',
    );
    boton?.click();

    httpMock.expectOne(`${APP_CONFIG.apiUrl}/categorias`).flush(
      {
        status: 400,
        message: 'Revisa los datos de la categoría.',
        errors: { nombre: 'El nombre es obligatorio.' },
      },
      { status: 400, statusText: 'Bad Request' },
    );
    fixture.detectChanges();

    const error = (fixture.nativeElement as HTMLElement).querySelector('mat-error');

    expect(error?.textContent).toContain('El nombre es obligatorio.');
    expect(cerrar).not.toHaveBeenCalled();
  });

  it('muestra junto al nombre el conflicto de un nombre duplicado (409)', () => {
    const campo = (fixture.nativeElement as HTMLElement).querySelector<HTMLInputElement>(
      'input[formcontrolname="nombre"]',
    );

    campo!.value = 'Hardware';
    campo!.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    const boton = (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>(
      'button[type="submit"]',
    );
    boton?.click();

    httpMock.expectOne(`${APP_CONFIG.apiUrl}/categorias`).flush(
      { status: 409, message: 'Ya existe una categoría con el nombre «Hardware».' },
      { status: 409, statusText: 'Conflict' },
    );
    fixture.detectChanges();

    const error = (fixture.nativeElement as HTMLElement).querySelector('mat-error');

    expect(error?.textContent).toContain('Ya existe una categoría');
  });
});
