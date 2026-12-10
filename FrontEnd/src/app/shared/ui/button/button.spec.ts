import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Button } from './button';

describe('Button', () => {
  let component: Button;
  let fixture: ComponentFixture<Button>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [Button] }).compileComponents();

    fixture = TestBed.createComponent(Button);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('label', 'Guardar');
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('muestra la etiqueta', () => {
    fixture.detectChanges();

    const button = (fixture.nativeElement as HTMLElement).querySelector('button');
    expect(button?.textContent).toContain('Guardar');
  });

  it('emite pressed al hacer clic', () => {
    let emitted = false;
    component.pressed.subscribe(() => (emitted = true));
    fixture.detectChanges();

    (fixture.nativeElement as HTMLElement).querySelector('button')?.click();

    expect(emitted).toBe(true);
  });
});
