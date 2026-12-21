# Design Document

## Overview

La funcionalidad agrega a Tenka Admin (Angular 20, componentes standalone, signals, Karma/Jasmine y fast-check) la gestión de modificadores de producto sobre la API `/api/modifier`.

Decisiones clave:

- **Una página nueva** `ModifierGroupPage` en la ruta `/admin/modifier`, con `id` de módulo `modifier_group`. El menú lateral y `permissionGuard` filtran por ese id, igual que el resto de páginas.
- **Un servicio nuevo** `ModifierService` en `admin/services`, con las 12 rutas. Usa `withCompanyId` como los demás servicios.
- **Panel de asignaciones dentro del modal de producto** (`ProductModifierPanel`), visible solo al editar un producto. Se reutiliza en la validación de selección el mismo modelo `ProductModifier`.
- **Validaciones puras en `shared/utils`** (nombre de grupo, límites, selección, formato de precio, extracción de mensajes). Son funciones sin Angular, y por eso son el objetivo de las pruebas de propiedades.
- **Selector de opciones**: se reutiliza `SelectPaginatedCustom` con `ProductService.getProducts(companyId, page, limit, search, '', true, false, systemCategoryId)`. El id de la categoría de sistema se obtiene de `CategoryService` buscando la categoría con `isSystem === true`.
- **Validación de selección** (`SelectionValidatorPanel`): panel dentro de `ItemsPage` que valida en cliente y luego llama a `POST .../selection`.
- **Errores**: los `409`, `422` y `404` con `msg` se muestran con `AlertCustom`. Los `400` con arreglo se aplanan a mensajes. Los `401`, `403` y `500` siguen en los interceptores existentes.
- Se respeta la convención del repo: un archivo por interfaz/tipo/util/componente, sin comentarios, helpers genéricos en `shared/`.

## Architecture

```mermaid
flowchart TD
  subgraph Pages
    MGP[ModifierGroupPage]
    PP[ProductPage]
    CP[CategoryPage]
    IP[ItemsPage]
  end
  subgraph Components
    MGF[ModifierGroupForm]
    MOL[ModifierOptionList]
    PMP[ProductModifierPanel]
    PMF[ProductModifierForm]
    SVP[SelectionValidatorPanel]
    MDV[ModifierGroupsView]
  end
  subgraph Services
    MS[ModifierService]
    PS[ProductService]
    CS[CategoryService]
    MIS[MenuItemService]
    US[UserService]
  end
  subgraph SharedUtils
    VGN[validateGroupName]
    VSL[validateSelectionLimits]
    VCS[validateClientSelection]
    FP[formatPrice]
    EM[extractErrorMessages]
    NM[normalizeModifiers]
  end
  MGP --> MGF
  MGP --> MOL
  PP --> PMP
  PMP --> PMF
  PP --> MDV
  IP --> MDV
  IP --> SVP
  MGP --> MS
  PMP --> MS
  SVP --> MS
  MGF --> VGN
  PMF --> VSL
  SVP --> VCS
  MDV --> FP
  SVP --> FP
  MS --> EM
  PS --> NM
  MIS --> NM
  CP --> CS
  MGP --> US
  PMP --> US
  IP --> US
  MS --> API[(Backend API /api/modifier)]
```

### Flujo de configuración y venta

```mermaid
sequenceDiagram
  participant A as Admin
  participant G as ModifierGroupPage
  participant P as ProductPage
  participant I as ItemsPage
  participant API as Backend_API
  A->>G: crear grupo
  G->>API: POST /modifier/:companyId
  A->>G: agregar opciones (productos de categoría Modificadores)
  G->>API: POST /modifier/:companyId/:groupId/option
  A->>P: asignar grupo con min/max
  P->>API: POST /modifier/:companyId/product/:productId/assignment
  A->>I: seleccionar opciones de un ítem
  I->>I: validateClientSelection
  I->>API: POST /modifier/:companyId/menu-item/:id/selection
  API-->>I: basePrice, extrasTotal, finalPrice
```

