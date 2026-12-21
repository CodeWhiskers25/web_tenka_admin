# Casos de prueba manuales: modificadores de producto

Spec de origen: `.kiro/specs/product-modifiers`.

## Preparación

| Elemento | Necesidad |
| --- | --- |
| Empresa | Una empresa activa con la API `/api/modifier` disponible. |
| Categoría de sistema | Una categoría "Modificadores" con `isSystem = true`. |
| Productos opción | Al menos 4 productos activos en la categoría Modificadores (por ejemplo Mayonesa, Cátsup, Picante, Queso extra). |
| Producto vendible | Al menos 2 productos en otra categoría (por ejemplo Hamburguesa, Papas). |
| Menú | Un menú con ítems de los productos vendibles y de los productos opción (estos últimos con precio). |
| Usuario A | Permisos completos (C, R, U, D) en `modifier_group`, `modifier_option`, `product_modifier`, `modifier_selection`. |
| Usuario B | Solo R en esos cuatro módulos. |
| Usuario C | Sin R en `modifier_group`, sin R en `product_modifier`, sin R en `modifier_selection`. |
| Usuario D | C, U y D por separado en `modifier_option` y `product_modifier` (un usuario por permiso). |

Comandos:

```bash
npm start
npm test
npm run build
```

Las pruebas automáticas cubren la lógica. Esta lista valida el comportamiento en el navegador contra la API real.

## 1. Navegación y permisos de grupos (Req. 11.1 a 11.4)

| ID | Pasos | Resultado esperado |
| --- | --- | --- |
| TC-1.1 | Entrar con Usuario A. Abrir el menú lateral, grupo Producto. | Aparece "Modificadores" y abre `/admin/modifier`. |
| TC-1.2 | Entrar con Usuario C. | No aparece la entrada "Modificadores" en el menú. |
| TC-1.3 | Entrar con Usuario B y abrir `/admin/modifier`. | Se ve la lista, sin botón "Nuevo grupo" ni acciones de editar y eliminar. |
| TC-1.4 | Entrar con un usuario que tenga solo C en `modifier_group`. | Se ve "Nuevo grupo", sin editar ni eliminar. |
| TC-1.5 | Repetir con un usuario con solo U y otro con solo D. | Solo aparece la acción correspondiente. |

## 2. Listado de grupos (Req. 2)

| ID | Pasos | Resultado esperado |
| --- | --- | --- |
| TC-2.1 | Abrir Modificadores con empresa que tiene grupos. | Cada grupo muestra nombre, estado activo y sus opciones. |
| TC-2.2 | Abrir con una empresa sin grupos. | Mensaje de que no hay grupos registrados. |
| TC-2.3 | Cambiar la empresa activa estando en la página. | La lista se recarga con los grupos de la nueva empresa. |
| TC-2.4 | Bloquear la petición de grupos (DevTools, Block request URL) y recargar. | Mensaje de error de carga. |
| TC-2.5 | Revisar en DevTools la URL de la petición. | Empieza con `/modifier/{idEmpresa}`. |

## 3. Crear y editar grupos (Req. 3)

| ID | Pasos | Resultado esperado |
| --- | --- | --- |
| TC-3.1 | "Nuevo grupo", nombre "Salsas", guardar. | El formulario se cierra y "Salsas" aparece en la lista. |
| TC-3.2 | "Nuevo grupo", nombre vacío, guardar. | Mensaje "El nombre es requerido". No se envía petición. |
| TC-3.3 | Nombre de 101 caracteres, guardar. | Mensaje "El nombre no puede exceder 100 caracteres". No se envía petición. |
| TC-3.4 | Nombre de exactamente 100 caracteres. | Se crea el grupo. |
| TC-3.5 | Nombre solo con espacios. | Mensaje "El nombre es requerido". |
| TC-3.6 | Crear otro grupo llamado "Salsas". | Mensaje "Ya existe un grupo de modificadores con ese nombre" junto al campo. El formulario sigue abierto. |
| TC-3.7 | Editar "Salsas" a "Salsas caseras". | Se cierra el formulario y la lista muestra el nuevo nombre. |
| TC-3.8 | Editar el estado activo del grupo. | La lista refleja el nuevo estado. |
| TC-3.9 | Abrir el formulario de edición, borrar el grupo desde otra pestaña, guardar. | Se muestra el mensaje del servidor (404) y la lista se recarga. |
| TC-3.10 | Durante el guardado (red lenta). | El botón de enviar está deshabilitado y no permite doble envío. |

