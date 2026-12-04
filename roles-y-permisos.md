# Roles y permisos — Guía para el frontend

Todo lo que necesitas para integrar la gestión de roles y la asignación de roles a usuarios.

---

## Reglas de negocio que debes conocer

- Los roles tienen un campo `level` (número entero).
- Los roles de sistema con `level 0` (Code Whisker) y `level 1` (Super Admin) son **protegidos**: no aparecen en listados, no se pueden crear, editar ni asignar.
- Los roles gestionables tienen `level` entre **2 y 100**.
- Un usuario puede tener un máximo de **50 roles** asignados por operación.

---

## Headers requeridos en todas las peticiones

```http
Authorization: Bearer <session_token>
x-app-id: <id_de_la_aplicacion>
Content-Type: application/json
```

---

## Endpoints de roles

### Listar roles

```http
GET /api/role
```

**Query params opcionales:**

| Param | Tipo | Default | Máximo |
|---|---|---|---|
| `page` | number | 1 | — |
| `limit` | number | 10 | 100 |

**Respuesta exitosa `200`:**

```json
{
  "total": 25,
  "page": 1,
  "limit": 10,
  "totalPages": 3,
  "hasNextPage": true,
  "applications": [
    {
      "id": 5,
      "name": "Editor",
      "level": 3,
      "description": "Puede editar contenido",
      "isActive": true,
      "isDelete": false
    }
  ]
}
```

> El array se llama `applications` por compatibilidad con el contrato original. Los roles protegidos (level 0 y 1) nunca aparecen aquí.

**Fallo de BD** — devuelve `200` con página vacía (nunca lanza 500 en el listado):

```json
{
  "total": 0,
  "page": 1,
  "limit": 10,
  "totalPages": 0,
  "hasNextPage": false,
  "applications": [],
  "error": "No se pudieron obtener los roles"
}
```

---

### Obtener rol por id

```http
GET /api/role/:id
```

**Respuesta exitosa `200`:**

```json
{
  "id": 5,
  "name": "Editor",
  "level": 3,
  "description": "Puede editar contenido",
  "isActive": true,
  "isDelete": false
}
```

**Errores:**

| Código | Body | Cuándo |
|---|---|---|
| `404` | `{ "msg": "..." }` | El rol no existe |
| `500` | `{ "msg": "Error al obtener el rol" }` | Error interno |

---

### Crear rol

```http
POST /api/role
```

**Body:**

```json
{
  "name": "Editor",
  "level": 3,
  "description": "Puede editar contenido"
}
```

| Campo | Tipo | Reglas |
|---|---|---|
| `name` | string | Obligatorio. No vacío. Máx 100 caracteres. Debe ser único. |
| `level` | number | Entero entre **2 y 100**. |
| `description` | string | Obligatorio. No vacío. Máx 100 caracteres. |

**Respuesta exitosa `201`:**

```json
{
  "id": 5,
  "name": "Editor",
  "level": 3,
  "description": "Puede editar contenido",
  "isActive": true,
  "isDelete": false
}
```

**Errores:**

| Código | Body | Cuándo |
|---|---|---|
| `400` | `{ "msg": "..." }` | `level < 2`, `level > 100`, nombre o descripción vacíos o superan 100 caracteres |
| `409` | `{ "msg": "..." }` | Ya existe un rol con ese `name` |
| `500` | `{ "msg": "Error al crear el rol" }` | Error interno |

---

### Actualizar rol

```http
PUT /api/role/:id
```

**Body** (todos los campos son opcionales, envía solo los que quieras cambiar):

```json
{
  "name": "Editor Senior",
  "level": 4,
  "description": "Puede editar y publicar contenido"
}
```

> No envíes `id`, `isActive` ni `isDelete` — se ignoran aunque los incluyas.

**Respuesta exitosa `200`:**

```json
{
  "id": 5,
  "name": "Editor Senior",
  "level": 4,
  "description": "Puede editar y publicar contenido",
  "isActive": true,
  "isDelete": false
}
```