## Components and Interfaces

### Rutas y navegación

- `admin.routes.ts`: nueva ruta `modifier` con `data: { id: 'modifier_group', title: 'Modificadores' }`, `canMatch: [notAuthenticatedGuardGuard, permissionGuard]`.
- `side-bar.ts`: nueva entrada `{ id: 'modifier_group', title: 'Modificadores', route: '/admin/modifier' }` bajo el grupo "Producto". El filtro existente por módulos con permiso cubre el requisito 11.1.

### ModifierService (`admin/services/modifier-service.ts`)

Todas las operaciones usan `withCompanyId(companyId, id => ...)` y `${baseUrl}/modifier/${id}/...`.

| Método | Ruta |
|--------|------|
| `getGroups(companyId)` | `GET /` |
| `createGroup(companyId, body)` | `POST /` |
| `updateGroup(companyId, groupId, body)` | `PUT /:id` |
| `deleteGroup(companyId, groupId)` | `DELETE /:id` |
| `addOption(companyId, groupId, body)` | `POST /:groupId/option` |
| `updateOption(companyId, groupId, optionId, body)` | `PUT /:groupId/option/:id` |
| `removeOption(companyId, groupId, optionId)` | `DELETE /:groupId/option/:id` |
| `getProductAssignments(companyId, productId)` | `GET /product/:productId` |
| `createAssignment(companyId, productId, body)` | `POST /product/:productId/assignment` |
| `updateAssignment(companyId, productId, assignmentId, body)` | `PUT /product/:productId/assignment/:id` |
| `removeAssignment(companyId, productId, assignmentId)` | `DELETE /product/:productId/assignment/:id` |
| `validateSelection(companyId, menuItemId, body)` | `POST /menu-item/:menuItemId/selection` |

### Componentes

- **ModifierGroupPage** (`admin/pages/modifier-group-page`): lista con `createCompanyScopedList` (el endpoint no pagina; `fetch` devuelve `{ items, total: items.length }`). Señales `canCreate/canUpdate/canDelete` y `canCreateOption/canUpdateOption/canDeleteOption` desde `UserService.hasPermission`.
- **ModifierGroupForm** (`admin/components/modifier-group-form`): modal de crear/editar con `validateGroupName`.
- **ModifierOptionList** (`admin/components/modifier-option-list`): opciones de un grupo con selector de producto, interruptor de estado y quitar.
- **ProductModifierPanel** (`admin/components/product-modifier-panel`): carga y lista asignaciones del producto, expone crear/editar/quitar. Se oculta con `product_modifier` `R` ausente o si la categoría del producto es de sistema.
- **ProductModifierForm** (`admin/components/product-modifier-form`): grupo, `minSelection`, `maxSelection` con `validateSelectionLimits`.
- **ModifierGroupsView** (`admin/components/modifier-groups-view`): vista de solo lectura de `ProductModifier[]` con opcional `extraPrice`. La usan `ProductPage` y `ItemsPage`.
- **SelectionValidatorPanel** (`admin/components/selection-validator-panel`): checkboxes por grupo, `validateClientSelection`, llamada al servicio y resumen de precios.
- **CategoryPage**: usa `category.isSystem` para deshabilitar renombrar, desactivar y eliminar, y para mostrar un `BadgeCustom` "Sistema".
- **ProductPage**: muestra el error `409` de cambio de categoría en el modal, y agrega el panel de asignaciones al modo edición.
- **CatalogClonePanel**: agrega un aviso cuando el producto trae `modifiers.length > 0`.

### Utilidades puras (`shared/utils`, un archivo por función)

