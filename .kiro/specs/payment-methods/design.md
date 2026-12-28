# Design Document

## Overview

La funcionalidad agrega a Tenka Admin una página de administración de métodos de pago que consume `/api/payment-method/:companyId`. Se apoya en la infraestructura existente del proyecto en lugar de crear mecanismos paralelos.

Decisiones clave:

- **Servicio propio y páginas siguiendo el patrón de `CategoryService` / `CategoryPage`.** Se usan `withCompanyId`, `createCompanyScopedList`, `TableCustom`, `SwitchCustom`, `ButtonCustom`, `InputCustom` y `getErrorMessage`.
- **Clonado reutilizando el flujo de catálogo.** Se amplía `CatalogKind` con `'payment_method'` para reutilizar `CatalogClonePanel`, `BranchSelector`, `CatalogCloneService`, `CatalogCloneAccessService` y `classifyCloneError`, en cumplimiento de la regla de no duplicar código. El segmento de URL (`payment-method`) difiere del valor del tipo (`payment_method`), por lo que se introduce un mapa `CATALOG_URL_SEGMENT` usado por `cloneCatalogItem`. Los tres tipos existentes conservan su URL actual.
- **Estado de globales vía `PATCH`.** La interfaz nunca usa `PUT` para activar o desactivar. Un único toggle sirve a métodos propios y globales.
- **Lógica pura extraída a utilidades.** Construcción de parámetros, diff de edición, normalización y validación de nombre, y matriz de visibilidad de acciones son funciones puras, lo que permite pruebas de propiedades.
- **Errores locales.** Las mutaciones envían `HANDLE_ERROR_LOCALLY` para que la página decida el mensaje y no duplique el modal del interceptor.
- **Menú lateral.** Se agrega la entrada "Métodos de pago" (`payment_method`) dentro del grupo "Producto" en `SideBar`. Ese componente ya filtra entradas por los módulos presentes en los permisos del usuario.
- **Selector de activos (Requirement 11).** `getActivePaymentMethods` en el servicio queda disponible para pantallas de cobro futuras. No se construye ninguna pantalla de cobro en este alcance.

## Architecture

```mermaid
flowchart TD
  Routes[admin.routes: path payment-method, id payment_method] --> Page[PaymentMethodPage]
  SideBar[SideBar entrada payment_method] --> Routes
  Page --> Svc[PaymentMethodService]
  Page --> List[createCompanyScopedList]
  Page --> Form[PaymentMethodForm]
  Page --> Actions[getPaymentMethodActions]
  Page --> ClonePanel[CatalogClonePanel kind payment_method]
  Form --> Validators[validate / normalize name]
  Svc --> Params[buildPaymentMethodParams]
  Svc --> WithCompany[withCompanyId]
  Svc --> CloneUtil[cloneCatalogItem + CATALOG_URL_SEGMENT]
  ClonePanel --> BranchSel[BranchSelector]
  BranchSel --> CloneSvc[CatalogCloneService]
  CloneSvc --> Svc
  Svc --> API[(Backend_API /api/payment-method)]
```

Flujo de edición de estado de un método global:

```mermaid
sequenceDiagram
  participant U as Usuario
  participant P as PaymentMethodPage
  participant S as PaymentMethodService
  participant A as Backend_API
  U->>P: cambia interruptor (método global)
  P->>P: deshabilita interruptor del método
  P->>S: setActive(companyId, id, isActive)
  S->>A: PATCH /payment-method/{company}/{id}/active
  alt 201
    A-->>P: msg
    P->>P: recarga lista
  else error
    A-->>P: error
    P->>P: muestra mensaje y recarga lista
  end
  P->>P: habilita interruptor
```

## Components and Interfaces

Cada unidad vive en su propio archivo, sin comentarios, con barrel `index.ts` en `interfaces/`.

### Tipos e interfaces (`src/app/admin/`)

