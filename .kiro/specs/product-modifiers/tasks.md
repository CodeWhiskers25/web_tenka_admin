# Implementation Plan: Product Modifiers

## Overview

Implementación en TypeScript (Angular 20, signals, Karma/Jasmine, fast-check) siguiendo las convenciones del repo: un archivo por interfaz, tipo, util y componente, sin comentarios y helpers compartidos en `shared/`. Primero modelos y utilidades puras, luego el servicio, y después las pantallas.

## Tasks

- [x] 1. Modelos de datos
  - [x] 1.1 Crear las interfaces de modificadores en `admin/interfaces`, una por archivo, y reexportarlas en `index.ts`
    - `ModifierOption`, `MenuModifierOption`, `ModifierGroup`, `ProductModifier`, `CreateModifierGroupBody`, `UpdateModifierGroupBody`, `AddModifierOptionBody`, `UpdateModifierOptionBody`, `CreateAssignmentBody`, `UpdateAssignmentBody`, `ValidateSelectionBody`, `SelectionResultOption`, `SelectionResult`, `MessageResponse`
    - _Requirements: 1.4, 1.5_
  - [x] 1.2 Agregar `isSystem` a `Category`, `modifiers` a `Product` y `modifiers` con `extraPrice` a `MenuItem`
    - Actualizar los mocks y specs existentes que construyen estos modelos
    - _Requirements: 7.1, 8.1, 9.1_

- [x] 2. Utilidades puras en `shared/utils`
  - [x] 2.1 Implementar `validateGroupName`, `validateSelectionLimits` e `isSelectionRequired`
    - `validateGroupName` rechaza vacío y más de 100 caracteres con los mensajes de la API
    - `validateSelectionLimits` valida enteros, `min >= 0`, `max >= 1`, `max >= min` y `min <= activeOptionCount`
    - _Requirements: 3.2, 3.3, 6.4, 6.5, 6.6, 6.12_
  - [x] 2.2 Implementar `validateClientSelection` y `buildSelectionBody`
    - `validateClientSelection` devuelve un mapa `groupId -> mensaje` para grupos fuera de `minSelection` o `maxSelection`
    - `buildSelectionBody` arma `{ optionIds }` con los ids de opción
    - _Requirements: 10.1, 10.4, 10.5, 10.8_
  - [x] 2.3 Implementar `formatPrice`, `extractErrorMessages` y `normalizeModifiers`
    - _Requirements: 8.2, 9.3, 10.2, 12.1_
  - [x] 2.4 Escribir la prueba de propiedad de validación del nombre de grupo
    - **Property 2: Validación del nombre de grupo**
    - **Validates: Requirements 3.2, 3.3**
  - [x] 2.5 Escribir la prueba de propiedad de validación de límites
    - **Property 3: Validación de límites de selección**
    - **Validates: Requirements 6.4, 6.5, 6.6**
  - [x] 2.6 Escribir la prueba de propiedad de grupo obligatorio
    - **Property 4: Un grupo es obligatorio si y solo si `minSelection > 0`**
    - **Validates: Requirements 6.12**
  - [x] 2.7 Escribir la prueba de propiedad de normalización de modificadores
    - **Property 5: Normalización de modificadores**
    - **Validates: Requirements 8.2**
  - [x] 2.8 Escribir la prueba de propiedad de formato de precio
    - **Property 6: Formato de precio con dos decimales**
    - **Validates: Requirements 9.3, 10.2**
  - [x] 2.9 Escribir la prueba de propiedad del cuerpo de selección
    - **Property 7: El cuerpo de la selección contiene exactamente los ids elegidos**
    - **Validates: Requirements 10.1, 10.8**
  - [x] 2.10 Escribir la prueba de propiedad de validación de selección en el cliente
    - **Property 8: Validación de selección en el cliente**
    - **Validates: Requirements 10.4, 10.5**
  - [x] 2.11 Escribir la prueba de propiedad de extracción de mensajes de error
    - **Property 9: Extracción de mensajes de error**
    - **Validates: Requirements 12.1**

- [x] 3. Servicio de modificadores
  - [x] 3.1 Crear `ModifierService` con las 12 operaciones usando `withCompanyId`
    - _Requirements: 1.1, 1.2, 1.3_
  - [x] 3.2 Aplicar `normalizeModifiers` en `ProductService.getProducts` y `MenuItemService.getMenuItems`
    - _Requirements: 8.2_
  - [x] 3.3 Escribir la prueba de propiedad de ruta con id de empresa
    - **Property 1: El id de empresa encabeza toda ruta de modificadores**
    - **Validates: Requirements 1.2**
  - [x] 3.4 Escribir pruebas de ejemplo de `ModifierService` con `HttpTestingController`
    - Una prueba por ruta y el caso sin empresa activa
    - _Requirements: 1.1, 1.3_

- [x] 4. Checkpoint: modelos, utilidades y servicio
  - Ejecutar las pruebas con `ng test --watch=false` y confirmar que pasan. Consultar al usuario si surge alguna duda.

