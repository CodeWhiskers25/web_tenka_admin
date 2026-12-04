import { Routes } from "@angular/router";
import { AuthLayout } from "./layouts/auth-layout/auth-layout";
import { LoginPage } from "./pages/login-page/login-page";
import { ChangePasswordPage } from "./pages/change-password-page/change-password-page";
import { authenticatedGuardGuard } from "../shared/guards/authenticated-guard-guard";
import { notAuthenticatedGuardGuard } from "../shared/guards/not-authenticated-guard-guard";

export const authRoutes: Routes = [
    {
        path: '',
        component: AuthLayout,
        children: [
            {
                path: 'login',
                component: LoginPage,
                data: { id: 'login', title: 'Login' },
                canMatch: [
                    authenticatedGuardGuard
                ]
            },
            {
                path: 'change',
                component: ChangePasswordPage,
                data: { id: 'change-password', title: 'Cambiar contraseña' },
                canMatch: [
                    notAuthenticatedGuardGuard
                ]
            },
            {
                path: '**',
                redirectTo: 'login'
            }
        ]
    }
];

export default authRoutes;