## 4. Eliminar grupos (Req. 4)

| ID | Pasos | Resultado esperado |
| --- | --- | --- |
| TC-4.1 | Pulsar eliminar en un grupo. | Aparece confirmación que indica que se eliminan sus opciones y sus asignaciones a productos. |
| TC-4.2 | Cancelar. | No se elimina nada. |
| TC-4.3 | Confirmar. | El grupo desaparece de la lista. |
| TC-4.4 | Eliminar un grupo asignado a un producto y abrir ese producto. | La asignación ya no aparece. |
| TC-4.5 | Eliminar un grupo ya borrado desde otra pestaña. | Mensaje del servidor (404) y la lista se recarga. |

## 5. Opciones de un grupo (Req. 5, 11.5)

| ID | Pasos | Resultado esperado |
| --- | --- | --- |
| TC-5.1 | En un grupo, pulsar "Agregar opción". | El selector lista solo productos activos de la categoría Modificadores. |
| TC-5.2 | Verificar que un producto inactivo de esa categoría no aparece. | No aparece. |
| TC-5.3 | Elegir "Mayonesa" y confirmar. | La opción aparece en el grupo. |
| TC-5.4 | Agregar de nuevo "Mayonesa". | Mensaje "El producto ya es una opción del grupo". |
| TC-5.5 | Forzar un producto de otra categoría (por ejemplo con DevTools reenviando la petición). | Mensaje "El producto debe pertenecer a la categoría Modificadores". |
| TC-5.6 | Con el grupo borrado en otra pestaña, agregar una opción. | Mensaje del servidor y recarga de la lista. |
| TC-5.7 | Alternar el interruptor de una opción. | Cambia el estado. Al recargar la página se mantiene. |
| TC-5.8 | Quitar una opción y cancelar la confirmación. | La opción sigue en el grupo. |
| TC-5.9 | Quitar una opción y confirmar. | La opción desaparece. El producto sigue existiendo en Productos. |
| TC-5.10 | Entrar con un usuario sin C, otro sin U y otro sin D en `modifier_option`. | Se oculta respectivamente agregar, el interruptor y quitar. |
| TC-5.11 | Los permisos de `modifier_group` no deben habilitar acciones de opciones. | Con permiso en grupo pero sin permiso en opción, las acciones de opción siguen ocultas. |

## 6. Asignar grupos a productos (Req. 6, 11.6, 11.7)

Abrir Productos y editar un producto vendible (por ejemplo Hamburguesa).

