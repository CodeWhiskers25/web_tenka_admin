# Requirements Document

## Introduction

El backend monolito ahora almacena las imágenes de compañías, categorías y productos en su Storage local y expone `/api/file/:companyId/:resourceType/:id/logo` con las operaciones subir (`POST`), consultar (`GET`) y eliminar (`DELETE`). Las rutas se mantienen respecto a `ms_object_storage`, pero aparecen tres módulos de permisos (`company_file`, `category_file`, `product_file`), la regla de que solo la compañía propietaria sube o elimina, una URL de imagen que puede ser relativa o absoluta y nuevos códigos de error.

Esta funcionalidad adapta `web_tenka_admin` (Angular) al nuevo contrato: servicio de archivos, resolución de URL, detección de imagen inexistente en productos, eliminación de imagen y control de acciones en la interfaz según permisos y compañía propietaria.

## Glossary

- **Admin_App**: Aplicación Angular `web_tenka_admin`.
- **File_Service**: Servicio compartido `FileUploadService` de Admin_App que invoca las rutas `/file/...` del Monolith_API.
- **Monolith_API**: Backend monolito cuyo `baseUrl` (`environment.baseUrl`) ya incluye el prefijo `/api`.
- **Resource_Type**: Tipo de recurso con imagen: `company`, `category` o `product`.
- **Resource_Image**: Única imagen asociada a un recurso, accesible en `/file/:companyId/:resourceType/:id/logo`.
- **Image_Url**: Valor `url` devuelto por `POST` y `GET` de Resource_Image; puede ser absoluto (`http...`) o relativo (`/files/...`).
- **Resolved_Image_Url**: Image_Url lista para usarse en un `<img>`.
- **Api_Origin**: Esquema y host de `environment.baseUrl` sin la ruta (por ejemplo `https://api.midominio.com`).
- **File_Module**: Módulo de permisos `<Resource_Type>_file`: `company_file`, `category_file` o `product_file`.
- **User_Service**: Servicio `UserService` que expone `hasPermission(module, permission)`.
- **Owner_Company**: Compañía igual a `:companyId` de la ruta, que posee el recurso.
- **Active_Company**: Compañía seleccionada en Admin_App (`CompanyService.activeCompany`).
- **Upload_Action**: Acción de interfaz "Subir" imagen.
- **Delete_Action**: Acción de interfaz "Eliminar" imagen.
- **Catalog_Pages**: Páginas de categorías, productos y sucursales/compañías de Admin_App que muestran Resource_Image.
- **Error_Interceptor**: Interceptor HTTP global que muestra el modal de error, omitible con `HANDLE_ERROR_LOCALLY`.

## Requirements

### Requirement 1: Subir imagen

**User Story:** Como usuario administrador, quiero subir la imagen de una compañía, categoría o producto, para que se muestre en el catálogo.

#### Acceptance Criteria

1. WHEN the Admin_App uploads an image, THE File_Service SHALL send a `POST` request to `{baseUrl}/file/{companyId}/{resourceType}/{id}/logo`.
2. WHEN the Admin_App uploads an image, THE File_Service SHALL send the image as `multipart/form-data` in a single field named `file`.
3. THE File_Service SHALL leave the `Content-Type` header unset so that the browser adds the multipart boundary.
4. WHEN the Monolith_API responds `201` with `{ "url": "…" }`, THE File_Service SHALL emit the response to the caller.
5. WHEN a Catalog_Page uploads an image for a resource that already has one, THE Admin_App SHALL replace the displayed image with the new Resolved_Image_Url.

### Requirement 2: Consultar imagen

**User Story:** Como usuario administrador, quiero ver la imagen actual de un recurso, para confirmar qué se muestra en el catálogo.

#### Acceptance Criteria

1. WHEN the Admin_App queries an image, THE File_Service SHALL send a `GET` request to `{baseUrl}/file/{companyId}/{resourceType}/{id}/logo`.
2. WHEN the Monolith_API responds `200` with `{ "url": "…" }`, THE File_Service SHALL emit the response to the caller.
3. WHEN a Catalog_Page opens an existing resource for edition, THE Catalog_Page SHALL display the Resolved_Image_Url of the resource.
4. IF the query of an image responds `404`, THEN THE Catalog_Page SHALL display the fallback image without showing an error modal.

### Requirement 3: Eliminar imagen

**User Story:** Como usuario administrador, quiero eliminar la imagen de un recurso, para dejarlo sin imagen.

#### Acceptance Criteria

1. WHEN the Admin_App deletes an image, THE File_Service SHALL send a `DELETE` request to `{baseUrl}/file/{companyId}/{resourceType}/{id}/logo`.
2. WHEN the Monolith_API responds `204`, THE File_Service SHALL emit completion to the caller without a body.
3. WHEN an image is deleted successfully, THE Catalog_Page SHALL display the fallback image for the resource.
4. IF the deletion responds `404` with `{ "msg": "Imagen no encontrada" }`, THEN THE Catalog_Page SHALL display the fallback image and the Error_Interceptor SHALL show the error message to the user.

### Requirement 4: Resolución de la URL de imagen

**User Story:** Como usuario, quiero que las imágenes carguen sin importar cómo el servidor configure la URL pública, para no ver imágenes rotas.

#### Acceptance Criteria

1. WHEN an Image_Url starts with `http`, THE Admin_App SHALL use the Image_Url without changes as the Resolved_Image_Url.
2. WHEN an Image_Url starts with `/`, THE Admin_App SHALL build the Resolved_Image_Url by prepending the Api_Origin to the Image_Url.
3. THE Admin_App SHALL resolve Image_Url values in one shared utility used by every Catalog_Page.
4. IF an Image_Url is empty or undefined, THEN THE Admin_App SHALL produce no Resolved_Image_Url and the Catalog_Page SHALL display the fallback image.

