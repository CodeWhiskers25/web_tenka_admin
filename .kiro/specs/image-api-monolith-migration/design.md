# Design Document

## Overview

Admin_App ya consume `/file/:companyId/:resourceType/:id/logo` a través de `FileUploadService`, que solo implementa `POST` y `GET`. Las rutas no cambian con el Monolith_API, por lo que el trabajo se concentra en cinco puntos:

1. Agregar `DELETE` a File_Service.
2. Resolver la Image_Url relativa o absoluta en una utilidad compartida.
3. Evaluar permisos (`<tipo>_file`) y propiedad de la compañía en una función pura reutilizable.
4. Tratar `404` de consulta como "sin imagen" sin mostrar el modal global.
5. Validar tipo y tamaño de archivo en el cliente y exponer la acción "Eliminar" en el componente de carga.

### Decisiones clave

| Decisión | Alternativa descartada | Motivo |
|----------|------------------------|--------|
| File_Service devuelve `{ url }` con la URL ya resuelta | Resolver en cada página | Un solo punto de resolución (Req 4.3); las páginas conservan la forma `{ url }` |
| Función pura `resolveFileAccess` + servicio delgado que la alimenta con signals | Lógica de permisos dentro de cada página | Las páginas de categoría, producto y sucursal repiten las mismas reglas (convención DRY) y la función es probable con propiedades |
| El origen se obtiene con `new URL(environment.baseUrl, window.location.origin).origin` | Agregar una variable `fileBaseUrl` al entorno | `baseUrl` ya apunta al monolito; en producción `baseUrl` está vacío y el resultado cae al origen de la página |
| Los mensajes `413`, `415` y `permission_denied` salen del `msg` del backend vía `httpErrorInterceptor` | Mapear mensajes en el cliente | El interceptor ya muestra `error.msg`; evita duplicar textos |
| La consulta de imagen usa `HANDLE_ERROR_LOCALLY` | Dejar el modal global en `404` | Un recurso sin imagen es un estado normal (Req 2.4) |
| Validación de tipo en cliente con lista JPEG/PNG/WebP | Confiar solo en el servidor | Evita viajes inútiles; el servidor sigue siendo la autoridad (detecta por contenido) |

El servidor responde `200` con una imagen por defecto cuando un archivo bajo `STORAGE_PUBLIC_PATH` no existe. Por eso la existencia de imagen se decide solo con `GET /file/.../logo` (`200` con imagen, `404` sin imagen). Las páginas derivan `hasImage` de que la consulta haya resuelto con una URL y, ante `404`, muestran el respaldo local `/logo.png` sin solicitar la URL pública (Req 11).

La regla de propietario impacta sobre todo a `company`: la imagen de una sucursal pertenece a la sucursal (`:companyId = :id = branchId`). Con una matriz activa, la Active_Company no es la Owner_Company y las acciones se ocultan. En categorías y productos la lista se carga con la Active_Company, que coincide con la propietaria.

Fuera de alcance: el paso de carga de imagen en `FormBranch` hoy no invoca al servicio (`onUpload` solo activa `isUploading`). No se cablea en esta funcionalidad; queda sujeto a la regla de propietario y se oculta mientras la matriz esté activa.

## Architecture

```mermaid
flowchart TD
  Page[Category / Product / Branch page] --> Upl[UploadFileCustom]
  Page --> Access[FileAccessService]
  Page --> Svc[CategoryService / ProductService / CompanyService]
  Svc --> FUS[FileUploadService]
  Access --> US[UserService.hasPermission]
  Access --> CS[CompanyService.activeCompany]
  Access --> RFA[resolveFileAccess]
  Access --> FM[getFileModule]
  FUS --> Route[buildFileRoute]
  FUS --> Res[resolveImageUrl]
  FUS --> HTTP[HttpClient + interceptors]
  Upl --> Val[isSupportedImageType]
  Svc --> Chk[toImageCheckResult]
  HTTP --> API[(Monolith API /file)]
  Res --> Origin[environment.baseUrl origin]
```

