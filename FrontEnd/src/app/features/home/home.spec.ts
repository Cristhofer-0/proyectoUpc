import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Home } from './home';

describe('Home', () => {
  let component: Home;
  let fixture: ComponentFixture<Home>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Home],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(Home);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('muestra las tarjetas de frontend y backend', () => {
    const el = fixture.nativeElement as HTMLElement;

    expect(el.querySelectorAll('app-card').length).toBe(2);
    expect(el.textContent).toContain('Frontend');
    expect(el.textContent).toContain('Backend');
  });
});
