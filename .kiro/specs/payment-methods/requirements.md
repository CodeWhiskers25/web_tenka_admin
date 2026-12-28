# Requirements Document

## Introduction

Esta funcionalidad agrega al panel administrativo Tenka Admin la gestión de métodos de pago. Un método de pago es un medio de cobro, por ejemplo "Efectivo" o "Nequi". Puede ser global (definido por el sistema, igual para todas las empresas, con Efectivo, Tarjeta y Transferencia sembrados) o propio (creado por una empresa y visible solo para ella).

El alcance cubre: servicio y modelos tipados para `/api/payment-method`, página de administración con listado paginado, búsqueda y filtros, creación, edición, eliminación, activación o desactivación por empresa (incluidos los métodos globales), clonado de un método propio a una sucursal, control de visibilidad por permisos y manejo de errores. La API de backend ya existe y su contrato está documentado en la guía "API de métodos de pago (para el frontend)".

## Glossary

- **Admin_Frontend**: Aplicación Angular Tenka Admin.
- **Payment_Method_Service**: Servicio Angular de Admin_Frontend que consume las rutas de `/api/payment-method`.
- **Payment_Method_Page**: Página de Admin_Frontend para administrar métodos de pago.
- **Payment_Method_Form**: Formulario modal de Payment_Method_Page para crear o editar un método propio.
- **Payment_Method_Clone_Panel**: Componente de Admin_Frontend que permite elegir una sucursal y clonar un método propio.
- **Permission_Service**: Servicio de Admin_Frontend que consulta los permisos del usuario por módulo y acción (`C`, `R`, `U`, `D`).
- **Backend_API**: API REST que expone las rutas de métodos de pago.
- **Payment_Method**: Medio de cobro con los campos `id`, `name`, `isGlobal` e `isActive`.
- **Global_Method**: Payment_Method con `isGlobal` igual a `true`.
- **Own_Method**: Payment_Method con `isGlobal` igual a `false`.
- **Effective_State**: Valor de `isActive` calculado por Backend_API para la Active_Company.
- **Active_Company**: Empresa seleccionada actualmente en Admin_Frontend, usada como `:companyId`.
- **Branch**: Sucursal de la Active_Company, a cualquier profundidad.
- **Payment_Method_Module**: Módulo de permisos `payment_method`.
- **Payment_Method_Clone_Module**: Módulo de permisos `payment_method_clone`.

## Requirements

### Requirement 1: Servicio y modelos de métodos de pago

**User Story:** Como desarrollador, quiero un servicio tipado para la API de métodos de pago, para que las páginas consuman la API de forma consistente.

#### Acceptance Criteria

1. THE Payment_Method_Service SHALL exponer una operación por cada ruta de `/api/payment-method` listada en la guía de la API: listar paginado, listar sin paginar, obtener uno, crear, clonar, editar, activar o desactivar y eliminar.
2. WHEN Payment_Method_Service envía una solicitud, THE Payment_Method_Service SHALL incluir el id de la Active_Company como primer segmento de la ruta tras `/payment-method`.
3. IF no existe una Active_Company, THEN THE Payment_Method_Service SHALL rechazar la operación sin enviar la solicitud al Backend_API.
4. THE Admin_Frontend SHALL definir cada interfaz y tipo de métodos de pago en un archivo propio.
5. THE Payment_Method_Service SHALL tipar las respuestas de listado con los campos `total`, `page`, `limit`, `totalPages`, `hasNextPage` y `paymentMethods`, y las de listado sin paginar con `total` y `paymentMethods`.
6. WHEN Payment_Method_Service solicita un listado, THE Payment_Method_Service SHALL enviar solo los parámetros `search`, `isActive` y `scope` que tengan valor.
7. WHEN Payment_Method_Service solicita el listado sin paginar, THE Payment_Method_Service SHALL omitir los parámetros `page` y `limit`.

### Requirement 2: Listado paginado