### Requirement 5: Detección de producto sin imagen

**User Story:** Como usuario que clona un producto, quiero saber si la copia no tiene imagen, para subirla después.

#### Acceptance Criteria

1. WHEN the query of a product image responds `404`, THE Admin_App SHALL report that the product has no image.
2. WHEN the query of a product image responds `200`, THE Admin_App SHALL report that the product has an image.
3. IF the query of a product image fails with a status other than `404` or exceeds the timeout, THEN THE Admin_App SHALL report the image state as unknown.
4. WHILE a product image check is in progress, THE Admin_App SHALL suppress the Error_Interceptor modal for that request.

### Requirement 6: Permisos de módulo de archivo

**User Story:** Como administrador de roles, quiero permisos independientes para las imágenes de cada tipo de recurso, para controlar quién las gestiona.

#### Acceptance Criteria

1. THE Admin_App SHALL derive the File_Module of a resource as `<Resource_Type>_file`.
2. WHEN a resource has no image, THE Admin_App SHALL authorize the Upload_Action when User_Service reports permission `C` on the File_Module.
3. WHEN a resource has an image, THE Admin_App SHALL authorize the Upload_Action when User_Service reports permission `U` on the File_Module.
4. THE Admin_App SHALL authorize the Delete_Action when User_Service reports permission `D` on the File_Module.
5. THE Admin_App SHALL authorize the query of an image when User_Service reports permission `R` on the File_Module.
6. THE Admin_App SHALL ignore permissions granted on the File_Module of a different Resource_Type.

### Requirement 7: Visibilidad de acciones según compañía propietaria

**User Story:** Como usuario de una matriz o sucursal, quiero ver solo las acciones de imagen que puedo ejecutar, para evitar errores de permiso.

#### Acceptance Criteria

1. WHILE the Active_Company is not the Owner_Company of the resource, THE Catalog_Page SHALL hide the Upload_Action.
2. WHILE the Active_Company is not the Owner_Company of the resource, THE Catalog_Page SHALL hide the Delete_Action.
3. WHILE the Active_Company is the Owner_Company and the user holds the required permission, THE Catalog_Page SHALL show the Upload_Action.
4. WHILE the Active_Company is the Owner_Company and the user holds permission `D`, THE Catalog_Page SHALL show the Delete_Action when the resource has an image.
5. WHILE the Active_Company is not the Owner_Company, THE Catalog_Page SHALL continue to display the image of the resource when the user holds permission `R`.
6. IF the user lacks permission `R` on the File_Module, THEN THE Catalog_Page SHALL display the fallback image and SHALL NOT request the image.

### Requirement 8: Manejo de errores de imagen

**User Story:** Como usuario, quiero mensajes claros cuando la subida de una imagen falla, para corregir el problema.

#### Acceptance Criteria

1. IF the Monolith_API responds `413` to an upload, THEN THE Admin_App SHALL show the message `La imagen supera el tamaño máximo permitido`.
2. IF the Monolith_API responds `415` to an upload, THEN THE Admin_App SHALL show the message `Formato de imagen no soportado`.
3. IF the Monolith_API responds `400` with `status: "permission_denied"`, THEN THE Admin_App SHALL show the permission error message returned by the Monolith_API.
4. IF an upload fails, THEN THE Catalog_Page SHALL keep the previously displayed image.
5. IF an upload fails, THEN THE Catalog_Page SHALL keep the selected file available so the user can retry or choose another file.

### Requirement 9: Validación de archivo en cliente

**User Story:** Como usuario, quiero que la aplicación evite enviar archivos que el servidor rechazará, para ahorrar tiempo.

#### Acceptance Criteria

1. WHEN the user selects a file whose type is not JPEG, PNG or WebP, THE Admin_App SHALL reject the file and show the message `Formato de imagen no soportado`.
2. WHEN the user selects a JPEG, PNG or WebP file larger than 5 MB, THE Admin_App SHALL compress the image to JPEG until it is not larger than 5 MB before upload.
3. WHEN the user selects a valid file, THE Admin_App SHALL show a local preview of the file.

### Requirement 11: Imagen por defecto del servidor

**User Story:** Como usuario, quiero que las pantallas no muestren imágenes rotas, sin que la aplicación confunda la imagen por defecto con una imagen real.

#### Acceptance Criteria

1. THE Admin_App SHALL determine whether a resource has an image only from the response of `GET {baseUrl}/file/{companyId}/{resourceType}/{id}/logo`.
2. THE Admin_App SHALL NOT infer the existence of an image from the status of a request to a Resolved_Image_Url, because the server answers `200` with a default image when the file does not exist.
3. WHEN the query of an image responds `404`, THE Catalog_Page SHALL display the local fallback image and SHALL NOT request a Resolved_Image_Url.
4. THE Admin_App SHALL NOT offer the Delete_Action for a resource whose image query responded `404`.

### Requirement 10: Base URL y autenticación

**User Story:** Como equipo de desarrollo, quiero que las rutas de imagen usen el mismo cliente HTTP del monolito, para no mantener configuración duplicada.

#### Acceptance Criteria

1. THE File_Service SHALL build every file route from `environment.baseUrl`.
2. THE File_Service SHALL send requests through the shared `HttpClient`, so that existing interceptors add the `app-token` and `Authorization` headers.
3. THE File_Service SHALL NOT send user id or company-user data in the request body or headers.
4. THE Admin_App SHALL display the Resolved_Image_Url without sending authentication headers.
