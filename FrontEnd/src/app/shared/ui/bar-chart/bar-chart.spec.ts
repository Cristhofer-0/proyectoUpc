import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BarChart } from './bar-chart';

describe('BarChart', () => {
  let component: BarChart;
  let fixture: ComponentFixture<BarChart>;

  beforeEach(async () => {
    TestBed.resetTestingModule();
    await TestBed.configureTestingModule({ imports: [BarChart] }).compileComponents();

    fixture = TestBed.createComponent(BarChart);
    component = fixture.componentInstance;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('dibuja una barra por cada categoría', () => {
    fixture.componentRef.setInput('datos', [
      { etiqueta: 'Nuevo', valor: 4 },
      { etiqueta: 'Cerrado', valor: 2 },
    ]);
    fixture.detectChanges();

    const barras = (fixture.nativeElement as HTMLElement).querySelectorAll('svg rect');

    expect(barras.length).toBe(2);
  });

  it('muestra el valor de cada barra junto a ella', () => {
    fixture.componentRef.setInput('datos', [{ etiqueta: 'Nuevo', valor: 7 }]);
    fixture.componentRef.setInput('sufijo', ' tickets');
    fixture.detectChanges();

    const texto = (fixture.nativeElement as HTMLElement).textContent ?? '';

    expect(texto).toContain('7 tickets');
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

  it('en orientación horizontal crece en alto según el número de categorías', () => {
    fixture.componentRef.setInput('datos', [
      { etiqueta: 'A', valor: 1 },
      { etiqueta: 'B', valor: 2 },
      { etiqueta: 'C', valor: 3 },
    ]);
    fixture.componentRef.setInput('orientacion', 'horizontal');
    fixture.detectChanges();

    const alto = (fixture.nativeElement as HTMLElement).querySelector('svg')?.getAttribute('viewBox');

    expect(alto).toContain('0 0 640 142');
  });

  it('no dibuja nada cuando no hay datos', () => {
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).querySelectorAll('svg rect').length).toBe(0);
  });
});
