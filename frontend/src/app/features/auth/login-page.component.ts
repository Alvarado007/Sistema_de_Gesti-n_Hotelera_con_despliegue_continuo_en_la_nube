import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { SunMarkComponent } from '../../shared/components/sun-mark.component';

@Component({
  selector: 'app-login-page',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, SunMarkComponent],
  template: `
    <section class="px-5 pt-32 pb-24 md:px-10">
      <div class="at-card mx-auto max-w-[460px] p-7 md:p-9">
        <div class="flex items-center gap-3">
          <app-sun-mark svgClass="h-9 w-9 text-(--azul)" />
          <div>
            <p class="font-mono text-[11px] text-(--azul)">ACCESO · RF-08</p>
            <h1 class="font-display text-[30px] leading-none">
              Iniciar sesión
            </h1>
          </div>
        </div>

        <form (ngSubmit)="submit()" class="mt-6 space-y-4">
          <label class="block">
            <span class="block font-mono text-[11px] text-(--ink-soft)"
              >Correo electrónico</span
            >
            <input
              type="email"
              name="email"
              required
              [(ngModel)]="email"
              placeholder="correo@hotelbahia.com"
              class="at-input mt-1"
            />
          </label>

          <label class="block">
            <span class="block font-mono text-[11px] text-(--ink-soft)"
              >Contraseña</span
            >
            <input
              type="password"
              name="password"
              required
              minlength="6"
              [(ngModel)]="password"
              placeholder="••••••••"
              class="at-input mt-1"
            />
          </label>

          @if (errorMsg()) {
            <div
              class="rounded-[12px] border border-(--coral)/40 bg-(--coral)/10 px-3.5 py-2.5 text-[13.5px]"
            >
              {{ errorMsg() }}
            </div>
          }

          <button
            type="submit"
            [disabled]="loading()"
            class="w-full rounded-full bg-(--azul) py-3 text-[15px] font-medium text-(--lime) transition-colors hover:bg-(--ink) disabled:opacity-50"
          >
            {{ loading() ? 'Verificando...' : 'Ingresar' }}
          </button>
        </form>

        <p class="mt-6 border-t border-(--ink)/12 pt-4 text-[14px] text-(--ink-soft)">
          ¿Primera vez en Hotel Bahía?
          <a routerLink="/registro" class="at-link font-medium text-(--azul)">
            Crea tu cuenta de huésped
          </a>
        </p>
      </div>
    </section>
  `,
})
export class LoginPageComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  email = '';
  password = '';
  readonly loading = signal(false);
  readonly errorMsg = signal<string | null>(null);

  submit(): void {
    this.loading.set(true);
    this.errorMsg.set(null);

    this.auth.login(this.email, this.password).subscribe({
      next: (res) => {
        this.loading.set(false);
        const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
        if (returnUrl) {
          void this.router.navigateByUrl(returnUrl);
          return;
        }
        if (res.user.role === 'ADMINISTRADOR') {
          void this.router.navigate(['/admin']);
        } else if (res.user.role === 'RECEPCIONISTA') {
          void this.router.navigate(['/recepcion']);
        } else {
          void this.router.navigate(['/mis-reservas']);
        }
      },
      error: (err: { error?: { message?: string } }) => {
        this.loading.set(false);
        this.errorMsg.set(
          err?.error?.message || 'Credenciales inválidas. Verifica tus datos.',
        );
      },
    });
  }
}
