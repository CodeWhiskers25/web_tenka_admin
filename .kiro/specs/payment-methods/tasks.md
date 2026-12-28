# Implementation Plan: payment-methods

## Overview

Se implementa en TypeScript (Angular 20) la gestión de métodos de pago en Tenka Admin. El orden es: tipos y constantes base, utilidades puras, servicio, integración con el clonado de catálogo existente, y por último la interfaz (formulario, página, ruta y menú). Cada clase, interfaz, tipo, constante y utilidad va en su propio archivo, sin comentarios, y se reutilizan los helpers existentes de `shared/`.

## Tasks

- [x] 1. Tipos, interfaces y constantes base
  - [x] 1.1 Crear interfaces y tipo de métodos de pago
    - Crear en `src/app/admin/interfaces/` un archivo por interfaz: `payment-method`, `payment-method-response`, `payment-method-all-response`, `payment-method-filters`, `create-payment-method-body`, `update-payment-method-body`, `set-payment-method-active-body`, `payment-method-actions`
    - Crear `src/app/admin/type/payment-method-scope.type.ts` con `'global' | 'own'`
    - Reexportar las interfaces nuevas desde `interfaces/index.ts`
    - _Requirements: 1.4, 1.5_
  - [x] 1.2 Ampliar `CatalogKind` y constantes de clonado
    - Agregar `'payment_method'` a `type/catalog-kind.type.ts` y `PaymentMethod` a `type/catalog-public.type.ts`
    - Crear `constants/catalog-url-segment.constant.ts` (`category`, `product`, `menu`, `payment_method: 'payment-method'`)
    - Agregar la entrada `payment_method` en `catalog-base-module.constant.ts`, `catalog-clone-module.constant.ts` y `clone-scope-text.constant.ts`
    - Agregar `PAYMENT_METHOD_CLONE_NOTE` en `clone-result-notes.constant.ts`
    - _Requirements: 8.1, 8.5, 9.4_

- [x] 2. Utilidades puras
  - [x] 2.1 Crear utilidades de parámetros y nombre
    - `build-payment-method-params.util.ts`: incluye solo claves con valor, recorta `search` y limita a 100 caracteres, agrega `page` y `limit` solo con paginación
    - `normalize-payment-method-name.util.ts`: recorta el nombre
    - `payment-method-name.validator.ts`: `required` si el recorte está vacío, `maxlength` si supera 100
    - _Requirements: 1.6, 1.7, 3.2, 3.5, 3.6, 4.2, 4.3, 4.7_
  - [x] 2.2 Crear utilidades de edición y visibilidad de acciones
    - `build-payment-method-update-body.util.ts`: devuelve solo los campos modificados
    - `get-payment-method-actions.util.ts`: calcula `canToggle`, `canEdit`, `canDelete` y `canClone` según `isGlobal` y permisos
    - _Requirements: 5.2, 5.3, 5.7, 7.5, 8.1, 8.2, 9.3, 9.4, 9.5, 9.6_
  - [x] 2.3 Escribir pruebas de propiedades de parámetros del listado
    - **Property 2: Los parámetros del listado reflejan exactamente los filtros definidos**
    - **Property 3: El listado sin paginar nunca envía page ni limit** (parte de parámetros)
    - **Validates: Requirements 1.6, 1.7, 3.2, 3.5, 3.6**
  - [x] 2.4 Escribir prueba de propiedad del nombre
    - **Property 4: El cuerpo de creación es el nombre recortado y nada más**
    - **Validates: Requirements 4.1, 4.2, 4.3, 4.4, 4.7**
  - [x] 2.5 Escribir prueba de propiedad del cuerpo de edición
    - **Property 5: El cuerpo de edición contiene solo los campos modificados**
    - **Validates: Requirements 5.2, 5.3**
  - [x] 2.6 Escribir prueba de propiedad de visibilidad de acciones
    - **Property 7: La visibilidad de acciones depende solo del tipo de método y de los permisos**
    - **Validates: Requirements 5.7, 7.5, 8.1, 8.2, 9.4, 9.5, 9.6**

- [x] 3. Servicio de métodos de pago
  - [x] 3.1 Implementar `PaymentMethodService`
    - Crear `services/payment-method-service.ts` con las nueve operaciones del diseño, usando `withCompanyId`, `buildPaymentMethodParams` y `HANDLE_ERROR_LOCALLY` en las mutaciones
    - `getActivePaymentMethods` ejecuta `/all` con `isActive=true`
    - _Requirements: 1.1, 1.2, 1.3, 1.5, 1.6, 1.7, 4.4, 6.1, 11.1, 11.2_
  - [x] 3.2 Usar `CATALOG_URL_SEGMENT` en `cloneCatalogItem`
    - Reemplazar `kind` por `CATALOG_URL_SEGMENT[kind]` en `shared/utils/clone-catalog-item.util.ts` sin cambiar las URLs de `category`, `product` y `menu`
    - _Requirements: 8.3_
  - [x] 3.3 Escribir prueba de propiedad de la ruta con empresa activa
    - **Property 1: La ruta siempre inicia con la empresa activa o se rechaza**
    - **Validates: Requirements 1.2, 1.3**
  - [x] 3.4 Escribir prueba de propiedad del cambio de estado
    - **Property 6: El cambio de estado usa siempre PATCH con el booleano indicado**
    - **Validates: Requirements 6.1, 6.2**
  - [x] 3.5 Escribir prueba de propiedad de la solicitud de clonado
    - **Property 8: La solicitud de clonado lleva solo la sucursal destino**
    - Extender `catalog-clone-request.property.spec.ts` para incluir `payment_method` y verificar que las URLs de los otros tres tipos no cambian
    - **Validates: Requirements 8.3**
  - [x] 3.6 Escribir prueba de propiedad de identidad de datos
    - **Property 10: Los datos mostrados conservan la respuesta del servidor**
    - **Validates: Requirements 2.7, 11.2**

