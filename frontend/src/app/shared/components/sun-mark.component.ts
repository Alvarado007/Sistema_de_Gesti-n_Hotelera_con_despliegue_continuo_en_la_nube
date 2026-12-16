import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-sun-mark',
  standalone: true,
  template: `
    <svg viewBox="0 0 32 32" [class]="svgClass" aria-hidden="true">
      <circle cx="16" cy="13" r="7" fill="var(--sun)" />
      <path
        d="M3 20c3.3 0 3.3-2 6.5-2s3.3 2 6.5 2 3.3-2 6.5-2 3.3 2 6.5 2"
        fill="none"
        stroke="currentColor"
        stroke-width="1.8"
        stroke-linecap="round"
      />
      <path
        d="M3 25c3.3 0 3.3-2 6.5-2s3.3 2 6.5 2 3.3-2 6.5-2 3.3 2 6.5 2"
        fill="none"
        stroke="currentColor"
        stroke-width="1.8"
        stroke-linecap="round"
      />
    </svg>
  `,
})
export class SunMarkComponent {
  @Input() svgClass = 'h-8 w-8';
}