**User Story:** Como administrador, quiero ver los métodos de pago de mi empresa, para conocer cuáles están disponibles y su estado.

#### Acceptance Criteria

1. WHEN el usuario abre la Payment_Method_Page, THE Payment_Method_Page SHALL solicitar la primera página de métodos de la Active_Company al Backend_API.
2. THE Payment_Method_Page SHALL mostrar el nombre, el tipo (global o propio) y el Effective_State de cada Payment_Method.
3. WHEN el usuario cambia de página o de tamaño de página, THE Payment_Method_Page SHALL solicitar la página correspondiente al Backend_API.
4. WHEN el Backend_API devuelve una lista vacía, THE Payment_Method_Page SHALL mostrar un mensaje de que no hay métodos de pago registrados.
5. WHEN el usuario cambia la Active_Company, THE Payment_Method_Page SHALL recargar los métodos de la nueva empresa.
6. IF la carga de métodos falla, THEN THE Payment_Method_Page SHALL mostrar un mensaje de error de carga.
7. THE Payment_Method_Page SHALL conservar el orden recibido del Backend_API.

### Requirement 3: Búsqueda y filtros

**User Story:** Como administrador, quiero buscar y filtrar métodos de pago, para encontrar rápido el que necesito.

#### Acceptance Criteria

1. WHEN el usuario ingresa texto de búsqueda, THE Payment_Method_Page SHALL solicitar la primera página con el parámetro `search`.
2. IF el texto de búsqueda supera 100 caracteres, THEN THE Payment_Method_Page SHALL limitar la entrada a 100 caracteres.
3. WHEN el usuario elige un estado (activo o inactivo), THE Payment_Method_Page SHALL solicitar la primera página con el parámetro `isActive` correspondiente.
4. WHEN el usuario elige un alcance (global o propio), THE Payment_Method_Page SHALL solicitar la primera página con el parámetro `scope` correspondiente.
5. WHEN el usuario limpia un filtro, THE Payment_Method_Page SHALL solicitar la primera página sin el parámetro correspondiente.
6. WHILE el usuario no ha modificado los filtros, THE Payment_Method_Page SHALL solicitar los métodos sin `search`, `isActive` ni `scope`.

### Requirement 4: Crear método propio

**User Story:** Como administrador, quiero crear métodos de pago propios, para registrar los medios de cobro que usa mi empresa.

#### Acceptance Criteria

1. WHEN el usuario envía el Payment_Method_Form de creación con un nombre válido, THE Payment_Method_Page SHALL solicitar la creación al Backend_API con el cuerpo `{ "name": <nombre> }`.
2. IF el nombre está vacío, THEN THE Payment_Method_Form SHALL mostrar el mensaje "El nombre es requerido" sin enviar la solicitud.
3. IF el nombre supera 100 caracteres, THEN THE Payment_Method_Form SHALL mostrar el mensaje "El nombre no puede exceder 100 caracteres" sin enviar la solicitud.
4. THE Payment_Method_Page SHALL omitir `companyId` y `company_id` del cuerpo de toda solicitud de creación y edición.
5. WHEN el Backend_API confirma la creación, THE Payment_Method_Page SHALL cerrar el Payment_Method_Form y recargar la lista.
6. IF el Backend_API responde `409` por nombre repetido, THEN THE Payment_Method_Form SHALL mostrar el mensaje devuelto junto al campo nombre y permanecer abierto.
7. WHEN el usuario envía un nombre con espacios al inicio o al final, THE Payment_Method_Page SHALL enviar el nombre sin esos espacios.

### Requirement 5: Editar método propio

**User Story:** Como administrador, quiero editar el nombre de un método propio, para corregirlo o actualizarlo.

#### Acceptance Criteria

