import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Card } from './card';

describe('Card', () => {
  let component: Card;
  let fixture: ComponentFixture<Card>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [Card] }).compileComponents();

    fixture = TestBed.createComponent(Card);
    component = fixture.componentInstance;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('muestra el título cuando se le pasa', () => {
    fixture.componentRef.setInput('title', 'Frontend');
    fixture.detectChanges();

    const title = (fixture.nativeElement as HTMLElement).querySelector('.card__title');
    expect(title?.textContent).toContain('Frontend');
  });

  it('omite el título si no se le pasa', () => {
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).querySelector('.card__title')).toBeNull();
  });
});