| Archivo | Contenido |
|---|---|
| `interfaces/payment-method.interface.ts` | `PaymentMethod { id: number; name: string; isGlobal: boolean; isActive: boolean }` |
| `interfaces/payment-method-response.interface.ts` | `PaymentMethodResponse { total; page; limit; totalPages; hasNextPage; paymentMethods: PaymentMethod[] }` |
| `interfaces/payment-method-all-response.interface.ts` | `PaymentMethodAllResponse { total; paymentMethods: PaymentMethod[] }` |
| `interfaces/payment-method-filters.interface.ts` | `PaymentMethodFilters { search?: string; isActive?: boolean; scope?: PaymentMethodScope }` |
| `interfaces/create-payment-method-body.interface.ts` | `{ name: string }` |
| `interfaces/update-payment-method-body.interface.ts` | `{ name?: string; isActive?: boolean }` |
| `interfaces/set-payment-method-active-body.interface.ts` | `{ isActive: boolean }` |
| `interfaces/payment-method-actions.interface.ts` | `{ canEdit; canDelete; canToggle; canClone }` |
| `type/payment-method-scope.type.ts` | `'global' \| 'own'` |

`PaymentMethod` cumple la forma `CatalogCloneSource` (`id`, `name`) y se agrega a `CatalogPublic`.

### PaymentMethodService (`services/payment-method-service.ts`)

```typescript
getPaymentMethods(companyId, page, limit, filters?): Observable<PaymentMethodResponse>
getAllPaymentMethods(companyId, filters?): Observable<PaymentMethodAllResponse>
getActivePaymentMethods(companyId): Observable<PaymentMethodAllResponse>
getPaymentMethod(companyId, id): Observable<PaymentMethod>
createPaymentMethod(companyId, body): Observable<PaymentMethod>
updatePaymentMethod(companyId, id, body): Observable<Response>
setPaymentMethodActive(companyId, id, isActive): Observable<Response>
deletePaymentMethod(companyId, id): Observable<Response>
clonePaymentMethod(companyId, id, targetCompanyId): Observable<PaymentMethod>
```

Reglas:

- Toda operación se envuelve en `withCompanyId`; sin empresa activa devuelve error sin llamar a `HttpClient`.
- Rutas: `GET /payment-method/:c`, `GET /payment-method/:c/all`, `GET /payment-method/:c/:id`, `POST /payment-method/:c`, `POST /payment-method/:c/:id/clone`, `PUT /payment-method/:c/:id`, `PATCH /payment-method/:c/:id/active`, `DELETE /payment-method/:c/:id`.
- Las mutaciones usan `HttpContext` con `HANDLE_ERROR_LOCALLY = true`.
- El cuerpo de creación y edición nunca incluye `companyId` ni `company_id`, porque el tipo del body no los define y el servicio construye el objeto con solo los campos permitidos.

### Utilidades puras (`utils/`, una por archivo)

| Archivo | Función |
|---|---|
| `build-payment-method-params.util.ts` | `buildPaymentMethodParams(filters, paging?)`: devuelve `HttpParams` con solo las claves definidas. `search` se recorta y se descarta si queda vacío. Con `paging` agrega `page` y `limit`; sin él, nunca los agrega. |
| `normalize-payment-method-name.util.ts` | `normalizePaymentMethodName(value)`: `value.trim()`. |
| `build-payment-method-update-body.util.ts` | `buildPaymentMethodUpdateBody(original, current)`: devuelve solo los campos que difieren; objeto vacío si no hay cambios. |
| `get-payment-method-actions.util.ts` | `getPaymentMethodActions(method, access)`: calcula la visibilidad de acciones (ver tabla abajo). |
| `payment-method-name.validator.ts` | Validador de formulario: `required` si el nombre recortado está vacío, `maxlength` si supera 100. |

Matriz de visibilidad (`access = { canUpdate, canDelete, canCloneAccess }`):