**Errores:**

| Código | Body | Cuándo |
|---|---|---|
| `400` | `{ "msg": "..." }` | `level` fuera de rango, nombre o descripción inválidos |
| `404` | `{ "msg": "..." }` | El rol no existe o es un rol protegido (level < 2) |
| `409` | `{ "msg": "..." }` | El nuevo `name` ya lo tiene otro rol |
| `500` | `{ "msg": "Error al actualizar el rol" }` | Error interno |

---

### Eliminar rol

```http
DELETE /api/role/:id
```

**Respuesta exitosa `204`** — sin body.

**Errores:**

| Código | Body | Cuándo |
|---|---|---|
| `404` | `{ "msg": "..." }` | El rol no existe |
| `500` | `{ "msg": "..." }` | Error interno |

---

## Endpoint de asignación de roles a un usuario

Asigna un conjunto de roles a un usuario. La operación es **idempotente**: si el usuario ya tiene alguno de los roles indicados, no se duplica.

```http
POST /api/auth/:id/roles
```

Donde `:id` es el **id del usuario** (auth).

**Body:**

```json
{
  "roleIds": [3, 5, 8]
}
```

| Campo | Tipo | Reglas |
|---|---|---|
| `roleIds` | number[] | Array no vacío. Máximo 50 elementos. Todos deben ser enteros positivos. Todos deben existir. Todos deben tener `level >= 2`. |

**Respuesta exitosa `201`:**

```json
{
  "msg": "Roles asignados correctamente",
  "userId": 42,
  "roleIds": [3, 5, 8]
}
```

**Errores:**

| Código | Body | Cuándo |
|---|---|---|
| `400` | `{ "msg": "..." }` | `roleIds` vacío, más de 50 elementos, formato inválido, o algún rol tiene `level < 2` |
| `404` | `{ "msg": "..." }` | El usuario no existe, o uno o más roles no existen |
| `401` | — | Token de sesión o app-token inválido |
| `500` | `{ "msg": "Error interno del servidor" }` | Error interno |

---

## Flujo típico de implementación

### 1. Pantalla de gestión de roles

```
GET /api/role?page=1&limit=10
→ muestra applications[]
→ pagina con total / limit

POST /api/role          → crear
PUT  /api/role/:id      → editar
DELETE /api/role/:id    → eliminar
```

### 2. Pantalla de asignación de roles a un usuario

```
GET /api/role?limit=100         → cargar todos los roles disponibles
GET /api/user/:id               → cargar datos del usuario

POST /api/auth/:userId/roles    → asignar roles seleccionados
  body: { roleIds: [3, 5, 8] }
```

> La asignación reemplaza de forma **aditiva**: añade los roles que no tenía, no elimina los existentes. Si necesitas reasignar desde cero, envía la lista completa.

---

## Manejo de errores recomendado

```javascript
async function asignarRoles(userId, roleIds) {
  const res = await fetch(`/api/auth/${userId}/roles`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'x-app-id': appId,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ roleIds }),
  });

  if (res.status === 201) {
    // éxito
    return await res.json();
  }

  if (res.status === 400) {
    // formato inválido o rol protegido
    const { msg } = await res.json();
    mostrarError(msg);
    return;
  }

  if (res.status === 404) {
    // usuario o rol no encontrado
    const { msg } = await res.json();
    mostrarError(msg);
    return;
  }

  // 401, 500 u otros
  mostrarError('No se pudo completar la operación');
}
```

---

## Referencia rápida

| Acción | Método | Ruta | Body |
|---|---|---|---|
| Listar roles | `GET` | `/api/role` | — |
| Ver rol | `GET` | `/api/role/:id` | — |
| Crear rol | `POST` | `/api/role` | `{ name, level, description }` |
| Editar rol | `PUT` | `/api/role/:id` | `{ name?, level?, description? }` |
| Eliminar rol | `DELETE` | `/api/role/:id` | — |
| Asignar roles a usuario | `POST` | `/api/auth/:id/roles` | `{ roleIds: number[] }` |
