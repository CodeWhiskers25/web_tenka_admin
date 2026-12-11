# Implementation Plan: Migración de imágenes al monolito

## Overview

Se implementa en TypeScript (Angular, Jasmine/Karma, fast-check). Primero se crean tipos, constantes y utilidades puras. Luego se extiende `FileUploadService`, los servicios de dominio y un servicio de acceso, y por último se integran el componente de carga y las páginas. Cada unidad va en su propio archivo, sin comentarios.

## Tasks

- [x] 1. Crear tipos, constantes e interfaces compartidos
  - Crear `shared/types/resource-type.type.ts` y `shared/types/image-check-result.type.ts`
  - Crear `shared/constants/supported-image-types.constant.ts`, `max-image-bytes.constant.ts` y `unsupported-image-format-message.constant.ts`
  - Crear `shared/interfaces/file-access.interface.ts`, `file-access-input.interface.ts` e `image-url-response.interface.ts`
  - _Requirements: 4.1, 5.1, 6.1, 9.1_

- [x] 2. Implementar utilidades puras
  - [x] 2.1 Crear `buildFileRoute` en `shared/utils/build-file-route.util.ts`
    - _Requirements: 1.1, 2.1, 3.1, 10.1_
  - [x] 2.2 Escribir prueba de propiedad para la construcción de la ruta
    - **Property 1: La ruta de archivo se construye con el formato del contrato**
    - **Validates: Requirements 1.1, 2.1, 3.1, 10.1**
  - [x] 2.3 Crear `resolveImageUrl` en `shared/utils/resolve-image-url.util.ts`
    - Origen con `new URL(baseUrl, window.location.origin).origin`
    - _Requirements: 4.1, 4.2, 4.4_
  - [x] 2.4 Escribir prueba de propiedad para la resolución de URL
    - **Property 2: Resolución de la URL de imagen**
    - **Validates: Requirements 4.1, 4.2, 4.4**
  - [x] 2.5 Crear `toImageCheckResult` en `shared/utils/to-image-check-result.util.ts`
    - _Requirements: 5.1, 5.2, 5.3_
  - [x] 2.6 Escribir prueba de propiedad para la clasificación de la consulta
    - **Property 3: Clasificación del resultado de la consulta de imagen**
    - **Validates: Requirements 5.1, 5.2, 5.3**
  - [x] 2.7 Crear `getFileModule` en `shared/utils/get-file-module.util.ts`
    - _Requirements: 6.1, 6.6_
  - [x] 2.8 Escribir prueba de propiedad para la derivación del módulo
    - **Property 4: Derivación del módulo de archivo**
    - **Validates: Requirements 6.1, 6.6**
  - [x] 2.9 Crear `resolveFileAccess` en `shared/utils/resolve-file-access.util.ts`
    - _Requirements: 6.2, 6.3, 6.4, 6.5, 7.1, 7.2, 7.3, 7.4, 7.5_
  - [x] 2.10 Escribir prueba de propiedad para la política de acceso
    - **Property 5: Política de acceso a imágenes**
    - **Validates: Requirements 6.2, 6.3, 6.4, 6.5, 7.1, 7.2, 7.3, 7.4, 7.5**
  - [x] 2.11 Crear `isSupportedImageType` en `shared/utils/is-supported-image-type.util.ts`
    - _Requirements: 9.1_
  - [x] 2.12 Escribir prueba de propiedad para la validación de tipo de archivo
    - **Property 6: Validación del tipo de archivo**
    - **Validates: Requirements 9.1**

- [x] 3. Checkpoint de utilidades
  - Ejecutar las pruebas de utilidades y confirmar que pasan; consultar al usuario ante dudas.

- [x] 4. Extender `FileUploadService`
  - [x] 4.1 Usar `buildFileRoute`, agregar `delete` y resolver la URL en `upload` y `getUrl`
    - Campo único `file`, sin `Content-Type` manual
    - `getUrl` con `HANDLE_ERROR_LOCALLY` por defecto
    - Tipar `resourceType` como `ResourceType`
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 2.1, 2.2, 2.4, 3.1, 3.2, 4.3, 10.1, 10.2, 10.3_
  - [x] 4.2 Escribir pruebas de ejemplo con `HttpTestingController`
    - Cubrir campo `file`, ausencia de `Content-Type`, respuestas `201`/`200`/`204`, `404` local y cuerpo sin datos de usuario
    - _Requirements: 1.2, 1.3, 1.4, 2.2, 2.4, 3.2, 10.3_