| Acción | Propio | Global |
|---|---|---|
| `canToggle` | `canUpdate` | `canUpdate` |
| `canEdit` | `canUpdate` | `false` |
| `canDelete` | `canDelete` | `false` |
| `canClone` | `canCloneAccess` | `false` |

`canCloneAccess` proviene de `CatalogCloneAccessService.canClone('payment_method')`, que exige permiso `C` en `payment_method_clone` y al menos una sucursal.

### PaymentMethodPage (`pages/payment-method-page/`)

- Obtiene la lista con `createCompanyScopedList<{ page; limit; filters }, PaymentMethod>`, lo que recarga al cambiar la empresa activa.
- Señales: `page`, `pageSize`, `search`, `isActiveFilter`, `scopeFilter`, `showForm`, `selectedMethod`, `togglingIds` (conjunto de ids con cambio en curso), `isSaving`.
- Permisos: `canCreate`, `canUpdate`, `canDelete` con `UserService.hasPermission('payment_method', X)` y `canClone` con `CatalogCloneAccessService`.
- Toolbar con búsqueda (`maxlength` 100), selectores de estado y alcance, y botón "Nuevo método de pago".
- Tabla con columnas nombre, tipo (badge Global/Propio), estado (badge) y acciones calculadas por `getPaymentMethodActions`. Cuando `canUpdate` es falso se muestra el badge sin interruptor.
- Cualquier cambio de búsqueda o filtros reinicia `page` a 1.
- Al desactivar un global muestra un aviso de que el cambio aplica solo a la empresa activa.
- Eliminar pide confirmación con `MainService`.
- Errores de mutación: `getErrorMessage(err, fallback)` mostrado con `MainService.errorModal`. En `403` y `404` se recarga la lista. En `409` de crear o editar el mensaje se muestra en el formulario.
- Incluye `<app-catalog-clone-panel kind="payment_method" [companyId] (listChanged)="reload">`.

### PaymentMethodForm (`components/payment-method-form/`)

- Entradas: `method` (nulo para crear), `isSaving`, `serverError`. Salidas: `submitted(body)`, `cancelled`.
- Formulario reactivo con un control `name` y `paymentMethodNameValidator`. Mensajes: "El nombre es requerido" y "El nombre no puede exceder 100 caracteres".
- En edición emite `submitted` solo con los campos modificados (`buildPaymentMethodUpdateBody`); si no hay cambios emite `cancelled` sin solicitar.
- En creación emite `{ name: normalizePaymentMethodName(value) }`.
- Muestra `serverError` junto al campo nombre.

### Integración con el clonado existente

| Archivo | Cambio |
|---|---|
| `type/catalog-kind.type.ts` | Agrega `'payment_method'`. |
| `constants/catalog-url-segment.constant.ts` (nuevo) | `Record<CatalogKind, string>`: `category`, `product`, `menu`, `payment_method: 'payment-method'`. |
| `shared/utils/clone-catalog-item.util.ts` | Usa `CATALOG_URL_SEGMENT[kind]` en lugar de `kind`. |
| `constants/catalog-base-module.constant.ts` | `payment_method: 'payment_method'`. |
| `constants/catalog-clone-module.constant.ts` | `payment_method: 'payment_method_clone'`. |
| `constants/clone-scope-text.constant.ts` | Texto: se copiará el método de pago con su nombre y estado. |
| `constants/clone-result-notes.constant.ts` | Nueva nota `PAYMENT_METHOD_CLONE_NOTE`: la copia conserva el estado y, si la sucursal ya tiene un método con el mismo nombre, se reutiliza sin modificarlo. |
| `type/catalog-public.type.ts` | Agrega `PaymentMethod`. |
| `services/catalog-clone-service.ts` | Handlers `clone` y `activate` para `payment_method` (`clonePaymentMethod`, `setPaymentMethodActive`). |
| `utils/describe-clone-result.util.ts` | Para `payment_method` agrega `PAYMENT_METHOD_CLONE_NOTE`. |
| `shared/utils/classify-clone-error.util.ts` | `404` con el mensaje "El método de pago no se encuentra registrado" produce `close-and-reload`. El `409` de destino inválido ya está cubierto. |

