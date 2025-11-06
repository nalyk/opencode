import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./components/home/home.component').then(m => m.HomeComponent)
  },
  {
    path: 'session/:id',
    loadComponent: () => import('./components/session-detail/session-detail.component').then(m => m.SessionDetailComponent)
  },
  {
    path: '**',
    redirectTo: ''
  }
];
