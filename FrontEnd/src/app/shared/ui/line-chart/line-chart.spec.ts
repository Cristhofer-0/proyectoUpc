import { ComponentFixture, TestBed } from '@angular/core/testing';
import { LineChart } from './line-chart';

describe('LineChart', () => {
  let component: LineChart;
  let fixture: ComponentFixture<LineChart>;

  beforeEach(async () => {
    TestBed.resetTestingModule();
    await TestBed.configureTestingModule({ imports: [LineChart] }).compileComponents();

    fixture = TestBed.createComponent(LineChart);
    component = fixture.componentInstance;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('dibuja la línea y un punto por cada categoría', () => {
    fixture.componentRef.setInput('datos', [
      { etiqueta: 'ene 26', valor: 3 },
      { etiqueta: 'feb 26', valor: 6 },
    ]);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;

    expect(el.querySelectorAll('svg polyline').length).toBe(1);
    expect(el.querySelectorAll('svg circle').length).toBe(2);
  });

  it('muestra el valor de cada punto', () => {
    fixture.componentRef.setInput('datos', [{ etiqueta: 'ene 26', valor: 9 }]);
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).textContent ?? '').toContain('9');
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

  it('no dibuja la línea cuando no hay datos', () => {
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;

    expect(el.querySelectorAll('svg polyline').length).toBe(0);
    expect(el.querySelectorAll('svg circle').length).toBe(0);
  });
});
