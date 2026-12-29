import { Routes } from "@angular/router";

import { notAuthenticatedGuardGuard } from "../shared/guards/not-authenticated-guard-guard";
import { ApplicationPage } from "./pages/application-page/application-page";
import { PermissionPage } from "./pages/permission-page/permission-page";
import { permissionGuard } from "../shared/guards/permission-guard";
import { AdminLayout } from "./layouts/admin-layout/admin-layout";
import { HomePage } from "./pages/home-page/home-page";
import { AuthPage } from "./pages/auth-page/auth-page";
import { RolPage } from "./pages/rol-page/rol-page";
import { BranchesPage } from "./pages/branches-page/branches-page";
import { EmployeePage } from "./pages/employee-page/employee-page";
import { MenuPage } from "./pages/menu-page/menu-page";
import { ProductPage } from "./pages/product-page/product-page";
import { InventoryPage } from "./pages/inventory-page/inventory-page";
import { MenuCategoryPage } from "./pages/menu-page/pages/menu-category-page/menu-category-page";
import { ItemsPage } from "./pages/menu-page/pages/items-page/items-page";
import { CategoryPage } from "./pages/category-page/category-page";
import { PaymentMethodPage } from "./pages/payment-method-page/payment-method-page";
import { OrderPage } from "./pages/order-page/order-page";
import { CompanySettingsPage } from "./pages/company-settings-page/company-settings-page";

export const adminRoutes: Routes = [
    {
        path: '',
        component: AdminLayout,
        children: [
            {
                path: 'home',
                data: { id: "admin_home", title: "Inicio" },
                component: HomePage,
                canMatch: [notAuthenticatedGuardGuard]
            },
            {
                path: 'branch',
                data: { id: "company", title: "Sucursales" },
                component: BranchesPage,
                canMatch: [notAuthenticatedGuardGuard, permissionGuard]
            },
            {
                path: 'user',
                data: { id: "employee", title: "Empleados" },
                component: EmployeePage,
                canMatch: [notAuthenticatedGuardGuard, permissionGuard]
            },
            {
                path: 'application',
                data: { id: "admin_application", title: "Aplicación" },
                component: ApplicationPage,
                canMatch: [notAuthenticatedGuardGuard, permissionGuard]
            },
            {
                path: 'permission',
                data: { id: "permissions", title: "Permisos" },
                component: PermissionPage,
                canMatch: [notAuthenticatedGuardGuard, permissionGuard]
            },
            {
                path: 'rol',
                data: { id: "roles", title: "Roles" },
                component: RolPage,
                canMatch: [notAuthenticatedGuardGuard, permissionGuard]
            },
            {
                path: 'auth',
                data: { id: "admin_auth", title: "Usuarios" },
                component: AuthPage,
                canMatch: [notAuthenticatedGuardGuard, permissionGuard]
            },
            {
                path: 'menu',
                data: { id: "menu", title: "Menú" },
                component: MenuPage,
                canMatch: [notAuthenticatedGuardGuard, permissionGuard]
            },
            {
                path: 'menu/:menuId/categories',
                data: { id: "menu_category", title: "Categorías del menú" },
                component: MenuCategoryPage,
                canMatch: [notAuthenticatedGuardGuard, permissionGuard]
            },
            {
                path: 'menu/:menuId/items',
                data: { id: "menu_item", title: "Items del menú" },
                component: ItemsPage,
                canMatch: [notAuthenticatedGuardGuard, permissionGuard]
            },
            {
                path: 'category',
                data: { id: "category", title: "Categorías" },
                component: CategoryPage,
                canMatch: [notAuthenticatedGuardGuard, permissionGuard]
            },
            {
                path: 'product',
                data: { id: "product", title: "Productos" },
                component: ProductPage,
                canMatch: [notAuthenticatedGuardGuard, permissionGuard]
            },
            {
                path: 'inventory',
                data: { id: "inventory", title: "Inventario" },
                component: InventoryPage,
                canMatch: [notAuthenticatedGuardGuard, permissionGuard]
            },
            {
                path: 'payment-method',
                data: { id: "payment_method", title: "Métodos de pago" },
                component: PaymentMethodPage,
                canMatch: [notAuthenticatedGuardGuard, permissionGuard]
            },
            {
                path: 'order',
                data: { id: "order", title: "Órdenes" },
                component: OrderPage,
                canMatch: [notAuthenticatedGuardGuard, permissionGuard]
            },
            {
                path: 'company-settings',
                data: { id: "company-settings", title: "Configuración" },
                component: CompanySettingsPage,
                canMatch: [notAuthenticatedGuardGuard, permissionGuard]
            },
            {
                path: '**',
                redirectTo: 'home'
            }
        ]
    }
];

export default adminRoutes;