1. WHEN el usuario elige editar un Own_Method, THE Payment_Method_Page SHALL abrir el Payment_Method_Form con el nombre actual.
2. WHEN el usuario envía el Payment_Method_Form de edición con un nombre válido, THE Payment_Method_Page SHALL solicitar la edición con `PUT` enviando solo los campos modificados.
3. IF el usuario envía el Payment_Method_Form de edición sin cambios, THEN THE Payment_Method_Page SHALL cerrar el formulario sin enviar la solicitud.
4. WHEN el Backend_API confirma la edición, THE Payment_Method_Page SHALL cerrar el Payment_Method_Form y recargar la lista.
5. IF el Backend_API responde `409` por nombre repetido, THEN THE Payment_Method_Form SHALL mostrar el mensaje devuelto junto al campo nombre y permanecer abierto.
6. IF el Backend_API responde `404` al editar, THEN THE Payment_Method_Page SHALL mostrar el mensaje devuelto y recargar la lista.
7. THE Payment_Method_Page SHALL ocultar la acción de editar en cada Global_Method.

### Requirement 6: Activar y desactivar

**User Story:** Como administrador, quiero activar o desactivar métodos de pago, para controlar cuáles puede usar mi empresa sin eliminarlos.

#### Acceptance Criteria

1. WHEN el usuario cambia el interruptor de estado de un Payment_Method, THE Payment_Method_Page SHALL solicitar el cambio con `PATCH` a la ruta `active` enviando `{ "isActive": <valor> }`.
2. THE Payment_Method_Page SHALL aplicar el cambio de estado de un Global_Method solo mediante la ruta `PATCH`, nunca mediante `PUT`.
3. WHEN el Backend_API confirma el cambio de estado, THE Payment_Method_Page SHALL recargar la lista.
4. IF el Backend_API responde `404` al cambiar el estado, THEN THE Payment_Method_Page SHALL mostrar el mensaje devuelto y recargar la lista.
5. IF el cambio de estado falla, THEN THE Payment_Method_Page SHALL mostrar el interruptor con el Effective_State anterior.
6. WHILE una solicitud de cambio de estado de un Payment_Method está en curso, THE Payment_Method_Page SHALL deshabilitar el interruptor de ese Payment_Method.
7. WHEN el usuario desactiva un Global_Method, THE Payment_Method_Page SHALL mostrar un aviso de que el cambio aplica solo a la Active_Company.

### Requirement 7: Eliminar método propio

**User Story:** Como administrador, quiero eliminar un método de pago propio, para retirar medios de cobro que ya no se usan.

#### Acceptance Criteria

1. WHEN el usuario elige eliminar un Own_Method, THE Payment_Method_Page SHALL pedir confirmación antes de enviar la solicitud.
2. WHEN el usuario confirma la eliminación, THE Payment_Method_Page SHALL solicitar la eliminación al Backend_API.
3. WHEN el Backend_API confirma la eliminación, THE Payment_Method_Page SHALL recargar la lista.
4. IF el Backend_API responde `404` al eliminar, THEN THE Payment_Method_Page SHALL mostrar el mensaje devuelto y recargar la lista.
5. THE Payment_Method_Page SHALL ocultar la acción de eliminar en cada Global_Method.

### Requirement 8: Clonar método propio a una sucursal

**User Story:** Como administrador, quiero enviar un método propio a una sucursal, para no recrearlo manualmente en cada una.

#### Acceptance Criteria

