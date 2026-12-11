import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DonutChart } from './donut-chart';

describe('DonutChart', () => {
  let component: DonutChart;
  let fixture: ComponentFixture<DonutChart>;

  beforeEach(async () => {
    TestBed.resetTestingModule();
    await TestBed.configureTestingModule({ imports: [DonutChart] }).compileComponents();

    fixture = TestBed.createComponent(DonutChart);
    component = fixture.componentInstance;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('dibuja un segmento por cada categoría', () => {
    fixture.componentRef.setInput('datos', [
      { etiqueta: 'Alta', valor: 3 },
      { etiqueta: 'Media', valor: 5 },
    ]);
    fixture.detectChanges();

    // El primer círculo es la pista de fondo; el resto son los segmentos.
    const circulos = (fixture.nativeElement as HTMLElement).querySelectorAll('svg circle');

    expect(circulos.length).toBe(3);
  });

  it('muestra el total en el centro de la dona', () => {
    fixture.componentRef.setInput('datos', [
      { etiqueta: 'Alta', valor: 3 },
      { etiqueta: 'Media', valor: 5 },
    ]);
    fixture.detectChanges();

    const texto = (fixture.nativeElement as HTMLElement).textContent ?? '';

    expect(texto).toContain('8');
  });

  it('la leyenda muestra el valor y el porcentaje de cada categoría', () => {
    fixture.componentRef.setInput('datos', [
      { etiqueta: 'Alta', valor: 3 },
      { etiqueta: 'Media', valor: 5 },
    ]);
    fixture.detectChanges();

    const leyenda = (fixture.nativeElement as HTMLElement).querySelectorAll('ul li');

    expect(leyenda.length).toBe(2);
    expect(leyenda[0].textContent).toContain('Alta');
    expect(leyenda[0].textContent).toContain('37,5');
  });

  it('no dibuja segmentos cuando el total es cero', () => {
    fixture.componentRef.setInput('datos', [{ etiqueta: 'Alta', valor: 0 }]);
    fixture.detectChanges();

    const circulos = (fixture.nativeElement as HTMLElement).querySelectorAll('svg circle');

    expect(circulos.length).toBe(1);
  });
});
