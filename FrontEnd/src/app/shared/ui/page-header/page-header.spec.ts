import { ComponentFixture, TestBed } from '@angular/core/testing';
import { PageHeader } from './page-header';

describe('PageHeader', () => {
  let component: PageHeader;
  let fixture: ComponentFixture<PageHeader>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [PageHeader] }).compileComponents();

    fixture = TestBed.createComponent(PageHeader);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('title', 'Tickets');
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('muestra el titular', () => {
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).querySelector('h1')?.textContent).toContain(
      'Tickets',
    );
  });

  it('muestra el subtítulo cuando se le pasa', () => {
    fixture.componentRef.setInput('subtitle', 'Bandeja de incidencias');
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Bandeja de incidencias');
  });

  it('omite el subtítulo si no se le pasa', () => {
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).querySelector('p')).toBeNull();
  });

  it('proyecta la zona de acciones', () => {
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).querySelector('header')).toBeTruthy();
  });
});
