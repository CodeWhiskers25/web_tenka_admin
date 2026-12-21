# Requirements Document

## Introduction

Esta funcionalidad agrega al panel administrativo Tenka Admin la gestión de modificadores de producto. Un modificador es un grupo de opciones (por ejemplo "Salsas") que se asigna a un producto vendible. Cada opción es un producto de la categoría de sistema "Modificadores", y su costo adicional se toma del menú donde se vende.

El alcance cubre: gestión de grupos y opciones, asignación de grupos a productos con límites de selección, protección de la categoría de sistema, visualización de modificadores en productos y en ítems de menú con precio adicional, validación de selección con cálculo de precio, y control de visibilidad por permisos. La API de backend ya existe bajo `/api/modifier`.

## Glossary

- **Admin_Frontend**: Aplicación Angular Tenka Admin.
- **Modifier_Service**: Servicio Angular de Admin_Frontend que consume las rutas de `/api/modifier`.
- **Modifier_Group_Page**: Página de Admin_Frontend para gestionar grupos de modificadores y sus opciones.
- **Product_Modifier_Panel**: Sección del formulario de producto de Admin_Frontend donde se asignan grupos a un producto.
- **Category_Page**: Página de categorías de Admin_Frontend.
- **Product_Page**: Página de productos de Admin_Frontend.
- **Menu_Items_Page**: Página de ítems de un menú de Admin_Frontend.
- **Selection_Validator**: Componente de Admin_Frontend que valida una selección de opciones para un ítem de menú.
- **Permission_Service**: Servicio de Admin_Frontend que consulta los permisos del usuario por módulo y acción (`C`, `R`, `U`, `D`).
- **Backend_API**: API REST que expone las rutas de modificadores, categorías, productos y menús.
- **Modifier_Group**: Conjunto nombrado de opciones propio de una empresa.
- **Modifier_Option**: Producto de la categoría Modificadores agregado a un Modifier_Group.
- **Assignment**: Vínculo entre un producto y un Modifier_Group, con `minSelection` y `maxSelection`.
- **System_Category**: Categoría con `isSystem` igual a `true`, llamada Modificadores.
- **Extra_Price**: Precio adicional de una Modifier_Option en un menú, devuelto como `extraPrice`.
- **Active_Company**: Empresa seleccionada actualmente en Admin_Frontend, usada como `:companyId`.

## Requirements

### Requirement 1: Servicio y modelos de modificadores

**User Story:** Como desarrollador, quiero un servicio tipado para la API de modificadores, para que las páginas consuman la API de forma consistente.

#### Acceptance Criteria

1. THE Modifier_Service SHALL exponer una operación por cada ruta de `/api/modifier` listada en el resumen de rutas de la API.
2. WHEN Modifier_Service envía una solicitud, THE Modifier_Service SHALL incluir el id de la Active_Company como primer segmento de la ruta.
3. IF no existe una Active_Company, THEN THE Modifier_Service SHALL rechazar la operación sin enviar la solicitud al Backend_API.
4. THE Admin_Frontend SHALL definir cada interfaz y tipo de modificadores en un archivo propio.
5. THE Modifier_Service SHALL devolver las respuestas con los campos `assignmentId`, `groupId`, `groupName`, `minSelection`, `maxSelection`, `isRequired` y `options` tipados.

### Requirement 2: Listado de grupos

**User Story:** Como administrador, quiero ver los grupos de modificadores de mi empresa, para conocer sus opciones y estado.

#### Acceptance Criteria

1. WHEN el usuario abre la Modifier_Group_Page, THE Modifier_Group_Page SHALL solicitar los grupos de la Active_Company al Backend_API.
2. THE Modifier_Group_Page SHALL mostrar el nombre, el estado activo y las opciones de cada Modifier_Group.
3. WHEN el Backend_API devuelve una lista vacía, THE Modifier_Group_Page SHALL mostrar un mensaje de que no hay grupos registrados.
4. WHEN el usuario cambia la Active_Company, THE Modifier_Group_Page SHALL recargar los grupos de la nueva empresa.
5. IF la carga de grupos falla, THEN THE Modifier_Group_Page SHALL mostrar un mensaje de error de carga.

### Requirement 3: Crear y editar grupos

**User Story:** Como administrador, quiero crear y editar grupos de modificadores, para organizar las opciones de mis productos.

#### Acceptance Criteria