| Archivo | Firma |
|---------|-------|
| `validate-group-name.util.ts` | `validateGroupName(name: string): string \| null` (mensaje o `null`) |
| `validate-selection-limits.util.ts` | `validateSelectionLimits(min: unknown, max: unknown, activeOptionCount: number): string \| null` |
| `validate-client-selection.util.ts` | `validateClientSelection(groups: ProductModifier[], selectedOptionIds: number[]): Record<number, string>` (clave `groupId`) |
| `format-price.util.ts` | `formatPrice(value: number): string` (dos decimales) |
| `build-selection-body.util.ts` | `buildSelectionBody(selectedOptionIds: number[]): ValidateSelectionBody` |
| `extract-error-messages.util.ts` | `extractErrorMessages(error: unknown): string[]` |
| `normalize-modifiers.util.ts` | `normalizeModifiers<T extends { modifiers?: ProductModifier[] }>(item: T): T & { modifiers: ProductModifier[] }` |

`ProductService.getProducts` y `MenuItemService.getMenuItems` aplican `normalizeModifiers` a cada elemento.

## Data Models

Cada uno en su propio archivo en `admin/interfaces`, con reexport en `index.ts`.

```typescript
export interface ModifierOption { id: number; productId: number; name: string; }
export interface MenuModifierOption extends ModifierOption { extraPrice: number; }
export interface ModifierGroup { id: number; name: string; isActive: boolean; options: ModifierOption[]; }
export interface ProductModifier<TOption extends ModifierOption = ModifierOption> {
  assignmentId: number;
  groupId: number;
  groupName: string;
  minSelection: number;
  maxSelection: number;
  isRequired: boolean;
  options: TOption[];
}
export interface CreateModifierGroupBody { name: string; isActive?: boolean; }
export interface UpdateModifierGroupBody { name?: string; isActive?: boolean; }
export interface AddModifierOptionBody { productId: number; isActive?: boolean; }
export interface UpdateModifierOptionBody { isActive: boolean; }
export interface CreateAssignmentBody { modifierGroupId: number; minSelection: number; maxSelection: number; }
export interface UpdateAssignmentBody { minSelection?: number; maxSelection?: number; }
export interface ValidateSelectionBody { optionIds: number[]; }
export interface SelectionResultOption extends ModifierOption { groupId: number; groupName: string; extraPrice: number; }
export interface SelectionResult {
  menuItemId: number;
  basePrice: number;
  extrasTotal: number;
  finalPrice: number;
  options: SelectionResultOption[];
}
export interface MessageResponse { msg: string; }
```

Cambios a modelos existentes:

- `Category`: agrega `isSystem: boolean`.
- `Product`: agrega `modifiers: ProductModifier[]`.
- `MenuItem`: agrega `modifiers: ProductModifier<MenuModifierOption>[]`.

Los tipos con `TOption` se declaran en archivos separados cuando se necesite un alias (`MenuItemModifier`).

## Error Handling

| Origen | Condición | Comportamiento |
|--------|-----------|----------------|
| Cualquier operación | Sin empresa activa | `withCompanyId` lanza error antes de la solicitud (Req 1.3) |
| Formularios | `400` con arreglo | `extractErrorMessages` aplana y muestra cada `msg` (Req 12.1) |
| Formularios | `400` con objeto | Muestra `msg` (límites, permisos) |
| Crear/editar grupo | `409` | Mensaje en el campo nombre |
| Editar/eliminar grupo, agregar opción, asignar | `404` | Muestra `msg` y recarga |
| Agregar opción | `409`, `422` | Muestra `msg` en el selector |
| Asignar | `409` | Muestra `msg` |
| Categoría y producto | `409` | Muestra `msg` sin cerrar el formulario |
| Selección | `422` | Área de error general de la selección |
| Selección | `404` | Muestra `msg` y cierra el panel |
| Cualquiera | `500` | "Error interno del servidor" |
| Cualquiera | `401` | Interceptor existente |

Los errores controlados localmente usan el token `HANDLE_ERROR_LOCALLY` en el `HttpContext` de esas solicitudes para que el interceptor global no los muestre dos veces. Durante una escritura se usa una señal `isSaving` que deshabilita el botón (Req 12.4).