- [x] 5. Extender servicios de dominio
  - [x] 5.1 Agregar `deleteCategoryFile`, `deleteProductFile` y `deleteBranchFile`
    - Delegar en `FileUploadService.delete` con `withCompanyId`
    - _Requirements: 3.1, 3.2_
  - [x] 5.2 Cambiar `ProductService.hasProductImage` para usar `toImageCheckResult`
    - Mantener `HANDLE_ERROR_LOCALLY` y timeout de 10 s
    - _Requirements: 5.1, 5.2, 5.3, 5.4_

- [x] 6. Crear `FileAccessService`
  - [x] 6.1 Implementar `admin/services/file-access.service.ts`
    - Componer `UserService.hasPermission`, `CompanyService.activeCompany`, `getFileModule` y `resolveFileAccess`
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5, 6.6, 7.1, 7.2, 7.3, 7.4, 7.5_

- [x] 7. Actualizar `UploadFileCustom`
  - [x] 7.1 Agregar inputs `canUpload` y `canDelete`, output `deleteRequested` y validación de tipo
    - Rechazar tipos no soportados con `MainService.errorModal`
    - `maxSize` por defecto `MAX_IMAGE_BYTES`; comprimir a JPEG si lo supera
    - Ocultar selector y botón según los inputs
    - _Requirements: 3.3, 7.1, 7.2, 9.1, 9.2, 9.3_
  - [x] 7.2 Escribir pruebas de ejemplo del componente
    - Cubrir rechazo de tipo, vista previa, compresión y visibilidad de acciones
    - _Requirements: 7.1, 7.2, 9.1, 9.2, 9.3_

- [x] 8. Integrar en las páginas
  - [x] 8.1 Actualizar `CategoryPage`
    - Condicionar la consulta a `canRead`, pasar `canUpload`/`canDelete`, atender `deleteRequested`, conservar estado ante error y mostrar la URL devuelta tras subir
    - Derivar `hasImage` solo de la consulta `GET /file/.../logo`; con `404` mostrar el respaldo local y ocultar "Eliminar"
    - _Requirements: 1.5, 2.3, 2.4, 3.3, 3.4, 7.1, 7.2, 7.3, 7.4, 7.5, 7.6, 8.4, 8.5, 11.1, 11.2, 11.3, 11.4_
  - [x] 8.2 Actualizar `ProductPage` con el mismo comportamiento
    - _Requirements: 1.5, 2.3, 2.4, 3.3, 3.4, 7.1, 7.2, 7.3, 7.4, 7.5, 7.6, 8.4, 8.5, 11.1, 11.2, 11.3, 11.4_
  - [x] 8.3 Actualizar `FormBranch`
    - Aplicar el control de propietario y permisos sobre la imagen de la sucursal; sin cablear la subida inexistente
    - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5, 7.6_
  - [x] 8.4 Escribir pruebas de ejemplo de las páginas
    - Cubrir carga, `404` sin modal, borrado, reemplazo, ausencia de solicitud sin `R` y conservación de imagen/archivo tras error
    - _Requirements: 1.5, 2.3, 2.4, 3.3, 3.4, 7.6, 8.4, 8.5_
  - [x] 8.5 Escribir pruebas de ejemplo de mensajes del interceptor
    - Cubrir `413`, `415` y `permission_denied`
    - _Requirements: 8.1, 8.2, 8.3_

- [x] 9. Checkpoint final
  - Ejecutar la suite completa y confirmar que pasa; consultar al usuario ante dudas.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1"] },
    { "id": 1, "tasks": ["2.1", "2.3", "2.5", "2.7", "2.9", "2.11"] },
    { "id": 2, "tasks": ["2.2", "2.4", "2.6", "2.8", "2.10", "2.12", "4.1", "5.2", "6.1", "7.1"] },
    { "id": 3, "tasks": ["3", "4.2", "5.1", "7.2"] },
    { "id": 4, "tasks": ["8.1", "8.2", "8.3", "8.5"] },
    { "id": 5, "tasks": ["8.4"] },
    { "id": 6, "tasks": ["9"] }
  ]
}
```