1. WHEN el usuario envía el formulario de creación con un nombre válido, THE Modifier_Group_Page SHALL solicitar la creación del grupo al Backend_API.
2. IF el nombre está vacío, THEN THE Modifier_Group_Page SHALL mostrar el mensaje "El nombre es requerido" sin enviar la solicitud.
3. IF el nombre supera 100 caracteres, THEN THE Modifier_Group_Page SHALL mostrar el mensaje "El nombre no puede exceder 100 caracteres" sin enviar la solicitud.
4. WHEN el Backend_API confirma la creación o edición de un grupo, THE Modifier_Group_Page SHALL cerrar el formulario y recargar la lista.
5. WHEN el usuario envía el formulario de edición con un cambio en el nombre o en el estado activo, THE Modifier_Group_Page SHALL solicitar la edición del grupo al Backend_API.
6. IF el Backend_API responde `409` por nombre duplicado, THEN THE Modifier_Group_Page SHALL mostrar el mensaje "Ya existe un grupo de modificadores con ese nombre" junto al campo nombre.
7. IF el Backend_API responde `404` al editar un grupo, THEN THE Modifier_Group_Page SHALL mostrar el mensaje devuelto y recargar la lista.

### Requirement 4: Eliminar grupos

**User Story:** Como administrador, quiero eliminar un grupo de modificadores, para retirar grupos que ya no se usan.

#### Acceptance Criteria

1. WHEN el usuario elige eliminar un grupo, THE Modifier_Group_Page SHALL pedir confirmación indicando que se eliminarán sus opciones y sus asignaciones a productos.
2. WHEN el usuario confirma la eliminación, THE Modifier_Group_Page SHALL solicitar la eliminación del grupo al Backend_API.
3. WHEN el Backend_API confirma la eliminación, THE Modifier_Group_Page SHALL recargar la lista de grupos.
4. IF el Backend_API responde `404` al eliminar un grupo, THEN THE Modifier_Group_Page SHALL mostrar el mensaje devuelto y recargar la lista.

### Requirement 5: Gestión de opciones de un grupo

**User Story:** Como administrador, quiero agregar, activar, desactivar y quitar opciones de un grupo, para definir qué puede elegir el cliente.

#### Acceptance Criteria

1. WHEN el usuario abre el selector de producto para agregar una opción, THE Modifier_Group_Page SHALL listar los productos activos de la System_Category de la Active_Company.
2. WHEN el usuario elige un producto y confirma, THE Modifier_Group_Page SHALL solicitar al Backend_API agregar el producto como Modifier_Option del grupo.
3. IF el Backend_API responde `409` al agregar una opción, THEN THE Modifier_Group_Page SHALL mostrar el mensaje "El producto ya es una opción del grupo".
4. IF el Backend_API responde `422` al agregar una opción, THEN THE Modifier_Group_Page SHALL mostrar el mensaje "El producto debe pertenecer a la categoría Modificadores".
5. IF el Backend_API responde `404` al agregar una opción, THEN THE Modifier_Group_Page SHALL mostrar el mensaje devuelto y recargar el grupo.
6. WHEN el usuario alterna el estado de una Modifier_Option, THE Modifier_Group_Page SHALL solicitar al Backend_API la edición de `isActive` de la opción.
7. WHEN el usuario confirma quitar una Modifier_Option, THE Modifier_Group_Page SHALL solicitar al Backend_API su eliminación.
8. WHEN el Backend_API confirma agregar, editar o quitar una opción, THE Modifier_Group_Page SHALL actualizar las opciones del grupo mostradas.

### Requirement 6: Asignación de grupos a productos

**User Story:** Como administrador, quiero asignar grupos de modificadores a un producto con límites de selección, para definir cuántas opciones puede elegir el cliente.

#### Acceptance Criteria

