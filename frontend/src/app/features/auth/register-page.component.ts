import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { SunMarkComponent } from '../../shared/components/sun-mark.component';

@Component({
  selector: 'app-register-page',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, SunMarkComponent],
  template: `
    <section class="px-5 pt-32 pb-24 md:px-10">
      <div class="at-card mx-auto max-w-[500px] p-7 md:p-9">
        <div class="flex items-center gap-3">
          <app-sun-mark svgClass="h-9 w-9 text-(--azul)" />
          <div>
            <p class="font-mono text-[11px] text-(--azul)">
              REGISTRO DE HUÉSPED · RF-08
            </p>
            <h1 class="font-display text-[30px] leading-none">Crear cuenta</h1>
          </div>
        </div>

        <form (ngSubmit)="submit()" class="mt-6 space-y-4">
          <label class="block">
            <span class="block font-mono text-[11px] text-(--ink-soft)"
              >Nombre completo</span
            >
            <input
              type="text"
              name="fullName"
              required
              minlength="2"
              [(ngModel)]="fullName"
              placeholder="Clara Restrepo"
              class="at-input mt-1"
            />
          </label>

          <label class="block">
            <span class="block font-mono text-[11px] text-(--ink-soft)"
              >Correo electrónico</span
            >
            <input
              type="email"
              name="email"
              required
              [(ngModel)]="email"
              placeholder="clara@ejemplo.com"
              class="at-input mt-1"
            />
          </label>

          <div class="grid gap-4 sm:grid-cols-2">
            <label class="block">
              <span class="block font-mono text-[11px] text-(--ink-soft)"
                >Teléfono (opcional)</span
              >
              <input
                type="tel"
                name="phone"
                [(ngModel)]="phone"
                placeholder="+57 310 555 0103"
                class="at-input mt-1"
              />
            </label>
            <label class="block">
              <span class="block font-mono text-[11px] text-(--ink-soft)"
                >Documento ID (opcional)</span
              >
              <input
                type="text"
                name="documentId"
                [(ngModel)]="documentId"
                placeholder="CC-1001001003"
                class="at-input mt-1"
              />
            </label>
          </div>

          <label class="block">
            <span class="block font-mono text-[11px] text-(--ink-soft)"
              >Contraseña (mínimo 8 caracteres)</span
            >
            <input
              type="password"
              name="password"
              required
              minlength="8"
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
            class="w-full rounded-full bg-(--sun) py-3 text-[15px] font-semibold text-(--ink) transition-colors hover:bg-(--azul) hover:text-(--lime) disabled:opacity-50"
          >
            {{ loading() ? 'Creando cuenta...' : 'Registrarme y continuar' }}
          </button>
        </form>

        <p class="mt-6 border-t border-(--ink)/12 pt-4 text-[14px] text-(--ink-soft)">
          ¿Ya tienes cuenta?
          <a routerLink="/login" class="at-link font-medium text-(--azul)">
            Inicia sesión aquí
          </a>
        </p>
      </div>
    </section>
  `,
})
export class RegisterPageComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  fullName = '';
  email = '';
  phone = '';
  documentId = '';
  password = '';
  readonly loading = signal(false);
  readonly errorMsg = signal<string | null>(null);

  submit(): void {
    this.loading.set(true);
    this.errorMsg.set(null);

    this.auth
      .register({
        fullName: this.fullName,
        email: this.email,
        password: this.password,
        phone: this.phone || undefined,
        documentId: this.documentId || undefined,
      })
      .subscribe({
        next: () => {
          this.loading.set(false);
          void this.router.navigate(['/habitaciones']);
        },
        error: (err: { error?: { message?: string } }) => {
          this.loading.set(false);
          this.errorMsg.set(
            err?.error?.message ||
              'No fue posible completar el registro. Verifica los datos.',
          );
        },
      });
  }
}