- [x] 5. Página de grupos y opciones
  - [x] 5.1 Registrar la ruta `modifier` (`id: 'modifier_group'`) en `admin.routes.ts` y la entrada de menú en `side-bar.ts`
    - _Requirements: 11.1_
  - [x] 5.2 Crear `ModifierGroupPage` y `ModifierGroupForm` con listado, crear, editar y eliminar con confirmación
    - Listado con `createCompanyScopedList`, estado vacío, error de carga y recarga al cambiar de empresa
    - Mapear `409` y `404`, deshabilitar el envío mientras guarda y ocultar acciones según permisos de `modifier_group`
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 3.1, 3.4, 3.5, 3.6, 3.7, 4.1, 4.2, 4.3, 4.4, 11.2, 11.3, 11.4, 12.1, 12.2, 12.4_
  - [x] 5.3 Crear `ModifierOptionList` con selector de productos de la categoría de sistema, activar o desactivar y quitar opción
    - Mapear `404`, `409` y `422` al agregar; ocultar acciones según permisos de `modifier_option`
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 5.7, 5.8, 11.5_
  - [x] 5.4 Escribir pruebas de ejemplo de `ModifierGroupPage`, `ModifierGroupForm` y `ModifierOptionList`
    - Flujos, mapeo de errores y visibilidad por permiso
    - _Requirements: 2.1, 3.1, 4.2, 5.2, 11.2, 11.5_

- [x] 6. Asignación de grupos a productos
  - [x] 6.1 Crear `ModifierGroupsView` de solo lectura con límites, obligatoriedad y `extraPrice` opcional
    - _Requirements: 6.2, 6.12, 8.3, 8.4, 9.2, 9.3, 9.5_
  - [x] 6.2 Crear `ProductModifierForm` y `ProductModifierPanel` con listar, asignar, editar límites y quitar
    - Mapear `409` y `400`, ocultar el panel sin `product_modifier` `R` o si el producto es de la categoría de sistema, ocultar acciones según permisos
    - _Requirements: 6.1, 6.3, 6.4, 6.5, 6.6, 6.7, 6.8, 6.9, 6.10, 6.11, 6.13, 11.6, 11.7_
  - [x] 6.3 Integrar en `ProductPage` el panel en modo edición, la vista de modificadores en el listado y el error `409` de cambio de categoría
    - _Requirements: 7.5, 8.3, 8.4_
  - [x] 6.4 Escribir pruebas de ejemplo de `ProductModifierPanel` y de la integración en `ProductPage`
    - _Requirements: 6.3, 6.9, 6.13, 7.5, 8.3, 11.6_

- [x] 7. Categoría de sistema
  - [x] 7.1 Actualizar `CategoryPage` para deshabilitar renombrar, desactivar y eliminar cuando `isSystem` es `true`, mostrar la insignia "Sistema" y mostrar el error `409`
    - _Requirements: 7.2, 7.3, 7.4_
  - [x] 7.2 Escribir pruebas de ejemplo de `CategoryPage` con una categoría de sistema
    - _Requirements: 7.2, 7.3, 7.4_

- [x] 8. Ítems de menú y validación de selección
  - [x] 8.1 Mostrar en `ItemsPage` los modificadores con `extraPrice` usando `ModifierGroupsView`
    - _Requirements: 9.2, 9.4, 9.5_
  - [x] 8.2 Crear `SelectionValidatorPanel` e integrarlo en `ItemsPage`
    - Validación en cliente, llamada al servicio, resumen con `formatPrice`, error general para `422`, cierre en `404`, acción oculta sin `modifier_selection` `R`
    - _Requirements: 10.1, 10.2, 10.3, 10.4, 10.5, 10.6, 10.7, 10.8, 11.8_
  - [x] 8.3 Escribir pruebas de ejemplo de `SelectionValidatorPanel` y de `ItemsPage`
    - _Requirements: 10.2, 10.5, 10.6, 10.7, 11.8_

- [x] 9. Clonación y errores globales
  - [x] 9.1 Agregar en `CatalogClonePanel` el aviso de clonado de modificadores cuando el producto tiene modificadores
    - _Requirements: 13.1, 13.2, 13.3_
  - [x] 9.2 Escribir pruebas de ejemplo del aviso de clonado y del mensaje de permisos `400`
    - _Requirements: 11.9, 13.1, 13.2_

- [x] 10. Checkpoint final
  - Ejecutar todas las pruebas con `ng test --watch=false` y `ng build`, y confirmar que pasan. Consultar al usuario si surge alguna duda.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1"] },
    { "id": 1, "tasks": ["1.2", "2.1", "2.2", "2.3", "3.1"] },
    { "id": 2, "tasks": ["2.4", "2.5", "2.6", "2.7", "2.8", "2.9", "2.10", "2.11", "3.2", "3.3", "3.4"] },
    { "id": 3, "tasks": ["4"] },
    { "id": 4, "tasks": ["5.1", "6.1", "7.1", "9.1"] },
    { "id": 5, "tasks": ["5.2", "6.2", "7.2", "8.1", "9.2"] },
    { "id": 6, "tasks": ["5.3", "6.3", "8.2"] },
    { "id": 7, "tasks": ["5.4", "6.4", "8.3"] },
    { "id": 8, "tasks": ["10"] }
  ]
}
```