Flujo de edición de un recurso:

```mermaid
sequenceDiagram
  participant P as Page
  participant A as FileAccessService
  participant F as FileUploadService
  participant M as Monolith API
  P->>A: access(resourceType, ownerCompanyId, hasImage)
  A-->>P: canRead, canUpload, canDelete
  alt canRead
    P->>F: getUrl (HANDLE_ERROR_LOCALLY)
    F->>M: GET /file/c/t/id/logo
    M-->>F: 200 url | 404
    F-->>P: url resuelta | error local
  else sin R
    P-->>P: imagen de respaldo, sin solicitud
  end
```

## Components and Interfaces

Cada unidad vive en su propio archivo, sin comentarios, según las convenciones del repositorio.

### Tipos, constantes e interfaces

| Archivo | Contenido |
|---------|-----------|
| `shared/types/resource-type.type.ts` | `type ResourceType = 'company' \| 'category' \| 'product'` |
| `shared/constants/supported-image-types.constant.ts` | `['image/jpeg','image/png','image/webp']` |
| `shared/constants/max-image-bytes.constant.ts` | `5 * 1024 * 1024` |
| `shared/constants/unsupported-image-format-message.constant.ts` | `'Formato de imagen no soportado'` |
| `shared/interfaces/file-access.interface.ts` | `{ canRead: boolean; canUpload: boolean; canDelete: boolean }` |
| `shared/interfaces/file-access-input.interface.ts` | Entrada de `resolveFileAccess` (ver abajo) |
| `shared/interfaces/image-url-response.interface.ts` | `{ url: string }` |
| `shared/types/image-check-result.type.ts` | `boolean \| null` (`true` con imagen, `false` sin imagen, `null` desconocido) |

### Utilidades puras (`shared/utils/`)

```ts
buildFileRoute(baseUrl: string, companyId: string | number, resourceType: ResourceType, id: string | number): string
// -> `${baseUrl}/file/${companyId}/${resourceType}/${id}/logo`

resolveImageUrl(url: string | null | undefined, baseUrl: string = environment.baseUrl): string | null
// http... -> sin cambios; /... -> origen + url; vacío/undefined -> null

isSupportedImageType(mimeType: string): boolean

getFileModule(resourceType: ResourceType): `${ResourceType}_file`

resolveFileAccess(input: FileAccessInput): FileAccess

toImageCheckResult(err: unknown): ImageCheckResult
// HttpErrorResponse 404 -> false; cualquier otro error o timeout -> null
```

`FileAccessInput`:

```ts
interface FileAccessInput {
  permissions: { C: boolean; U: boolean; R: boolean; D: boolean };
  activeCompanyId: number | null;
  ownerCompanyId: number;
  hasImage: boolean;
}
```

Reglas de `resolveFileAccess`:

- `canRead = permissions.R`
- `isOwner = activeCompanyId === ownerCompanyId`
- `canUpload = isOwner && (hasImage ? permissions.U : permissions.C)`
- `canDelete = isOwner && hasImage && permissions.D`

### FileUploadService (`shared/services/file-upload.service.ts`)

```ts
upload(companyId, resourceType: ResourceType, id, file: File): Observable<ImageUrlResponse>
getUrl(companyId, resourceType: ResourceType, id, context?: HttpContext): Observable<ImageUrlResponse>
delete(companyId, resourceType: ResourceType, id): Observable<void>
```

- Las tres operaciones usan `buildFileRoute(environment.baseUrl, ...)`.
- `upload` crea `FormData` con un solo campo `file` y no fija `Content-Type`.
- `upload` y `getUrl` mapean la respuesta a `{ url: resolveImageUrl(resp.url) }`.
- `getUrl` por defecto recibe un contexto con `HANDLE_ERROR_LOCALLY = true` para tratar `404` como estado normal; los fallos de sesión (`PasswordChangeRequired`, `UserLogged`) siguen pasando por el interceptor según `shouldHandleErrorLocally`.