| ID | Pasos | Resultado esperado |
| --- | --- | --- |
| TC-6.1 | Abrir el producto en edición con Usuario A. | Aparece el panel de modificadores con las asignaciones existentes. |
| TC-6.2 | Revisar una asignación. | Muestra nombre del grupo, mínimo, máximo, obligatorio u opcional, y opciones. |
| TC-6.3 | Crear un producto nuevo (modo creación). | El panel de modificadores no aparece. |
| TC-6.4 | Asignar "Salsas" con mínimo 0 y máximo 2. | Se crea y aparece como opcional. |
| TC-6.5 | Asignar otro grupo con mínimo 1 y máximo 1. | Se crea y aparece como obligatorio. |
| TC-6.6 | Mínimo -1. | Error de validación. No se envía petición. |
| TC-6.7 | Mínimo 1,5. | Error de validación. No se envía petición. |
| TC-6.8 | Máximo 0. | Error de validación. No se envía petición. |
| TC-6.9 | Máximo menor que mínimo (mín 3, máx 2). | Error de validación. No se envía petición. |
| TC-6.10 | Mínimo mayor que las opciones activas del grupo (grupo con 2 activas, mín 3). | Error de validación. No se envía petición. |
| TC-6.11 | Campo de mínimo o máximo vacío. | Error de validación. |
| TC-6.12 | Asignar un grupo ya asignado al producto. | El selector no lo ofrece. Si se fuerza, mensaje "El grupo ya está asignado al producto". |
| TC-6.13 | Editar los límites de una asignación con valores válidos. | Se guardan y la lista se actualiza. |
| TC-6.14 | Editar con límites que el servidor rechaza (400). | El mensaje "Los límites de selección del grupo no son válidos" aparece en el formulario de límites. |
| TC-6.15 | Quitar una asignación, cancelar. | No cambia nada. |
| TC-6.16 | Quitar una asignación, confirmar. | La asignación desaparece. El grupo sigue en la página de Modificadores. |
| TC-6.17 | Editar un producto de la categoría Modificadores. | El panel de modificadores no aparece. |
| TC-6.18 | Entrar con un usuario sin R en `product_modifier`. | El panel no aparece. |
| TC-6.19 | Entrar con usuarios con solo C, solo U y solo D en `product_modifier`. | Solo se muestra respectivamente asignar, editar límites y quitar. |
| TC-6.20 | Guardar con red lenta. | El botón de envío está deshabilitado durante la solicitud. |

## 7. Categoría de sistema (Req. 7)

| ID | Pasos | Resultado esperado |
| --- | --- | --- |
| TC-7.1 | Abrir Categorías. | La categoría Modificadores muestra la insignia "Sistema". |
| TC-7.2 | Pulsar editar, activar o desactivar y eliminar en esa fila. | Las acciones están deshabilitadas, no abren modal ni envían petición. |
| TC-7.3 | Forzar desde DevTools una edición o eliminación de esa categoría. | Se muestra el mensaje 409 devuelto por el servidor. |
| TC-7.4 | Revisar otras categorías. | Sin insignia y con acciones habilitadas. |
| TC-7.5 | Editar un producto que es opción activa de un grupo y cambiarle la categoría. | El formulario muestra el mensaje 409 del servidor y permanece abierto. |
| TC-7.6 | Quitar la opción del grupo y repetir el cambio de categoría. | El cambio se guarda. |

## 8. Modificadores en el listado de productos (Req. 8)

| ID | Pasos | Resultado esperado |
| --- | --- | --- |
| TC-8.1 | En Productos, expandir la fila de un producto con asignaciones. | Se ven los grupos con sus límites y opciones. |
| TC-8.2 | Expandir un producto sin asignaciones. | No aparece sección de modificadores. |
| TC-8.3 | Simular una respuesta de producto sin el campo `modifiers`. | La página no falla y no muestra sección de modificadores. |

## 9. Modificadores y precio extra en ítems de menú (Req. 9)

Abrir Menús, entrar a un menú y a sus ítems.

| ID | Pasos | Resultado esperado |
| --- | --- | --- |
| TC-9.1 | Expandir la fila de un ítem con modificadores. | Se ven grupos, límites y opciones con su precio adicional. |
| TC-9.2 | Revisar los precios. | Siempre con dos decimales (por ejemplo 1.50, 2.00). |
| TC-9.3 | Una opción del grupo que no está como ítem del menú. | No aparece en ese ítem. |
| TC-9.4 | Ítem sin modificadores. | La fila expandida no muestra sección de modificadores. |

## 10. Validación de selección (Req. 10, 11.8)

Sobre un ítem con un grupo obligatorio (mín 1, máx 1) y uno opcional (mín 0, máx 2).