## Testing Strategy

- **Pruebas de propiedades** con fast-check 4 (ya instalado) sobre las utilidades puras y `ModifierService`, mínimo 100 iteraciones cada una (`numRuns: 100`). Cada prueba lleva el tag `Feature: product-modifiers, Property N: <texto>` en el `describe`.
- **Pruebas de ejemplo** con Karma/Jasmine y `HttpTestingController` para `ModifierService` (12 rutas, Req 1.1) y para los componentes: render condicional por permiso (Req 11), flujos de crear/editar/eliminar, mapeo de errores, categoría de sistema, aviso de clonado.
- **Casos borde**: sin empresa activa (1.3), `optionIds` vacío (10.8).
- No se usan propiedades para renderizado ni para permisos por tratarse de UI condicional.

## Correctness Properties

*Una propiedad es una característica que debe cumplirse en todas las ejecuciones válidas del sistema. Es un enunciado formal de lo que el sistema debe hacer.*

### Property 1: El id de empresa encabeza toda ruta de modificadores

*For any* id de empresa entero positivo y *for any* operación de `ModifierService`, la URL de la solicitud empieza con `{baseUrl}/modifier/{companyId}`.

**Validates: Requirements 1.2**

### Property 2: Validación del nombre de grupo

*For any* cadena `name`, `validateGroupName(name)` devuelve `null` si y solo si `name` tiene entre 1 y 100 caracteres tras eliminar espacios en los extremos, y devuelve un mensaje no vacío en cualquier otro caso.

**Validates: Requirements 3.2, 3.3**

### Property 3: Validación de límites de selección

*For any* `min`, `max` y `activeOptionCount`, `validateSelectionLimits` devuelve `null` si y solo si `min` y `max` son enteros, `min >= 0`, `max >= 1`, `max >= min` y `min <= activeOptionCount`.

**Validates: Requirements 6.4, 6.5, 6.6**

### Property 4: Un grupo es obligatorio si y solo si `minSelection > 0`

*For any* `minSelection` entero no negativo, el indicador de obligatorio mostrado es verdadero si y solo si `minSelection > 0`.

**Validates: Requirements 6.12**

### Property 5: Normalización de modificadores

*For any* producto o ítem de menú, con o sin el campo `modifiers`, `normalizeModifiers` devuelve un elemento cuyo `modifiers` es un arreglo, conserva los demás campos y el arreglo original si existía. Aplicarla dos veces da el mismo resultado que aplicarla una vez.

**Validates: Requirements 8.2**

### Property 6: Formato de precio con dos decimales

*For any* número finito `v >= 0`, `formatPrice(v)` produce una cadena con exactamente dos decimales cuyo valor numérico difiere de `v` en menos de `0.005`.

**Validates: Requirements 9.3, 10.2**

### Property 7: El cuerpo de la selección contiene exactamente los ids elegidos

*For any* arreglo de ids de opción enteros positivos (incluido el vacío), `buildSelectionBody(ids).optionIds` contiene los mismos ids, en el mismo orden y sin ids de producto.

**Validates: Requirements 10.1, 10.8**

### Property 8: Validación de selección en el cliente

*For any* lista de grupos asignados y *for any* conjunto de ids de opción elegidos, `validateClientSelection` devuelve un error para un grupo si y solo si la cantidad de opciones elegidas de ese grupo es menor que `minSelection` o mayor que `maxSelection`. No devuelve error para los demás grupos.

**Validates: Requirements 10.4, 10.5**

### Property 9: Extracción de mensajes de error

*For any* arreglo de objetos `{ msg: string }` recibido como cuerpo de un `400`, `extractErrorMessages` devuelve todos los `msg` en el mismo orden. *For any* objeto `{ msg: string }`, devuelve una lista con ese único mensaje.

**Validates: Requirements 12.1**
