import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost';
export type ButtonSize = 'md' | 'lg';

/**
 * Clases base compartidas por todas las variantes: forma, foco visible y estado
 * deshabilitado. Tailwind se encarga del resto del estilo.
 */
const BASE_CLASSES =
  'inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg border font-semibold ' +
  'transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 ' +
  'focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-55';

/** Clases de Tailwind por variante del botón. */
const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: 'border-transparent bg-primary text-white hover:bg-primary-dark',
  secondary: 'border-border bg-transparent text-text hover:bg-surface-alt',
  ghost: 'border-transparent bg-transparent text-primary hover:bg-surface-alt',
};

/** Clases de Tailwind por tamaño del botón. */
const SIZE_CLASSES: Record<ButtonSize, string> = {
  md: 'px-[1.15rem] py-[0.55rem]',
  lg: 'px-[1.4rem] py-[0.8rem] text-base',
};

@Component({
  selector: 'app-button',
  templateUrl: './button.html',
  host: { class: 'inline-block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Button {
  readonly label = input.required<string>();
  readonly variant = input<ButtonVariant>('primary');
  readonly size = input<ButtonSize>('md');
  readonly type = input<'button' | 'submit' | 'reset'>('button');
  readonly disabled = input(false);
  readonly loading = input(false);
  readonly block = input(false);
  readonly pressed = output<void>();

  protected readonly classes = computed(
    () =>
      `${BASE_CLASSES} ${VARIANT_CLASSES[this.variant()]} ${SIZE_CLASSES[this.size()]}${
        this.block() ? ' flex w-full' : ''
      }`,
  );
}
