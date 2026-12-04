# Casos de prueba manuales: clonado de catálogo a sucursales

Spec de origen: `.kiro/specs/catalog-clone-to-branches`.

## Preparación

| Elemento | Necesidad |
| --- | --- |
| Empresa matriz | Una empresa con al menos 2 sucursales (`parentId` = matriz). |
| Empresa sin sucursales | Una empresa con 0 sucursales. |
| Sucursal | Una sucursal como empresa activa, para probar el listado propio. |
| Catálogo en la matriz | Categorías (con productos activos e inactivos), productos (con y sin imagen, con componentes activos e inactivos) y menús (con categorías de menú e ítems). |
| Usuario A | Permiso C en `category_clone`, `product_clone`, `menu_clone` y permiso U en `category`, `product`, `menu`. |
| Usuario B | Permisos completos en `category`, `product`, `menu`, sin ningún `*_clone`. |
| Usuario C | Permiso C en los `*_clone`, sin permiso U en `category`, `product`, `menu`. |

Comandos:

```bash
npm start
npm test
npm run build
```

Las pruebas automáticas cubren la lógica. Esta lista valida el comportamiento en el navegador contra la API real.

## 1. Listados por empresa (Req. 2)

| ID | Pasos | Resultado esperado |
| --- | --- | --- |
| TC-1.1 | Abrir Categorías, Productos y Menús con la matriz activa. | Cada lista muestra solo elementos de la matriz. |
| TC-1.2 | Cambiar la empresa activa a una sucursal. | Las listas se recargan y muestran solo elementos propios de la sucursal. No quedan filas de la matriz. |
| TC-1.3 | Cambiar de empresa varias veces seguidas y rápido (red lenta en DevTools). | Al final se ve únicamente la lista de la última empresa elegida. |
| TC-1.4 | Bloquear la petición de la lista (DevTools, Block request URL) y recargar. | Mensaje en español de que no se pudo cargar la lista y lista vacía. |

## 2. Indicador "Clonado" (Req. 3)

| ID | Pasos | Resultado esperado |
| --- | --- | --- |
| TC-2.1 | Abrir la lista de una sucursal que ya tenga copias. | Las filas con `clonedFromId` muestran una sola etiqueta "Clonado". |
| TC-2.2 | Revisar filas de elementos propios (no clonados). | No tienen etiqueta "Clonado". |
| TC-2.3 | Clonar un elemento y cambiar a la sucursal destino. | La nueva fila muestra "Clonado". Las demás filas conservan su estado. |

## 3. Permisos de clonado (Req. 4)

| ID | Pasos | Resultado esperado |
| --- | --- | --- |
| TC-3.1 | Ir a Roles y permisos y abrir la asignación de un rol. | Aparecen `category_clone`, `product_clone` y `menu_clone` con solo la acción C disponible (R, U y D no disponibles). |
| TC-3.2 | Entrar con el Usuario A en Categorías, Productos y Menús. | Cada fila muestra el botón "Enviar a sucursal". |
| TC-3.3 | Entrar con el Usuario B (sin `*_clone`). | El botón no aparece en ninguna fila, sin espacio vacío ni botón deshabilitado. Los demás botones de la fila siguen visibles. |
| TC-3.4 | Dar al Usuario B solo `category_clone`. | El botón aparece solo en Categorías, no en Productos ni en Menús. |
| TC-3.5 | Entrar con un usuario sin permisos C o U en `category`, `product` o `menu`. | No se muestran los botones de crear o editar. Este es el cambio visible de la tarea 7.1. |

## 4. Botón "Enviar a sucursal" (Req. 5)

| ID | Pasos | Resultado esperado |
| --- | --- | --- |
| TC-4.1 | Usuario A con la matriz activa. | El botón aparece en todas las filas visibles. |
| TC-4.2 | Usuario A con la empresa sin sucursales activa. | El botón no aparece en ninguna fila. |
| TC-4.3 | Usuario A con una lista vacía. | Se muestra el estado vacío y ningún botón. |
| TC-4.4 | Clic en el botón de una fila. | El selector de sucursal abre en menos de 500 ms y no modifica el elemento. |
| TC-4.5 | Con el selector abierto, activar el botón de otra fila. | Sigue habiendo un solo selector, asociado a la última fila activada. |