### Rutas y menú

- `admin.routes.ts`: `{ path: 'payment-method', data: { id: 'payment_method', title: 'Métodos de pago' }, component: PaymentMethodPage, canMatch: [notAuthenticatedGuardGuard, permissionGuard] }`.
- `side-bar.ts`: agrega `{ id: 'payment_method', title: 'Métodos de pago', route: '/admin/payment-method', menus: [] }` en el grupo `product_module`.

## Data Models

```typescript
interface PaymentMethod { id: number; name: string; isGlobal: boolean; isActive: boolean }
interface PaymentMethodResponse {
  total: number; page: number; limit: number; totalPages: number; hasNextPage: boolean;
  paymentMethods: PaymentMethod[];
}
interface PaymentMethodAllResponse { total: number; paymentMethods: PaymentMethod[] }
interface PaymentMethodFilters { search?: string; isActive?: boolean; scope?: 'global' | 'own' }
```

`isActive` es el estado efectivo para la empresa de la ruta. El frontend no lo recalcula.

## Error Handling

| Situación | Tratamiento |
|---|---|
| Sin empresa activa | `withCompanyId` lanza error sin enviar solicitud. |
| Falla la carga del listado | `createCompanyScopedList` limpia datos y expone `error`; la página muestra "No se pudieron cargar los métodos de pago." |
| `400` con arreglo de validación | Se muestra `msg` del primer elemento (`getErrorMessage`). |
| `400` sin permiso o sin acceso a la empresa | Se muestra `msg`. |
| `403` método global | Se muestra el mensaje y se recarga la lista. |
| `404` | Se muestra el mensaje y se recarga la lista. En clonado, `classifyCloneError` cierra el selector y la página avisa que el método ya no existe. |
| `409` nombre repetido (crear o editar) | Se muestra junto al campo nombre; el formulario sigue abierto. |
| `409` destino inválido al clonar | Permanece en `BranchSelector` con el mensaje (comportamiento existente). |
| `500` | `getErrorMessage` con mensaje genérico de respaldo. |
| Fallo de mutación | La lista visible no se modifica hasta la siguiente recarga; el interruptor vuelve al valor del modelo porque la fila no cambia. |
| Cambio de estado en curso | El id se agrega a `togglingIds` y el interruptor queda deshabilitado hasta terminar (`finalize`). |

## Testing Strategy

Framework existente: Jasmine y Karma, con `fast-check` para propiedades (mínimo 100 iteraciones, `numRuns: 100`). Cada propiedad lleva la etiqueta `Feature: payment-methods, Property N: <texto>`.

- **Pruebas de propiedades** (utilidades puras y servicio con `HttpTestingController`): propiedades 1 a 10.
- **Pruebas de ejemplo** (componentes con servicios simulados): carga inicial, paginación, lista vacía, error de carga, flujos de crear, editar, eliminar y activar, reversión del interruptor, aviso al desactivar global, deshabilitado durante solicitud, mensajes `409`, `404` y `403`.
- **Pruebas de integración**: ruta registrada con `permissionGuard`, entrada del menú lateral visible solo con permiso `R`, clonado completo a través de `CatalogClonePanel` y `BranchSelector` con `kind="payment_method"`, y regresión de URLs de clonado de `category`, `product` y `menu`.
- **Sin pruebas de propiedades** para renderizado de UI y convenciones de código (un archivo por unidad, sin comentarios, tipado de respuestas), que se revisan manualmente y por compilación.

## Correctness Properties

*Una propiedad es una característica que debe cumplirse en todas las ejecuciones válidas del sistema. Cada una funciona como puente entre la especificación legible y la verificación automática.*

### Property 1: La ruta siempre inicia con la empresa activa o se rechaza

