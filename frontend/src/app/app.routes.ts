import { Routes } from '@angular/router';
import { authGuard, roleGuard } from './core/guards/role.guard';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./features/home/home-page.component').then(
        (m) => m.HomePageComponent,
      ),
  },
  {
    path: 'habitaciones',
    loadComponent: () =>
      import('./features/catalog/rooms-catalog-page.component').then(
        (m) => m.RoomsCatalogPageComponent,
      ),
  },
  {
    path: 'mis-reservas',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/reservations/my-reservations-page.component').then(
        (m) => m.MyReservationsPageComponent,
      ),
  },
  {
    path: 'recepcion',
    canActivate: [roleGuard],
    data: { roles: ['RECEPCIONISTA', 'ADMINISTRADOR'] },
    loadComponent: () =>
      import('./features/reception/reception-page.component').then(
        (m) => m.ReceptionPageComponent,
      ),
  },
  {
    path: 'admin',
    canActivate: [roleGuard],
    data: { roles: ['ADMINISTRADOR'] },
    loadComponent: () =>
      import('./features/admin/admin-page.component').then(
        (m) => m.AdminPageComponent,
      ),
  },
  {
    path: 'login',
    loadComponent: () =>
      import('./features/auth/login-page.component').then(
        (m) => m.LoginPageComponent,
      ),
  },
  {
    path: 'registro',
    loadComponent: () =>
      import('./features/auth/register-page.component').then(
        (m) => m.RegisterPageComponent,
      ),
  },
  { path: '**', redirectTo: '' },
];
