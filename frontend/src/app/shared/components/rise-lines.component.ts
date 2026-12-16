import { Component, Input } from '@angular/core';
import { ScrollRevealDirective } from '../directives/scroll-reveal.directive';

@Component({
  selector: 'app-rise-lines',
  standalone: true,
  imports: [ScrollRevealDirective],
  template: `
    <span
      class="block"
      appScrollReveal
      [revealClass]="''"
      [revealThreshold]="0.35"
    >
      @for (line of lines; track $index) {
        <span class="block overflow-hidden pb-[0.1em]">
          <span
            class="reveal-rise-line"
            [class.text-(--azul)]="accentIndices.includes($index)"
            [style.--reveal-delay.ms]="baseDelayMs + $index * 90"
          >
            {{ line }}
          </span>
        </span>
      }
    </span>
  `,
})
export class RiseLinesComponent {
  @Input({ required: true }) lines: string[] = [];
  @Input() accentIndices: number[] = [];
  @Input() baseDelayMs = 0;
}
