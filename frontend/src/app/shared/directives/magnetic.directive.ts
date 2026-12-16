import {
  Directive,
  ElementRef,
  HostListener,
  Input,
  OnInit,
  Renderer2,
  inject,
} from '@angular/core';

@Directive({
  selector: '[appMagnetic]',
  standalone: true,
})
export class MagneticDirective implements OnInit {
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly renderer = inject(Renderer2);

  @Input() magneticStrength = 0.3;

  private enabled = false;

  ngOnInit(): void {
    if (typeof window === 'undefined') return;
    const finePointer = window.matchMedia(
      '(hover: hover) and (pointer: fine) and (min-width: 768px)',
    ).matches;
    const reduced = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;
    this.enabled = finePointer && !reduced;

    if (this.enabled) {
      this.renderer.setStyle(
        this.el.nativeElement,
        'transition',
        'transform 400ms cubic-bezier(0.16, 1, 0.3, 1)',
      );
      this.renderer.setStyle(this.el.nativeElement, 'will-change', 'transform');
    }
  }

  @HostListener('pointermove', ['$event'])
  onPointerMove(event: PointerEvent): void {
    if (!this.enabled || event.pointerType !== 'mouse') return;
    const rect = this.el.nativeElement.getBoundingClientRect();
    const dx = (event.clientX - rect.left - rect.width / 2) * this.magneticStrength;
    const dy = (event.clientY - rect.top - rect.height / 2) * this.magneticStrength;
    this.renderer.setStyle(
      this.el.nativeElement,
      'transform',
      `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`,
    );
  }

  @HostListener('pointerleave')
  onPointerLeave(): void {
    if (!this.enabled) return;
    this.renderer.setStyle(
      this.el.nativeElement,
      'transform',
      'translate3d(0px, 0px, 0)',
    );
  }
}