## 5. Selector de sucursal (Req. 6)

| ID | Pasos | Resultado esperado |
| --- | --- | --- |
| TC-5.1 | Abrir el selector en la matriz. | Muestra indicador de carga y luego las sucursales en el orden de la API. El botón de confirmar está deshabilitado. |
| TC-5.2 | Elegir una sucursal y luego otra. | Solo la segunda queda seleccionada. El botón de confirmar se habilita. |
| TC-5.3 | Abrir sin seleccionar nada. | El botón de confirmar permanece deshabilitado. |
| TC-5.4 | Simular que la API de sucursales devuelve una lista vacía. | Mensaje de que no hay sucursales disponibles. Confirmar está deshabilitado y se puede cerrar. |
| TC-5.5 | Bloquear la petición de sucursales. | Se oculta el indicador de carga y aparece un mensaje de error. Confirmar está deshabilitado y se puede cerrar. |
| TC-5.6 | Confirmar con red lenta. | En la pestaña Network hay un solo `POST .../clone` con `{ "targetCompanyId": <id> }`. Mientras tarda, el botón está deshabilitado y el diálogo abierto. |
| TC-5.7 | Hacer fallar el POST (bloquear la petición) y reintentar. | Mensaje de error, la sucursal sigue seleccionada y el botón se habilita para reintentar. |
| TC-5.8 | Comparar el selector en Categorías, Productos y Menús. | Es el mismo componente visual y de comportamiento. |

## 6. Texto de alcance (Req. 10)

| ID | Pasos | Resultado esperado |
| --- | --- | --- |
| TC-6.1 | Abrir el selector desde una categoría. | Texto visible sin desplazarse: se copia la categoría y solo sus productos activos. Los inactivos no se copian. |
| TC-6.2 | Abrir el selector desde un producto. | Texto: se copia el producto, su categoría, solo componentes activos y su imagen. Los componentes inactivos no se copian. |
| TC-6.3 | Abrir el selector desde un menú. | Texto: se copian el menú, todas sus categorías de menú e ítems, con los productos y categorías a los que referencian. |

## 7. Clonado exitoso y activación (Req. 7)

| ID | Pasos | Resultado esperado |
| --- | --- | --- |
| TC-7.1 | Clonar una categoría a una sucursal. | El selector se cierra. Aviso con el nombre de la copia y de la sucursal, visible al menos 5 s o hasta cerrarlo. |
| TC-7.2 | Revisar el aviso de una categoría o producto clonado. | Informa que, si ya existen en la sucursal, la categoría se reutiliza por nombre y el producto por código. |
| TC-7.3 | Con la copia inactiva y el Usuario A, revisar el aviso. | Indica que la copia está inactiva y muestra "Activar". |
| TC-7.4 | Con el Usuario C (sin permiso U), clonar. | El aviso indica que la copia está inactiva, pero no muestra "Activar". |
| TC-7.5 | Clic en "Activar". | Se envía `PUT /api/{tipo}/:targetCompanyId/:copyId` con `{ "isActive": true }`. El botón se deshabilita hasta la respuesta. |
| TC-7.6 | Activación exitosa. | Mensaje "Elemento activado en la sucursal" y desaparece "Activar". |
| TC-7.7 | Hacer fallar la activación (bloquear la petición o esperar 30 s). | Mensaje de que la activación falló, la copia sigue inactiva y "Activar" vuelve a habilitarse. |
| TC-7.8 | Clonar un elemento que ya existe activo en la sucursal (la API devuelve `isActive: true` y `clonedFromId: null`). | El aviso informa que se reutilizó un elemento existente y no muestra "Activar". |
| TC-7.9 | Clonar un menú. | Antes de activar, se informa que activar la copia desactiva el menú activo de la sucursal. Verificar en la sucursal que así ocurre. |

