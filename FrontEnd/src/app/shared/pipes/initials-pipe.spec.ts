import { InitialsPipe } from './initials-pipe';

describe('InitialsPipe', () => {
  const pipe = new InitialsPipe();

  it('devuelve las iniciales del nombre', () => {
    expect(pipe.transform('Ada Lovelace')).toBe('AL');
  });

  it('devuelve cadena vacía si no hay valor', () => {
    expect(pipe.transform(null)).toBe('');
    expect(pipe.transform(undefined)).toBe('');
  });

  it('usa como máximo dos iniciales', () => {
    expect(pipe.transform('Ada Byron King Lovelace')).toBe('AB');
  });
});
