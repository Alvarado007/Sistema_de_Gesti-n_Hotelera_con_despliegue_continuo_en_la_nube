import {
  Directive,
  ElementRef,
  Input,
  OnDestroy,
  OnInit,
  Renderer2,
  inject,
} from '@angular/core';

@Directive({
  selector: '[appScrollReveal]',
  standalone: true,
})
export class ScrollRevealDirective implements OnInit, OnDestroy {
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly renderer = inject(Renderer2);
  private observer?: IntersectionObserver;

  @Input() revealDelay = 0;
  @Input() revealThreshold = 0.25;
  @Input() revealClass = 'reveal-fade-up';

  ngOnInit(): void {
    const node = this.el.nativeElement;
    if (this.revealClass) {
      this.renderer.addClass(node, this.revealClass);
    }
    this.renderer.setStyle(node, '--reveal-delay', `${this.revealDelay}ms`);

    if (
      typeof window === 'undefined' ||
      typeof IntersectionObserver === 'undefined' ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      this.renderer.addClass(node, 'is-revealed');
      return;
    }

    this.observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            this.renderer.addClass(node, 'is-revealed');
            this.observer?.disconnect();
            break;
          }
        }
      },
      { threshold: this.revealThreshold },
    );

    this.observer.observe(node);
  }

  ngOnDestroy(): void {
    this.observer?.disconnect();
  }
}