*Para toda* operación de `PaymentMethodService` y todo `companyId` entero positivo, la URL solicitada comienza con `{baseUrl}/payment-method/{companyId}`. *Para todo* `companyId` nulo, indefinido, vacío o no numérico, la operación falla sin emitir ninguna solicitud HTTP.

**Validates: Requirements 1.2, 1.3**

### Property 2: Los parámetros del listado reflejan exactamente los filtros definidos

*Para toda* combinación de filtros `search`, `isActive` y `scope` (cada uno presente o ausente), los parámetros generados contienen exactamente las claves de los filtros con valor, `search` aparece recortado y con a lo sumo 100 caracteres, y no aparece ninguna clave cuando todos los filtros están ausentes (salvo `page` y `limit` en el listado paginado).

**Validates: Requirements 1.6, 3.2, 3.5, 3.6**

### Property 3: El listado sin paginar nunca envía page ni limit

*Para todo* conjunto de filtros, la solicitud a `/all` no contiene los parámetros `page` ni `limit`, y la solicitud del selector de activos contiene `isActive=true`.

**Validates: Requirements 1.7, 11.1**

### Property 4: El cuerpo de creación es el nombre recortado y nada más

*Para todo* nombre cuyo recorte tenga entre 1 y 100 caracteres, el cuerpo enviado es exactamente `{ name: nombre.trim() }`, sin `companyId` ni `company_id`. *Para todo* nombre vacío o formado solo por espacios, el validador reporta `required`. *Para todo* nombre cuyo recorte supere 100 caracteres, el validador reporta `maxlength`.

**Validates: Requirements 4.1, 4.2, 4.3, 4.4, 4.7**

### Property 5: El cuerpo de edición contiene solo los campos modificados

*Para todo* par (método original, valores actuales), el cuerpo calculado contiene únicamente los campos cuyo valor difiere del original y está vacío exactamente cuando no hay diferencias, en cuyo caso no se envía solicitud.

**Validates: Requirements 5.2, 5.3**

### Property 6: El cambio de estado usa siempre PATCH con el booleano indicado

*Para todo* método (propio o global) y todo valor booleano `isActive`, la solicitud es `PATCH` a `/payment-method/{companyId}/{id}/active` con cuerpo exactamente `{ isActive }`.

**Validates: Requirements 6.1, 6.2**

### Property 7: La visibilidad de acciones depende solo del tipo de método y de los permisos

*Para toda* combinación de `isGlobal`, `canUpdate`, `canDelete` y `canCloneAccess`: `canToggle` es igual a `canUpdate`; `canEdit` es verdadero si y solo si el método es propio y `canUpdate`; `canDelete` es verdadero si y solo si el método es propio y `canDelete`; `canClone` es verdadero si y solo si el método es propio y `canCloneAccess`.

**Validates: Requirements 5.7, 7.5, 8.1, 8.2, 9.4, 9.5, 9.6**

### Property 8: La solicitud de clonado lleva solo la sucursal destino

*Para todo* `companyId`, `id` y `targetCompanyId` enteros positivos, el clonado emite un único `POST` a `/payment-method/{companyId}/{id}/clone` con cuerpo exactamente `{ targetCompanyId }`, y la URL de los tipos `category`, `product` y `menu` permanece `/{tipo}/{companyId}/{id}/clone`.

**Validates: Requirements 8.3**

### Property 9: El mensaje de error mostrado es el primer msg recibido

*Para todo* error `400` cuyo cuerpo sea un arreglo no vacío de objetos con `msg` de texto, o un objeto con `msg` de texto, el mensaje mostrado es el `msg` del primer elemento; si no hay `msg`, se muestra el mensaje de respaldo.

**Validates: Requirements 10.1, 10.2**

### Property 10: Los datos mostrados conservan la respuesta del servidor

*Para toda* respuesta de listado (paginada o sin paginar), la lista expuesta por el servicio y la página contiene los mismos métodos, en el mismo orden y con los mismos valores que la respuesta recibida.

**Validates: Requirements 2.7, 11.2**