### Servicios de dominio

- `CategoryService`, `ProductService` y `CompanyService` agregan `deleteCategoryFile`, `deleteProductFile` y `deleteBranchFile`, que delegan en `FileUploadService.delete` con `withCompanyId` como los métodos existentes.
- `ProductService.hasProductImage` reemplaza el `catchError` en línea por `toImageCheckResult`.

### FileAccessService (`admin/services/file-access.service.ts`)

```ts
access(resourceType: ResourceType, ownerCompanyId: Signal<number | null>, hasImage: Signal<boolean>): Signal<FileAccess>
```

Compone `UserService.hasPermission(getFileModule(type), 'C'|'U'|'R'|'D')`, `CompanyService.activeCompany` y `resolveFileAccess`. Las páginas llaman `access` una vez y leen el signal.

### UploadFileCustom (`shared/components/upload-file-custom/`)

- Nuevos inputs: `canUpload` (por defecto `true`), `canDelete` (por defecto `false`).
- Nuevo output: `deleteRequested`.
- `maxSize` por defecto `MAX_IMAGE_BYTES`.
- `onFileSelected` valida con `isSupportedImageType`; si falla, llama a `MainService.errorModal(UNSUPPORTED_IMAGE_FORMAT_MESSAGE)`, no actualiza la vista previa y no emite el archivo.
- Si el archivo supera `maxSize`, se comprime a JPEG como hoy hasta quedar bajo el límite.
- Con `canUpload = false` se oculta el selector de archivo; con `canDelete = false` se oculta el botón "Eliminar".

### Páginas

`CategoryPage`, `ProductPage` y `FormBranch`:

- Reemplazan la carga de URL en `editX` por una llamada condicionada a `access().canRead`; si falla, `imageUrl` pasa a `null`.
- Pasan `canUpload` y `canDelete` a `upload-file-custom` y atienden `deleteRequested` llamando a `deleteXFile`, con `imageUrl.set(null)` al completar.
- Mantienen `selectedFile` y `imageUrl` previos cuando la subida falla (`error` no limpia el estado).
- Actualizan `imageUrl` con la URL devuelta tras una subida correcta.

## Data Models

| Modelo | Forma | Notas |
|--------|-------|-------|
| `ImageUrlResponse` | `{ url: string }` | Respuesta de `POST` y `GET`; `url` queda resuelta en el servicio |
| `FileAccessInput` | ver arriba | Entrada pura de la política de acceso |
| `FileAccess` | `{ canRead, canUpload, canDelete }` | Salida de la política de acceso |
| `ImageCheckResult` | `boolean \| null` | `true` con imagen, `false` sin imagen, `null` desconocido |

Los permisos llegan de `UserService.permissions()` con la forma existente `{ module, type: string[] }`. Los módulos `company_file`, `category_file` y `product_file` los asigna el backend; Admin_App no cambia `PermissionMapper`.

## Error Handling

| Situación | Origen | Tratamiento |
|-----------|--------|-------------|
| `GET` `404 Imagen no encontrada` | Consulta | Contexto local; `imageUrl = null`; imagen de respaldo (Req 2.4) |
| `GET` `404` en `hasProductImage` | Clonado | `false` (Req 5.1) |
| `GET` con otro error o timeout de 10 s | Clonado | `null` (Req 5.3) |
| `DELETE` `404 Imagen no encontrada` | Eliminación | El interceptor muestra el `msg`; la página muestra el respaldo (Req 3.4) |
| `POST` `413` / `415` | Subida | Interceptor muestra `msg` del backend; la página conserva imagen y archivo (Req 8.1, 8.2, 8.4, 8.5) |
| `POST` `400` `permission_denied` | Subida | Interceptor muestra `msg` (Req 8.3) |
| Tipo de archivo no soportado | Cliente | `MainService.errorModal` con el mensaje fijo (Req 9.1) |
| `401`/sesión | Cualquiera | Flujo existente del interceptor (login / cambio de clave) |

