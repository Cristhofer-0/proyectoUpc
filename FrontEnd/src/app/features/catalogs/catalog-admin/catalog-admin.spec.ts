import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatDialog, MatDialogRef } from '@angular/material/dialog';
import { of } from 'rxjs';
import { APP_CONFIG } from '../../../core/config/app-config';
import { Categoria } from '../../../shared/models/catalogo';
import { CatalogAdmin } from './catalog-admin';
import { CategoriaDialog } from './categoria-dialog';

/** Miembros del componente que la prueba necesita alcanzar. */
interface CatalogAdminAcceso {
  categorias(): Categoria[];
  categoriasCargando(): boolean;
  categoriasError(): string | null;
  alternarCategoria(categoria: Categoria): void;
  abrirCategoria(categoria?: Categoria): void;
}

describe('CatalogAdmin', () => {
  let component: CatalogAdmin;
  let fixture: ComponentFixture<CatalogAdmin>;
  let httpMock: HttpTestingController;
  let acceso: CatalogAdminAcceso;

  /** Categorías de ejemplo que devuelve el servidor. */
  const categorias: Categoria[] = [
    { id: 'cat-1', nombre: 'Hardware', descripcion: 'Equipos', activo: true },
    { id: 'cat-2', nombre: 'Red', activo: false },
  ];

  beforeEach(async () => {
    // El reinicio explícito deja la prueba independiente del orden en que el
    // runner ejecute los ficheros de prueba.
    TestBed.resetTestingModule();

    await TestBed.configureTestingModule({
      imports: [CatalogAdmin],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(CatalogAdmin);
    component = fixture.componentInstance;
    acceso = component as unknown as CatalogAdminAcceso;
    httpMock = TestBed.inject(HttpTestingController);
  });

  /** Responde a las tres peticiones de catálogo que dispara el componente. */
  function responderCatalogos(): void {
    httpMock.expectOne(`${APP_CONFIG.apiUrl}/categorias`).flush({ data: categorias });
    httpMock.expectOne(`${APP_CONFIG.apiUrl}/prioridades`).flush({ data: [] });
    httpMock.expectOne(`${APP_CONFIG.apiUrl}/estados`).flush({ data: [] });
    fixture.detectChanges();
  }

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('pide los tres catálogos al backend al iniciar', () => {
    fixture.detectChanges();

    httpMock.expectOne(`${APP_CONFIG.apiUrl}/categorias`);
    httpMock.expectOne(`${APP_CONFIG.apiUrl}/prioridades`);
    httpMock.expectOne(`${APP_CONFIG.apiUrl}/estados`);
  });

  it('muestra el estado de carga mientras consulta el catálogo', () => {
    fixture.detectChanges();

    expect(acceso.categoriasCargando()).toBe(true);
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Cargando');
  });

  it('pinta las categorías que devuelve el servidor', () => {
    fixture.detectChanges();
    responderCatalogos();

    const texto = (fixture.nativeElement as HTMLElement).textContent ?? '';

    expect(texto).toContain('Hardware');
    expect(texto).toContain('Red');
  });

  it('muestra el estado vacío cuando el catálogo no tiene elementos', () => {
    fixture.detectChanges();

    httpMock.expectOne(`${APP_CONFIG.apiUrl}/categorias`).flush({ data: [] });
    httpMock.expectOne(`${APP_CONFIG.apiUrl}/prioridades`).flush({ data: [] });
    httpMock.expectOne(`${APP_CONFIG.apiUrl}/estados`).flush({ data: [] });
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).textContent).toContain('No hay categorías');
  });

  it('muestra el estado de error y permite reintentar', () => {
    fixture.detectChanges();

    httpMock.expectOne(`${APP_CONFIG.apiUrl}/categorias`).flush(
      { status: 500, message: 'El servidor falló' },
      { status: 500, statusText: 'Internal Server Error' },
    );
    httpMock.expectOne(`${APP_CONFIG.apiUrl}/prioridades`).flush({ data: [] });
    httpMock.expectOne(`${APP_CONFIG.apiUrl}/estados`).flush({ data: [] });
    fixture.detectChanges();

    expect(acceso.categoriasError()).toBeTruthy();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('No se pudieron cargar');
  });

  it('desactiva una categoría sin borrarla del catálogo', () => {
    fixture.detectChanges();
    responderCatalogos();

    const botones = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll('button'),
    ) as HTMLButtonElement[];
    const desactivar = botones.find((boton) => boton.textContent?.includes('Desactivar'));

    desactivar?.click();

    const peticion = httpMock.expectOne(`${APP_CONFIG.apiUrl}/categorias/cat-1`);
    expect(peticion.request.method).toBe('PUT');
    expect(peticion.request.body).toEqual({
      nombre: categorias[0].nombre,
      descripcion: categorias[0].descripcion,
      activo: false,
    });

    peticion.flush({ data: { ...categorias[0], activo: false } });

    // Tras guardar, el catálogo se vuelve a pedir al servidor.
    httpMock.expectOne(`${APP_CONFIG.apiUrl}/categorias`).flush({
      data: [{ ...categorias[0], activo: false }, categorias[1]],
    });
    fixture.detectChanges();

    expect(acceso.categorias()).toHaveLength(2);
  });

  it('vuelve a pedir el catálogo al servidor tras guardar en el diálogo (CP-018)', () => {
    fixture.detectChanges();
    responderCatalogos();

    const nueva: Categoria = { id: 'cat-9', nombre: 'Accesos', activo: true };

    // `MatDialogModule` aporta el `MatDialog` al injector del propio
    // componente (standalone), así que hay que espiar **esa** instancia: la
    // del inyector raíz sería otra distinta.
    const dialogo = fixture.componentRef.injector.get(MatDialog);
    const espia = vi.spyOn(dialogo, 'open');
    espia.mockReturnValue({
      afterClosed: () => of(nueva),
    } as unknown as MatDialogRef<CategoriaDialog>);

    acceso.abrirCategoria();
    fixture.detectChanges();

    // El catálogo se recarga desde la API: la categoría nueva llega del
    // servidor, no de una copia local (CP-018).
    httpMock.expectOne(`${APP_CONFIG.apiUrl}/categorias`).flush({
      data: [...categorias, nueva],
    });
    fixture.detectChanges();

    expect(espia).toHaveBeenCalled();
    expect(acceso.categorias().map((categoria) => categoria.nombre)).toContain('Accesos');
  });
});
