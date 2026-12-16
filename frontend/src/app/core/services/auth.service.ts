import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthResponse, Role, UserProfile } from '../models/hotel.models';

const TOKEN_KEY = 'hb_access_token';
const USER_KEY = 'hb_user_profile';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);

  private readonly tokenSignal = signal<string | null>(this.readStoredToken());
  private readonly userSignal = signal<UserProfile | null>(this.readStoredUser());

  readonly token = this.tokenSignal.asReadonly();
  readonly user = this.userSignal.asReadonly();
  readonly isAuthenticated = computed(
    () => Boolean(this.tokenSignal()) && Boolean(this.userSignal()),
  );
  readonly role = computed<Role | null>(() => this.userSignal()?.role ?? null);

  login(email: string, password: string) {
    return this.http
      .post<AuthResponse>(`${environment.apiUrl}/auth/login`, {
        email,
        password,
      })
      .pipe(tap((res) => this.persistSession(res)));
  }

  register(payload: {
    email: string;
    password: string;
    fullName: string;
    phone?: string;
    documentId?: string;
  }) {
    return this.http
      .post<AuthResponse>(`${environment.apiUrl}/auth/register`, payload)
      .pipe(tap((res) => this.persistSession(res)));
  }

  refreshProfile() {
    return this.http
      .get<UserProfile>(`${environment.apiUrl}/auth/me`)
      .pipe(
        tap((profile) => {
          this.userSignal.set(profile);
          localStorage.setItem(USER_KEY, JSON.stringify(profile));
        }),
      );
  }

  hasAnyRole(allowedRoles: Role[]): boolean {
    const currentRole = this.role();
    return currentRole !== null && allowedRoles.includes(currentRole);
  }

  logout(redirect = true): void {
    this.tokenSignal.set(null);
    this.userSignal.set(null);
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    if (redirect) {
      void this.router.navigate(['/']);
    }
  }

  private persistSession(res: AuthResponse): void {
    this.tokenSignal.set(res.accessToken);
    this.userSignal.set(res.user);
    localStorage.setItem(TOKEN_KEY, res.accessToken);
    localStorage.setItem(USER_KEY, JSON.stringify(res.user));
  }

  private readStoredToken(): string | null {
    return typeof localStorage !== 'undefined'
      ? localStorage.getItem(TOKEN_KEY)
      : null;
  }

  private readStoredUser(): UserProfile | null {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(USER_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as UserProfile;
    } catch {
      return null;
    }
  }
}