1. WHEN el usuario abre un producto en edición, THE Product_Modifier_Panel SHALL solicitar y mostrar las asignaciones del producto.
2. THE Product_Modifier_Panel SHALL mostrar, por cada Assignment, el nombre del grupo, `minSelection`, `maxSelection`, si es obligatorio y sus opciones.
3. WHEN el usuario envía una nueva asignación con grupo, `minSelection` y `maxSelection` válidos, THE Product_Modifier_Panel SHALL solicitar al Backend_API la creación de la Assignment.
4. IF `minSelection` es menor que 0 o no es entero, THEN THE Product_Modifier_Panel SHALL mostrar un error de validación sin enviar la solicitud.
5. IF `maxSelection` es menor que 1, no es entero o es menor que `minSelection`, THEN THE Product_Modifier_Panel SHALL mostrar un error de validación sin enviar la solicitud.
6. IF `minSelection` supera la cantidad de opciones activas del grupo elegido, THEN THE Product_Modifier_Panel SHALL mostrar un error de validación sin enviar la solicitud.
7. WHEN el usuario edita los límites de una Assignment con valores válidos, THE Product_Modifier_Panel SHALL solicitar al Backend_API la actualización de la Assignment.
8. WHEN el usuario confirma quitar una Assignment, THE Product_Modifier_Panel SHALL solicitar al Backend_API su eliminación sin eliminar el grupo.
9. IF el Backend_API responde `409` al asignar, THEN THE Product_Modifier_Panel SHALL mostrar el mensaje "El grupo ya está asignado al producto".
10. IF el Backend_API responde `400` con "Los límites de selección del grupo no son válidos", THEN THE Product_Modifier_Panel SHALL mostrar ese mensaje en el formulario de límites.
11. WHEN el Backend_API confirma crear, editar o quitar una Assignment, THE Product_Modifier_Panel SHALL actualizar las asignaciones mostradas.
12. WHILE `minSelection` de una Assignment es mayor que 0, THE Product_Modifier_Panel SHALL indicar que el grupo es obligatorio.
13. WHERE un producto pertenece a la System_Category, THE Product_Modifier_Panel SHALL ocultarse para ese producto.

### Requirement 7: Protección de la categoría de sistema

**User Story:** Como administrador, quiero que la categoría Modificadores no pueda alterarse, para no romper los grupos que dependen de ella.

#### Acceptance Criteria

1. THE Admin_Frontend SHALL incluir el campo `isSystem` en el modelo de categoría.
2. WHILE una categoría tiene `isSystem` igual a `true`, THE Category_Page SHALL deshabilitar las acciones de renombrar, desactivar y eliminar para esa categoría.
3. WHILE una categoría tiene `isSystem` igual a `true`, THE Category_Page SHALL mostrar una indicación visual de categoría de sistema.
4. IF el Backend_API responde `409` al alterar una categoría, THEN THE Category_Page SHALL mostrar el mensaje devuelto.
5. IF el Backend_API responde `409` al guardar un producto con otro `categoryId` por ser opción activa, THEN THE Product_Page SHALL mostrar el mensaje devuelto en el formulario sin cerrarlo.

### Requirement 8: Modificadores en el listado de productos

**User Story:** Como administrador, quiero ver los modificadores de cada producto en el listado, para revisar su configuración sin abrir cada uno.

#### Acceptance Criteria

1. THE Admin_Frontend SHALL incluir el campo `modifiers` en el modelo de producto.
2. WHEN el Backend_API devuelve un producto sin el campo `modifiers`, THE Admin_Frontend SHALL tratar el campo como una lista vacía.
3. WHEN un producto tiene asignaciones, THE Product_Page SHALL mostrar el nombre de cada grupo asignado con sus límites.
4. WHEN un producto no tiene asignaciones, THE Product_Page SHALL omitir la sección de modificadores para ese producto.

### Requirement 9: Modificadores y precio adicional en ítems de menú

**User Story:** Como administrador, quiero ver las opciones con su precio adicional en cada ítem de menú, para revisar cuánto cuesta cada extra en ese menú.

#### Acceptance Criteria

1. THE Admin_Frontend SHALL incluir el campo `modifiers` con `extraPrice` por opción en el modelo de ítem de menú.
2. WHEN un ítem de menú tiene modificadores, THE Menu_Items_Page SHALL mostrar cada grupo, sus límites y sus opciones con Extra_Price.
3. THE Menu_Items_Page SHALL mostrar cada Extra_Price con dos decimales.
4. WHEN una opción no aparece en `options` de un ítem de menú, THE Menu_Items_Page SHALL omitirla en ese ítem.
5. WHEN un ítem de menú no tiene modificadores, THE Menu_Items_Page SHALL omitir la sección de modificadores para ese ítem.

### Requirement 10: Validación de selección y cálculo de precio

**User Story:** Como administrador, quiero validar una selección de opciones para un ítem de menú y ver el precio final, para comprobar la configuración antes de que se use en venta.

#### Acceptance Criteria

