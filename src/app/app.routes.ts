import { Routes } from '@angular/router';

export const routes: Routes = [
    {
        path: 'auth',
        data: {
            id: "padre_auth",
            title: "Inicio"
        },
        loadChildren: () => import('./auth/auth.routes')
    },
    {
        path: 'admin',
        data: {
            id: "padre_admin",
            title: "Padre Admin"
        },
        loadChildren: () => import('./admin/admin.routes')
    },
    {
        path: '**',
        redirectTo: 'admin'
    }
];