1. WHERE el usuario tiene permiso `C` en Payment_Method_Clone_Module y la Active_Company tiene al menos una Branch, THE Payment_Method_Page SHALL mostrar la acción "Enviar a sucursal" en cada Own_Method.
2. THE Payment_Method_Page SHALL ocultar la acción "Enviar a sucursal" en cada Global_Method.
3. WHEN el usuario elige una Branch en el Payment_Method_Clone_Panel y confirma, THE Payment_Method_Page SHALL solicitar el clonado con el cuerpo `{ "targetCompanyId": <id> }`.
4. WHEN el Backend_API confirma el clonado, THE Payment_Method_Clone_Panel SHALL mostrar el nombre de la sucursal y el resultado de la operación.
5. WHEN el Backend_API confirma el clonado, THE Payment_Method_Clone_Panel SHALL informar que la copia conserva el mismo estado que el original y que un método con el mismo nombre en la sucursal se reutiliza sin modificarse.
6. IF el Backend_API responde `409` porque la empresa destino no es una sucursal de la empresa propietaria, THEN THE Payment_Method_Clone_Panel SHALL mostrar el mensaje devuelto.
7. IF el Backend_API responde `404` al clonar, THEN THE Payment_Method_Page SHALL informar que el método ya no existe y recargar la lista.
8. THE Payment_Method_Clone_Panel SHALL permitir elegir una sola Branch por solicitud de clonado.

### Requirement 9: Control de acceso por permisos

**User Story:** Como administrador, quiero que la interfaz muestre solo las acciones que mi rol permite, para evitar acciones que el servidor rechazaría.

#### Acceptance Criteria

1. THE Admin_Frontend SHALL registrar la ruta de Payment_Method_Page protegida por el guard de permisos con el id de módulo `payment_method`.
2. WHERE el usuario no tiene permiso `R` en Payment_Method_Module, THE Admin_Frontend SHALL impedir el acceso a la Payment_Method_Page.
3. WHERE el usuario tiene permiso `C` en Payment_Method_Module, THE Payment_Method_Page SHALL mostrar la acción de crear.
4. WHERE el usuario tiene permiso `U` en Payment_Method_Module, THE Payment_Method_Page SHALL mostrar la acción de editar en cada Own_Method y el interruptor de estado en cada Payment_Method.
5. WHERE el usuario tiene permiso `D` en Payment_Method_Module, THE Payment_Method_Page SHALL mostrar la acción de eliminar en cada Own_Method.
6. WHERE el usuario no tiene permiso `U` en Payment_Method_Module, THE Payment_Method_Page SHALL mostrar el estado de cada Payment_Method sin interruptor.
7. THE Admin_Frontend SHALL mostrar en el menú lateral la entrada de métodos de pago solo cuando el usuario tiene permiso `R` en Payment_Method_Module.

### Requirement 10: Manejo de errores

**User Story:** Como administrador, quiero recibir mensajes claros cuando una operación falla, para saber qué corregir.

#### Acceptance Criteria

1. IF el Backend_API responde `400` con un arreglo de errores de validación, THEN THE Payment_Method_Page SHALL mostrar el primer `msg` del arreglo.
2. IF el Backend_API responde `400` con un `msg` por falta de permiso o de acceso a la empresa, THEN THE Payment_Method_Page SHALL mostrar ese `msg`.
3. IF el Backend_API responde `403` por intento de modificar, eliminar o clonar un Global_Method, THEN THE Payment_Method_Page SHALL mostrar el mensaje devuelto y recargar la lista.
4. IF el Backend_API responde `500`, THEN THE Payment_Method_Page SHALL mostrar el mensaje devuelto o, si no existe, un mensaje genérico de error.
5. IF una solicitud de mutación falla, THEN THE Payment_Method_Page SHALL conservar los datos de la lista visible hasta la siguiente recarga.
6. WHILE una solicitud de creación, edición o clonado está en curso, THE Payment_Method_Page SHALL deshabilitar el botón de envío correspondiente.

### Requirement 11: Selector de métodos activos

**User Story:** Como desarrollador de pantallas de cobro, quiero obtener todos los métodos activos sin paginar, para poblar selectores sin lógica de paginación.

#### Acceptance Criteria

1. WHEN una pantalla solicita los métodos activos, THE Payment_Method_Service SHALL ejecutar el listado sin paginar con `isActive` igual a `true`.
2. THE Payment_Method_Service SHALL devolver la lista completa de `paymentMethods` recibida sin aplicar paginación local.
