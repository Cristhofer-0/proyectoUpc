import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BarChart, OpcionesBarraApex } from './bar-chart';

interface BarChartAcceso {
  opciones(): OpcionesBarraApex;
}

describe('BarChart', () => {
  let component: BarChart;
  let fixture: ComponentFixture<BarChart>;
  let acceso: BarChartAcceso;

  beforeEach(async () => {
    TestBed.resetTestingModule();
    await TestBed.configureTestingModule({ imports: [BarChart] }).compileComponents();

    fixture = TestBed.createComponent(BarChart);
    component = fixture.componentInstance;
    acceso = component as unknown as BarChartAcceso;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('configura una serie cartesiana de ApexCharts con categorías y colores resueltos', () => {
    fixture.componentRef.setInput('titulo', 'Tickets por estado');
    fixture.componentRef.setInput('datos', [
      { etiqueta: 'Nuevo', valor: 4, color: 'var(--color-status-abierto)' },
      { etiqueta: 'Cerrado', valor: 2, color: 'var(--color-text)' },
    ]);
    fixture.detectChanges();

    const opciones = acceso.opciones();

    expect(opciones.chart.type).toBe('bar');
    expect(opciones.series).toEqual([{ name: 'Tickets por estado', data: [4, 2] }]);
    expect(opciones.xaxis.categories).toEqual(['Nuevo', 'Cerrado']);
    expect(opciones.colors[0]).toMatch(/^#/);
    expect(opciones.plotOptions.bar?.distributed).toBe(true);
    expect(opciones.plotOptions.bar?.dataLabels?.position).toBe('top');
    expect(opciones.dataLabels.offsetY).toBeLessThan(0);
  });

  it('formatea los valores con el sufijo indicado', () => {
    fixture.componentRef.setInput('datos', [{ etiqueta: 'Nuevo', valor: 7 }]);
    fixture.componentRef.setInput('sufijo', ' tickets');
    fixture.detectChanges();

    const texto = (fixture.nativeElement as HTMLElement).textContent ?? '';
    const tooltipFormatter = acceso.opciones().tooltip.y as { formatter: (val: number) => string };

    expect(texto).toContain('7 tickets');
    expect(tooltipFormatter.formatter(7)).toBe('7 tickets');
  });

  it('expone los datos en una tabla para los lectores de pantalla', () => {
    fixture.componentRef.setInput('datos', [
      { etiqueta: 'Nuevo', valor: 4 },
      { etiqueta: 'Cerrado', valor: 2 },
    ]);
    fixture.detectChanges();

    const filas = (fixture.nativeElement as HTMLElement).querySelectorAll('table tbody tr');

    expect(filas.length).toBe(2);
    expect(filas[0].textContent).toContain('Nuevo');
  });

  it('en orientación horizontal activa barras horizontales y ajusta el alto según categorías', () => {
    fixture.componentRef.setInput('datos', [
      { etiqueta: 'A', valor: 1 },
      { etiqueta: 'B', valor: 2 },
      { etiqueta: 'C', valor: 3 },
      { etiqueta: 'D', valor: 4 },
      { etiqueta: 'E', valor: 5 },
    ]);
    fixture.componentRef.setInput('orientacion', 'horizontal');
    fixture.detectChanges();

    const opciones = acceso.opciones();

    expect(opciones.plotOptions.bar?.horizontal).toBe(true);
    expect(opciones.plotOptions.bar?.dataLabels?.position).toBe('top');
    expect(opciones.dataLabels.textAnchor).toBe('start');
    expect(opciones.dataLabels.offsetX).toBeGreaterThan(0);
    expect(opciones.chart.height).toBe(5 * 46 + 56);
  });

  it('muestra estado vacío cuando no hay datos', () => {
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;

    expect(el.querySelectorAll('table tbody tr').length).toBe(0);
    expect(el.textContent).toContain('Sin datos para mostrar');
  });
});
