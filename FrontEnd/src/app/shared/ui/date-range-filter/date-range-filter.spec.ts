import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DateRangeFilter, RangoFechas } from './date-range-filter';

describe('DateRangeFilter', () => {
  let component: DateRangeFilter;
  let fixture: ComponentFixture<DateRangeFilter>;

  /** Rango emitido por el filtro en la última prueba. */
  let emitido: RangoFechas | undefined;

  beforeEach(async () => {
    // El reinicio explícito deja la prueba independiente del orden en que el
    // runner ejecute los ficheros de prueba.
    TestBed.resetTestingModule();

    await TestBed.configureTestingModule({ imports: [DateRangeFilter] }).compileComponents();

    fixture = TestBed.createComponent(DateRangeFilter);
    component = fixture.componentInstance;
    emitido = undefined;

    component.aplicado.subscribe((rango) => (emitido = rango));
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('muestra los dos campos de fecha', () => {
    const campos = (fixture.nativeElement as HTMLElement).querySelectorAll('input[type="date"]');

    expect(campos.length).toBe(2);
  });

  it('emite el rango confirmado al pulsar Aplicar', () => {
    const campos = (fixture.nativeElement as HTMLElement).querySelectorAll<HTMLInputElement>(
      'input[type="date"]',
    );

    campos[0].value = '2026-01-01';
    campos[0].dispatchEvent(new Event('input'));
    campos[1].value = '2026-03-31';
    campos[1].dispatchEvent(new Event('input'));
    fixture.detectChanges();

    const boton = (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>(
      'button[type="submit"]',
    );
    boton?.click();

    expect(emitido).toEqual({ desde: '2026-01-01', hasta: '2026-03-31' });
  });

  it('omite las fechas vacías', () => {
    const boton = (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>(
      'button[type="submit"]',
    );
    boton?.click();

    expect(emitido).toEqual({});
  });

  it('avisa cuando la fecha inicial es posterior a la final', () => {
    const campos = (fixture.nativeElement as HTMLElement).querySelectorAll<HTMLInputElement>(
      'input[type="date"]',
    );

    campos[0].value = '2026-05-01';
    campos[0].dispatchEvent(new Event('input'));
    campos[1].value = '2026-01-01';
    campos[1].dispatchEvent(new Event('input'));
    fixture.detectChanges();

    const texto = (fixture.nativeElement as HTMLElement).textContent ?? '';

    expect(texto).toContain('La fecha inicial no puede ser posterior a la fecha final.');
  });

  it('muestra el rango que le llega desde la pantalla', () => {
    fixture.componentRef.setInput('desde', '2026-02-01');
    fixture.componentRef.setInput('hasta', '2026-02-28');
    fixture.detectChanges();

    const campos = (fixture.nativeElement as HTMLElement).querySelectorAll<HTMLInputElement>(
      'input[type="date"]',
    );

    expect(campos[0].value).toBe('2026-02-01');
    expect(campos[1].value).toBe('2026-02-28');
  });
});