1. WHEN el usuario elige opciones para un ítem de menú y solicita validar, THE Selection_Validator SHALL enviar al Backend_API los ids de opción (`options[].id`) y no los ids de producto.
2. WHEN el Backend_API responde `200`, THE Selection_Validator SHALL mostrar `basePrice`, `extrasTotal` y `finalPrice` con dos decimales.
3. WHEN el Backend_API responde `200`, THE Selection_Validator SHALL mostrar cada opción elegida con su grupo y su Extra_Price.
4. WHEN el usuario elige opciones, THE Selection_Validator SHALL comprobar en el cliente `minSelection` y `maxSelection` de cada grupo antes de enviar la solicitud.
5. IF la selección del cliente incumple `minSelection` o `maxSelection` de un grupo, THEN THE Selection_Validator SHALL mostrar el error junto a ese grupo sin enviar la solicitud.
6. IF el Backend_API responde `422`, THEN THE Selection_Validator SHALL mostrar el mensaje devuelto en un área de error general de la selección.
7. IF el Backend_API responde `404`, THEN THE Selection_Validator SHALL mostrar el mensaje devuelto y cerrar la selección.
8. THE Selection_Validator SHALL enviar `optionIds` como un arreglo vacío cuando el usuario no elige opciones.

### Requirement 11: Permisos

**User Story:** Como administrador de la empresa, quiero que cada acción de modificadores respete los permisos del usuario, para que solo vea y use lo que tiene autorizado.

#### Acceptance Criteria

1. WHERE el usuario no tiene el permiso `R` de `modifier_group`, THE Admin_Frontend SHALL omitir el acceso de navegación a la Modifier_Group_Page.
2. WHILE el usuario no tiene el permiso `C` de `modifier_group`, THE Modifier_Group_Page SHALL ocultar la acción de crear grupo.
3. WHILE el usuario no tiene el permiso `U` de `modifier_group`, THE Modifier_Group_Page SHALL ocultar la acción de editar grupo.
4. WHILE el usuario no tiene el permiso `D` de `modifier_group`, THE Modifier_Group_Page SHALL ocultar la acción de eliminar grupo.
5. WHILE el usuario no tiene el permiso `C`, `U` o `D` de `modifier_option`, THE Modifier_Group_Page SHALL ocultar respectivamente las acciones de agregar, activar o desactivar, y quitar opción.
6. WHILE el usuario no tiene el permiso `R` de `product_modifier`, THE Product_Modifier_Panel SHALL ocultarse.
7. WHILE el usuario no tiene el permiso `C`, `U` o `D` de `product_modifier`, THE Product_Modifier_Panel SHALL ocultar respectivamente las acciones de asignar, editar límites y quitar asignación.
8. WHILE el usuario no tiene el permiso `R` de `modifier_selection`, THE Menu_Items_Page SHALL ocultar la acción de validar selección.
9. IF el Backend_API responde `400` con "No tiene permisos para realizar esta acción", THEN THE Admin_Frontend SHALL mostrar ese mensaje al usuario.

### Requirement 12: Manejo de errores comunes

**User Story:** Como administrador, quiero recibir mensajes claros cuando una operación falla, para saber cómo corregirla.

#### Acceptance Criteria

1. IF el Backend_API responde `400` con un arreglo de mensajes, THEN THE Admin_Frontend SHALL mostrar cada mensaje del arreglo en el formulario que originó la solicitud.
2. IF el Backend_API responde `500`, THEN THE Admin_Frontend SHALL mostrar el mensaje "Error interno del servidor".
3. IF el Backend_API responde `401`, THEN THE Admin_Frontend SHALL aplicar el flujo existente de sesión inválida.
4. WHILE una solicitud de escritura de modificadores está en curso, THE Admin_Frontend SHALL deshabilitar el botón de envío del formulario correspondiente.

### Requirement 13: Clonación de productos con modificadores

**User Story:** Como administrador, quiero que al clonar un producto a una sucursal se informe que sus modificadores también se clonan, para saber qué falta configurar en el menú de la sucursal.

#### Acceptance Criteria

1. WHEN el usuario abre el panel de clonado de un producto con modificadores, THE Admin_Frontend SHALL indicar que los grupos, las opciones activas y las asignaciones también se clonan.
2. WHEN el usuario abre el panel de clonado de un producto con modificadores, THE Admin_Frontend SHALL indicar que los precios no se copian y que las opciones deben agregarse como ítems del menú de la sucursal.
3. WHEN el Backend_API confirma el clonado de un producto, THE Admin_Frontend SHALL mostrar el resultado con el flujo existente de clonado de catálogo.