- [x] 4. Integración con el flujo de clonado existente
  - [x] 4.1 Conectar `payment_method` al clonado de catálogo
    - `catalog-clone-service.ts`: handlers `clone` (`clonePaymentMethod`) y `activate` (`setPaymentMethodActive` con `true`)
    - `describe-clone-result.util.ts`: agregar `PAYMENT_METHOD_CLONE_NOTE` para `payment_method`
    - `classify-clone-error.util.ts`: `404` con "El método de pago no se encuentra registrado" produce `close-and-reload`
    - _Requirements: 8.3, 8.4, 8.5, 8.6, 8.7, 8.8_
  - [x] 4.2 Escribir pruebas de ejemplo del clonado
    - Cubrir `describeCloneResult`, `classifyCloneError` (`404` método, `409` destino inválido) y `CatalogCloneService` para `payment_method`
    - Actualizar los specs existentes que enumeran los valores de `CatalogKind`
    - _Requirements: 8.4, 8.5, 8.6, 8.7_

- [x] 5. Checkpoint: servicio e integración de clonado
  - Ejecutar las pruebas con `ng test --watch=false` y asegurar que pasan. Consultar al usuario si surge alguna duda.

- [x] 6. Interfaz de administración
  - [x] 6.1 Implementar `PaymentMethodForm`
    - Crear `components/payment-method-form/` con entradas `method`, `isSaving`, `serverError` y salidas `submitted`, `cancelled`
    - Mostrar "El nombre es requerido" y "El nombre no puede exceder 100 caracteres"; mostrar `serverError` junto al campo nombre
    - En edición emitir solo los campos modificados y cerrar sin solicitar si no hay cambios
    - _Requirements: 4.1, 4.2, 4.3, 4.6, 4.7, 5.1, 5.2, 5.3, 5.5, 10.6_
  - [x] 6.2 Implementar `PaymentMethodPage`
    - Crear `pages/payment-method-page/` con `createCompanyScopedList`, tabla paginada, búsqueda (máximo 100 caracteres), filtros de estado y alcance, y reinicio a la página 1 al cambiar filtros
    - Columnas nombre, tipo, estado y acciones calculadas con `getPaymentMethodActions`; sin permiso `U` mostrar el estado sin interruptor
    - Crear, editar, eliminar con confirmación, interruptor con `togglingIds`, aviso al desactivar un global y mensaje de lista vacía
    - Manejo de errores `400`, `403`, `404`, `409` y `500` según el diseño, y recarga de lista cuando corresponde
    - Incluir `app-catalog-clone-panel` con `kind="payment_method"`
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7, 3.1, 3.3, 3.4, 4.5, 4.6, 5.4, 5.6, 6.3, 6.4, 6.5, 6.6, 6.7, 7.1, 7.2, 7.3, 7.4, 8.4, 8.7, 9.3, 9.4, 9.5, 9.6, 10.1, 10.2, 10.3, 10.4, 10.5, 10.6_
  - [x] 6.3 Registrar ruta y entrada del menú lateral
    - Agregar la ruta `payment-method` con `data.id = 'payment_method'` y `permissionGuard` en `admin.routes.ts`
    - Agregar la entrada "Métodos de pago" al grupo "Producto" de `side-bar.ts`
    - _Requirements: 9.1, 9.2, 9.7_
  - [x] 6.4 Escribir prueba de propiedad del mensaje de error
    - **Property 9: El mensaje de error mostrado es el primer msg recibido**
    - **Validates: Requirements 10.1, 10.2**
  - [x] 6.5 Escribir pruebas de ejemplo de la página y el formulario
    - Cubrir carga inicial, paginación, lista vacía, error de carga, crear, editar sin cambios, `409`, eliminar con confirmación, interruptor deshabilitado durante la solicitud, reversión ante fallo, aviso al desactivar global y visibilidad por permisos
    - Cubrir la ruta registrada con `permissionGuard` y la entrada del menú lateral según el permiso `R`
    - _Requirements: 2.1, 2.3, 2.4, 2.6, 4.5, 4.6, 5.3, 6.5, 6.6, 6.7, 7.1, 9.1, 9.7, 10.5_

- [x] 7. Checkpoint final
  - Ejecutar todas las pruebas con `ng test --watch=false` y `ng build`, y asegurar que pasan. Consultar al usuario si surge alguna duda.

## Notes

- Las tareas marcadas con `*` son opcionales y pueden omitirse para un MVP más rápido.
- Cada prueba de propiedad usa `fast-check` con `numRuns: 100` y la etiqueta `Feature: payment-methods, Property N`.
- Se reutilizan `withCompanyId`, `createCompanyScopedList`, `getErrorMessage`, `CatalogClonePanel` y `BranchSelector`; no se duplica su lógica.
- Los métodos globales solo cambian de estado con `PATCH`; la interfaz oculta editar, eliminar y clonar para ellos.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1", "1.2"] },
    { "id": 1, "tasks": ["2.1", "2.2", "3.2"] },
    { "id": 2, "tasks": ["2.3", "2.4", "2.5", "2.6", "3.1"] },
    { "id": 3, "tasks": ["3.3", "3.4", "3.5", "3.6", "4.1"] },
    { "id": 4, "tasks": ["4.2"] },
    { "id": 5, "tasks": ["5"] },
    { "id": 6, "tasks": ["6.1"] },
    { "id": 7, "tasks": ["6.2"] },
    { "id": 8, "tasks": ["6.3"] },
    { "id": 9, "tasks": ["6.4", "6.5"] },
    { "id": 10, "tasks": ["7"] }
  ]
}
```
