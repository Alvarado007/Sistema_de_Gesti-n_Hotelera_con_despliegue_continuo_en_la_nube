import {
  animate,
  style,
  transition,
  trigger,
} from '@angular/animations';

export const panelPopover = trigger('panelPopover', [
  transition(':enter', [
    style({ opacity: 0, transform: 'translateY(16px) scale(0.96)' }),
    animate(
      '450ms cubic-bezier(0.16, 1, 0.3, 1)',
      style({ opacity: 1, transform: 'translateY(0) scale(1)' }),
    ),
  ]),
  transition(':leave', [
    animate(
      '250ms cubic-bezier(0.16, 1, 0.3, 1)',
      style({ opacity: 0, transform: 'translateY(10px) scale(0.97)' }),
    ),
  ]),
]);

export const accordionExpand = trigger('accordionExpand', [
  transition(':enter', [
    style({ height: 0, opacity: 0, overflow: 'hidden' }),
    animate(
      '550ms cubic-bezier(0.16, 1, 0.3, 1)',
      style({ height: '*', opacity: 1 }),
    ),
  ]),
  transition(':leave', [
    style({ overflow: 'hidden' }),
    animate(
      '350ms cubic-bezier(0.16, 1, 0.3, 1)',
      style({ height: 0, opacity: 0 }),
    ),
  ]),
]);

export const fadeSlideUp = trigger('fadeSlideUp', [
  transition(':enter', [
    style({ opacity: 0, transform: 'translateY(18px)' }),
    animate(
      '500ms cubic-bezier(0.16, 1, 0.3, 1)',
      style({ opacity: 1, transform: 'translateY(0)' }),
    ),
  ]),
]);
