import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Pagina } from '../models/paginacion';
import { Paginator, PaginacionRequest } from './paginator';

describe('Paginator', () => {
  let component: Paginator;
  let fixture: ComponentFixture<Paginator>;

  /** Página de ejemplo con 47 registros de 10 en 10 (5 páginas). */
  const pagina: Pagina<unknown> = {
    content: [],
    page: 0,
    size: 10,
    total: 47,
    totalPages: 5,
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [Paginator] }).compileComponents();

    fixture = TestBed.createComponent(Paginator);
    component = fixture.componentInstance;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('muestra el rango de registros', () => {
    fixture.componentRef.setInput('pagina', pagina);
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Mostrando 1–10 de 47');
  });

  it('muestra el rango de la página actual', () => {
    fixture.componentRef.setInput('pagina', { ...pagina, page: 2 });
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Mostrando 21–30 de 47');
  });

  it('muestra un rango vacío cuando no hay registros', () => {
    fixture.componentRef.setInput('pagina', {
      content: [],
      page: 0,
      size: 10,
      total: 0,
      totalPages: 0,
    });
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Mostrando 0–0 de 0');
  });

  it('deshabilita el botón anterior en la primera página', () => {
    fixture.componentRef.setInput('pagina', pagina);
    fixture.detectChanges();

    const botones = (fixture.nativeElement as HTMLElement).querySelectorAll('button');
    const anterior = Array.from(botones).find((b) => b.textContent?.includes('Anterior'));

    expect(anterior?.disabled).toBe(true);
  });

  it('deshabilita el botón siguiente en la última página', () => {
    fixture.componentRef.setInput('pagina', { ...pagina, page: 4 });
    fixture.detectChanges();

    const botones = (fixture.nativeElement as HTMLElement).querySelectorAll('button');
    const siguiente = Array.from(botones).find((b) => b.textContent?.includes('Siguiente'));

    expect(siguiente?.disabled).toBe(true);
  });

  it('emite la página anterior', () => {
    let emitido: PaginacionRequest | null = null;
    component.pageChange.subscribe((evento) => (emitido = evento));

    fixture.componentRef.setInput('pagina', { ...pagina, page: 1 });
    fixture.detectChanges();

    const botones = (fixture.nativeElement as HTMLElement).querySelectorAll('button');
    Array.from(botones)
      .find((b) => b.textContent?.includes('Anterior'))
      ?.click();

    expect(emitido).toEqual({ page: 0, size: 10 });
  });

  it('emite la página siguiente', () => {
    let emitido: PaginacionRequest | null = null;
    component.pageChange.subscribe((evento) => (emitido = evento));

    fixture.componentRef.setInput('pagina', pagina);
    fixture.detectChanges();

    const botones = (fixture.nativeElement as HTMLElement).querySelectorAll('button');
    Array.from(botones)
      .find((b) => b.textContent?.includes('Siguiente'))
      ?.click();

    expect(emitido).toEqual({ page: 1, size: 10 });
  });

  it('emite la primera página con el tamaño elegido', () => {
    let emitido: PaginacionRequest | null = null;
    component.pageChange.subscribe((evento) => (emitido = evento));

    fixture.componentRef.setInput('pagina', { ...pagina, page: 3 });
    fixture.detectChanges();

    const select = (fixture.nativeElement as HTMLElement).querySelector(
      'select',
    ) as HTMLSelectElement;
    select.value = '25';
    select.dispatchEvent(new Event('change'));
    fixture.detectChanges();

    expect(emitido).toEqual({ page: 0, size: 25 });
  });

  it('ofrece los tamaños de página configurados', () => {
    fixture.componentRef.setInput('pageSizes', [5, 15]);
    fixture.detectChanges();

    const opciones = (fixture.nativeElement as HTMLElement).querySelectorAll('option');

    expect(opciones.length).toBe(2);
    expect(opciones[0].textContent?.trim()).toBe('5');
    expect(opciones[1].textContent?.trim()).toBe('15');
  });
});