## 8. Aviso de producto sin imagen (Req. 8)

| ID | Pasos | Resultado esperado |
| --- | --- | --- |
| TC-8.1 | Clonar un producto sin imagen. | Aparece "La copia del producto no incluye imagen. Puedes subirla desde la sucursal." El resultado del clonado se mantiene. |
| TC-8.2 | Clonar un producto con imagen. | No aparece el aviso de imagen. |
| TC-8.3 | Bloquear `GET /api/product/:targetCompanyId/:copyId/image` y clonar. | No hay aviso de imagen y el clonado se muestra como exitoso. |
| TC-8.4 | Hacer fallar el clonado de un producto. | No se consulta la imagen (no hay `GET .../image` en Network). |
| TC-8.5 | Clonar una categoría o un menú. | No hay consulta de imagen ni aviso. |

## 9. Errores del clonado (Req. 9)

Para provocar cada error, usa DevTools (Local overrides o bloqueo de peticiones), un proxy como Mockoon, o datos reales que lo generen.

| ID | Respuesta de la API | Resultado esperado |
| --- | --- | --- |
| TC-9.1 | 409 "La empresa destino debe ser una sucursal de la empresa propietaria". | El selector sigue abierto con ese mensaje dentro. La sucursal sigue seleccionada, sin confirmar. La lista de origen no cambia. |
| TC-9.2 | 409 "La categoría no se encuentra registrado" (o producto, o "El mnu no se encuentra registrado"). | El selector se cierra, se muestra un error de que el elemento ya no existe y la lista se recarga. |
| TC-9.3 | 400 con estado `permission_denied`. | El selector se cierra y aparece el modal "No tienes permiso para realizar esta operación." |
| TC-9.4 | 400 con lista `[{ "msg": "..." }, ...]`. | El selector sigue abierto y muestra solo el `msg` del primer elemento. |
| TC-9.5 | 500, o sin red. | El selector sigue abierto con "No se pudo enviar el elemento a la sucursal. Intenta de nuevo." |
| TC-9.6 | Cualquier otro error (por ejemplo 404). | El mismo mensaje genérico del caso anterior, dentro del selector. |
| TC-9.7 | Cualquiera de los anteriores con el selector abierto. | El botón de confirmar se habilita de nuevo y no queda indicador de carga. |
| TC-9.8 | Cualquiera de los anteriores. | No aparece el modal genérico de error del interceptor, salvo en TC-9.3. |

## 10. Contrato con la API (Req. 1 y 11)

Verifica en la pestaña Network de DevTools.

| ID | Pasos | Resultado esperado |
| --- | --- | --- |
| TC-10.1 | Crear y editar una categoría, un producto y un menú. | El cuerpo de la petición no contiene `appliesToBranches`. Los formularios no tienen ese campo. |
| TC-10.2 | Clonar una categoría, un producto y un menú. | URL `POST /api/{category|product|menu}/:companyId/:id/clone`, con `app-token` y `Authorization` en los encabezados y cuerpo `{ "targetCompanyId": number }`. |
| TC-10.3 | Abrir la lista de menús y la de productos de un menú. | Se muestran los datos, leídos de la clave `menus` de la respuesta. |
| TC-10.4 | Responder la lista de menús sin la clave `menus` (override). | La lista queda vacía y no hay error en consola. |

## 11. Regresión

| ID | Pasos | Resultado esperado |
| --- | --- | --- |
| TC-11.1 | Crear, editar y eliminar una categoría, un producto y un menú. | Siguen funcionando con la empresa activa. |
| TC-11.2 | Abrir Inventario. | Carga sin errores en consola. |
| TC-11.3 | Provocar un error HTTP en otra pantalla (por ejemplo, credenciales inválidas). | El modal genérico de error sigue apareciendo. |
| TC-11.4 | `npm test` y `npm run build`. | 491 pruebas en verde y build sin errores. |
