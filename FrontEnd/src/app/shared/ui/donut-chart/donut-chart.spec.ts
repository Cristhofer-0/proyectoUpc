import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DonutChart, OpcionesDonaApex } from './donut-chart';

interface DonutChartAcceso {
  opciones(): OpcionesDonaApex;
}

describe('DonutChart', () => {
  let component: DonutChart;
  let fixture: ComponentFixture<DonutChart>;
  let acceso: DonutChartAcceso;

  beforeEach(async () => {
    TestBed.resetTestingModule();
    await TestBed.configureTestingModule({ imports: [DonutChart] }).compileComponents();

    fixture = TestBed.createComponent(DonutChart);
    component = fixture.componentInstance;
    acceso = component as unknown as DonutChartAcceso;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('configura una serie plana de números y etiquetas para ApexCharts donut', () => {
    fixture.componentRef.setInput('datos', [
      { etiqueta: 'Alta', valor: 3, color: 'var(--color-priority-alta)' },
      { etiqueta: 'Media', valor: 5, color: 'var(--color-priority-media)' },
    ]);
    fixture.detectChanges();

    const opciones = acceso.opciones();

    expect(opciones.chart.type).toBe('donut');
    expect(opciones.series).toEqual([3, 5]);
    expect(opciones.labels).toEqual(['Alta', 'Media']);
    expect(opciones.colors[0]).toMatch(/^#/);
  });

  it('muestra el total en el centro de la dona y en la tabla accesible', () => {
    fixture.componentRef.setInput('textoCentral', 'tickets');
    fixture.componentRef.setInput('datos', [
      { etiqueta: 'Alta', valor: 3 },
      { etiqueta: 'Media', valor: 5 },
    ]);
    fixture.detectChanges();

    const totalConfig = acceso.opciones().plotOptions.pie?.donut?.labels?.total;
    const texto = (fixture.nativeElement as HTMLElement).textContent ?? '';

    expect(totalConfig?.label).toBe('tickets');
    expect(totalConfig?.formatter?.({} as never)).toBe('8');
    expect(texto).toContain('8');
  });

  it('expone el valor y porcentaje de cada categoría en la tabla accesible', () => {
    fixture.componentRef.setInput('datos', [
      { etiqueta: 'Alta', valor: 3 },
      { etiqueta: 'Media', valor: 5 },
    ]);
    fixture.detectChanges();

    const filas = (fixture.nativeElement as HTMLElement).querySelectorAll('table tbody tr');

    expect(filas.length).toBe(2);
    expect(filas[0].textContent).toContain('Alta');
    expect(filas[0].textContent).toContain('37,5');
  });

  it('muestra estado vacío cuando el total es cero', () => {
    fixture.componentRef.setInput('datos', [{ etiqueta: 'Alta', valor: 0 }]);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;

    expect(el.querySelectorAll('table tbody tr').length).toBe(0);
    expect(el.textContent).toContain('Sin datos para mostrar');
  });
});
