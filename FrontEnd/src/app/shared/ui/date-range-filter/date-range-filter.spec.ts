import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DateRangeFilter, RangoFechas } from './date-range-filter';

describe('DateRangeFilter', () => {
  let component: DateRangeFilter;
  let fixture: ComponentFixture<DateRangeFilter>;

  /** Rango emitido por el filtro en la última prueba. */
  let emitido: RangoFechas | undefined;

  function abrirPersonalizado(): void {
    const botones = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll<HTMLButtonElement>('button[type="button"]'),
    );
    const botonPersonalizado = botones.find((b) => b.textContent?.trim() === 'Personalizado');
    botonPersonalizado?.click();
    fixture.detectChanges();
  }

  beforeEach(async () => {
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

  it('oculta los campos de fecha por defecto y los muestra al elegir Personalizado', () => {
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelectorAll('input[type="date"]').length).toBe(0);

    abrirPersonalizado();

    expect(el.querySelectorAll('input[type="date"]').length).toBe(2);
  });

  it('emite el rango confirmado al pulsar Aplicar en modo Personalizado', () => {
    abrirPersonalizado();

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
    abrirPersonalizado();

    const boton = (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>(
      'button[type="submit"]',
    );
    boton?.click();

    expect(emitido).toEqual({});
  });

  it('avisa cuando la fecha inicial es posterior a la final', () => {
    abrirPersonalizado();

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

  it('muestra el rango que le llega desde la pantalla en modo Personalizado', () => {
    fixture.componentRef.setInput('desde', '2026-02-01');
    fixture.componentRef.setInput('hasta', '2026-02-28');
    fixture.detectChanges();

    const campos = (fixture.nativeElement as HTMLElement).querySelectorAll<HTMLInputElement>(
      'input[type="date"]',
    );

    expect(campos.length).toBe(2);
    expect(campos[0].value).toBe('2026-02-01');
    expect(campos[1].value).toBe('2026-02-28');
  });

  it('aplica un atajo rápido y oculta los campos personalizados', () => {
    abrirPersonalizado();
    expect((fixture.nativeElement as HTMLElement).querySelectorAll('input[type="date"]').length).toBe(2);

    const botones = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll<HTMLButtonElement>('button[type="button"]'),
    );
    botones.find((b) => b.textContent?.trim() === '7 días')?.click();
    fixture.detectChanges();

    expect(emitido?.desde).toBeTruthy();
    expect(emitido?.hasta).toBeTruthy();
    expect((fixture.nativeElement as HTMLElement).querySelectorAll('input[type="date"]').length).toBe(0);
  });
});