| ID | Pasos | Resultado esperado |
| --- | --- | --- |
| TC-10.1 | Expandir el ítem con Usuario A. | Aparece "Validar selección". |
| TC-10.2 | Entrar con un usuario sin R en `modifier_selection`. | El botón no aparece. |
| TC-10.3 | Elegir una opción del grupo obligatorio y validar. | Se muestra precio base, total de extras y precio final con dos decimales. |
| TC-10.4 | Revisar el desglose. | Cada opción elegida con su grupo y su precio extra. |
| TC-10.5 | Revisar la petición en DevTools. | `optionIds` contiene los ids de opción, no los de producto. |
| TC-10.6 | No elegir nada en el grupo obligatorio y validar. | Error junto a ese grupo. No se envía petición. |
| TC-10.7 | Elegir 3 opciones en un grupo con máximo 2. | Error junto a ese grupo. No se envía petición. |
| TC-10.8 | Ítem con solo grupos opcionales, no elegir nada y validar. | Se envía `optionIds: []` y se muestra el resumen con extras 0.00. |
| TC-10.9 | Provocar un 422 (opción desactivada tras abrir el panel). | El mensaje del servidor aparece en el área de error general. El panel sigue abierto. |
| TC-10.10 | Provocar un 404 (ítem borrado en otra pestaña). | Se muestra el mensaje del servidor y el panel se cierra. |
| TC-10.11 | Comprobar la suma: base 20.00 más extras 1.50 y 2.00. | Extras 3.50 y final 23.50. |

## 11. Errores comunes (Req. 11.9, 12)

| ID | Pasos | Resultado esperado |
| --- | --- | --- |
| TC-11.1 | Usar un usuario sin permiso en el servidor y ejecutar una acción de modificadores. | Se muestra "No tiene permisos para realizar esta acción". |
| TC-11.2 | Provocar un 400 con varios mensajes. | Se muestran todos los mensajes en el formulario que originó la solicitud. |
| TC-11.3 | Provocar un 500. | Se muestra "Error interno del servidor". |
| TC-11.4 | Invalidar el token y ejecutar una acción. | Se aplica el flujo existente de sesión inválida. |
| TC-11.5 | Observar que no aparezcan dos avisos para el mismo error. | Solo un mensaje por error. |
| TC-11.6 | Sin empresa activa, abrir Modificadores. | No se envían peticiones a la API de modificadores. |

## 12. Clonado de productos con modificadores (Req. 13)

| ID | Pasos | Resultado esperado |
| --- | --- | --- |
| TC-12.1 | Abrir el clonado de un producto con modificadores. | Aviso: se clonan grupos, opciones activas y asignaciones. |
| TC-12.2 | Revisar el mismo aviso. | Indica que los precios no se copian y que las opciones deben agregarse como ítems del menú de la sucursal. |
| TC-12.3 | Abrir el clonado de un producto sin modificadores. | No aparece el aviso. |
| TC-12.4 | Abrir el clonado de una categoría o de un menú. | No aparece el aviso. |
| TC-12.5 | Confirmar el clonado a una sucursal. | Se muestra el resultado con el flujo existente de clonado. |
| TC-12.6 | Entrar a la sucursal y abrir el producto clonado. | Tiene los grupos, opciones activas y asignaciones, sin precios en el menú. |

## 13. Regresión

| ID | Pasos | Resultado esperado |
| --- | --- | --- |
| TC-13.1 | Crear, editar y eliminar una categoría normal. | Funciona igual que antes. |
| TC-13.2 | Crear y editar un producto normal sin modificadores. | Funciona igual que antes. |
| TC-13.3 | Gestión de empleados: activar e inactivar desde la tabla. | Funciona (se agregó `toggleActive` al spec de empleados). |
| TC-13.4 | Ejecutar `npm test` y `npm run build`. | Sin fallos. |

## Puntos a confirmar con el backend

| Punto | Qué verificar |
| --- | --- |
| `isActive` en opciones | Que las opciones devuelvan `isActive`. El interruptor depende de él. |
| Tipos de respuesta | Que las respuestas de `ModifierService` coincidan con las reales de la API. |
