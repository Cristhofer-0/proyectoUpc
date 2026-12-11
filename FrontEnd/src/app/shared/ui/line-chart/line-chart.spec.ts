import { ComponentFixture, TestBed } from '@angular/core/testing';
import { LineChart, OpcionesLineaApex } from './line-chart';

interface LineChartAcceso {
  opciones(): OpcionesLineaApex;
}

describe('LineChart', () => {
  let component: LineChart;
  let fixture: ComponentFixture<LineChart>;
  let acceso: LineChartAcceso;

  beforeEach(async () => {
    TestBed.resetTestingModule();
    await TestBed.configureTestingModule({ imports: [LineChart] }).compileComponents();

    fixture = TestBed.createComponent(LineChart);
    component = fixture.componentInstance;
    acceso = component as unknown as LineChartAcceso;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('configura un gráfico de área suave en ApexCharts con las categorías mensuales', () => {
    fixture.componentRef.setInput('titulo', 'Evolución mensual de tickets');
    fixture.componentRef.setInput('datos', [
      { etiqueta: 'ene 26', valor: 3 },
      { etiqueta: 'feb 26', valor: 6 },
    ]);
    fixture.detectChanges();

    const opciones = acceso.opciones();

    expect(opciones.chart.type).toBe('area');
    expect(opciones.series).toEqual([{ name: 'Evolución mensual de tickets', data: [3, 6] }]);
    expect(opciones.xaxis.categories).toEqual(['ene 26', 'feb 26']);
    expect(opciones.stroke.curve).toBe('smooth');
    expect(opciones.colors[0]).toMatch(/^#/);
  });

  it('muestra el valor de cada punto con su sufijo', () => {
    fixture.componentRef.setInput('datos', [{ etiqueta: 'ene 26', valor: 9 }]);
    fixture.componentRef.setInput('sufijo', ' tickets');
    fixture.detectChanges();

    const tooltipFormatter = acceso.opciones().tooltip.y as { formatter: (val: number) => string };

    expect((fixture.nativeElement as HTMLElement).textContent ?? '').toContain('9 tickets');
    expect(tooltipFormatter.formatter(9)).toBe('9 tickets');
  });

  it('expone los datos en una tabla para los lectores de pantalla', () => {
    fixture.componentRef.setInput('datos', [
      { etiqueta: 'ene 26', valor: 3 },
      { etiqueta: 'feb 26', valor: 6 },
    ]);
    fixture.detectChanges();

    const filas = (fixture.nativeElement as HTMLElement).querySelectorAll('table tbody tr');

    expect(filas.length).toBe(2);
    expect(filas[1].textContent).toContain('feb 26');
  });

  it('muestra estado vacío cuando no hay datos', () => {
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;

    expect(el.querySelectorAll('table tbody tr').length).toBe(0);
    expect(el.textContent).toContain('Sin datos para mostrar');
  });
});