`hasProductImage` sigue usando `HANDLE_ERROR_LOCALLY` (Req 5.4).

## Testing Strategy

- Framework existente: Jasmine/Karma con `fast-check` para propiedades, mínimo 100 iteraciones por propiedad.
- Cada propiedad se etiqueta con el comentario de feature usado en el repositorio: `Feature: image-api-monolith-migration, Property N: ...`.
- Ejemplos con `HttpTestingController` para `FileUploadService`: campo `file` único (1.2), sin `Content-Type` (1.3), emisión de `201`/`200`/`204` (1.4, 2.2, 3.2), cuerpo sin datos de usuario (10.3), contexto `HANDLE_ERROR_LOCALLY` en consulta (2.4, 5.4).
- Ejemplos de componente para páginas y `UploadFileCustom`: reemplazo y borrado de imagen (1.5, 3.3, 3.4), carga al editar (2.3), sin solicitud sin `R` (7.6), conservación de imagen y archivo tras error (8.4, 8.5), vista previa (9.3), compresión sobre 5 MB (9.2).
- Ejemplos de interceptor para mensajes `413`, `415` y `permission_denied` (8.1 a 8.3).
- Requisitos 4.3, 10.2 y 10.4 se verifican por revisión de código y compilación (sin pruebas automatizadas).

## Correctness Properties

*Una propiedad es una característica que debe cumplirse en todas las ejecuciones válidas del sistema: una afirmación formal sobre lo que el sistema debe hacer.*

### Property 1: La ruta de archivo se construye con el formato del contrato

*For any* `baseUrl`, `companyId`, `resourceType` y `id` válidos, `buildFileRoute` devuelve exactamente `{baseUrl}/file/{companyId}/{resourceType}/{id}/logo`, y `FileUploadService` usa esa misma ruta en `POST`, `GET` y `DELETE`.

**Validates: Requirements 1.1, 2.1, 3.1, 10.1**

### Property 2: Resolución de la URL de imagen

*For any* `Image_Url` y `baseUrl`: si empieza por `http`, `resolveImageUrl` devuelve la misma cadena; si empieza por `/`, devuelve el origen de `baseUrl` concatenado con la URL; si es vacía, `null` o `undefined`, devuelve `null`.

**Validates: Requirements 4.1, 4.2, 4.4**

### Property 3: Clasificación del resultado de la consulta de imagen

*For any* estado HTTP de error, `toImageCheckResult` devuelve `false` si el estado es `404` y `null` en cualquier otro caso; y una respuesta `200` produce `true`.

**Validates: Requirements 5.1, 5.2, 5.3**

### Property 4: Derivación del módulo de archivo

*For any* `Resource_Type`, `getFileModule` devuelve `<Resource_Type>_file`, y un permiso concedido en el módulo de otro tipo no afecta el acceso de este tipo.

**Validates: Requirements 6.1, 6.6**

### Property 5: Política de acceso a imágenes

*For any* conjunto de permisos `C/U/R/D`, `activeCompanyId`, `ownerCompanyId` y `hasImage`: `canRead` es igual a `R`; `canUpload` es verdadero si y solo si la compañía activa es la propietaria y el permiso `C` (sin imagen) o `U` (con imagen) está concedido; `canDelete` es verdadero si y solo si la compañía activa es la propietaria, existe imagen y `D` está concedido.

**Validates: Requirements 6.2, 6.3, 6.4, 6.5, 7.1, 7.2, 7.3, 7.4, 7.5**

### Property 6: Validación del tipo de archivo

*For any* tipo MIME, `isSupportedImageType` devuelve verdadero si y solo si el tipo es `image/jpeg`, `image/png` o `image/webp`.

**Validates: Requirements 9.1**
