# Rentas

Backend REST con Spring Boot para publicar y buscar habitaciones en alquiler por región, provincia y distrito. La base de datos crea cinco tablas relacionadas: `usuarios`, `habitaciones`, `regiones`, `provincias` y `distritos`.

Las carpetas `model`, `controller` y `service` tienen cinco archivos cada una. En `model` hay uno por tabla; los formatos de entrada y respuesta están definidos como records dentro de esos archivos. `controller` y `service` tienen uno para habitaciones, usuarios, regiones, provincias y distritos.

## Ejecutar en desarrollo

Requiere Java 21. La configuración predeterminada usa H2 en memoria, así que no hace falta instalar una base de datos para iniciar la aplicación:

```powershell
./mvnw.cmd spring-boot:run
```

La consola de H2 está disponible en `http://localhost:8080/h2-console` (JDBC URL: `jdbc:h2:mem:rentas`, usuario `sa`, contraseña vacía).

Para usar MySQL, define estas variables de entorno antes de iniciar la aplicación:

```powershell
$env:DB_URL = "jdbc:mysql://localhost:3306/rentas"
$env:DB_USERNAME = "tu_usuario"
$env:DB_PASSWORD = "tu_contraseña"
./mvnw.cmd spring-boot:run
```

## API

### Pruebas en Postman

Importa `postman/Rentas-API.postman_collection.json` en Postman y ejecuta la colección completa desde **Collection Runner** en el orden mostrado. La colección apunta a `http://localhost:8080`, registra una cuenta de prueba con correo único, obtiene los JWT, prueba las validaciones, crea ubicaciones y una habitación, la publica, la busca, la elimina y comprueba la renovación y revocación del refresh token. Los requests incluyen assertions automáticas de los estados HTTP y las respuestas.

Antes de ejecutarla, inicia la aplicación y asegúrate de que las dependencias OAuth2 Resource Server estén descargadas. La colección crea una cuenta y tres ubicaciones nuevas en cada corrida; elimina la habitación que crea, pero las cuentas y ubicaciones de prueba permanecen en la base de datos.

Todas las rutas usan el prefijo `/api/habitaciones`.

| Método | Ruta | Descripción |
| --- | --- | --- |
| `GET` | `/api/habitaciones?region=Lima&provincia=Lima&distrito=Miraflores` | Busca habitaciones publicadas. Todos los filtros son opcionales y se pueden combinar. |
| `GET` | `/api/habitaciones/{id}` | Obtiene una habitación publicada. |
| `GET` | `/api/habitaciones/mias` | Lista las habitaciones del usuario autenticado. |
| `POST` | `/api/habitaciones` | Crea una habitación en borrador (autenticación requerida). |
| `PUT` | `/api/habitaciones/{id}` | Actualiza una habitación propia (autenticación requerida). |
| `PATCH` | `/api/habitaciones/{id}/publicacion` | Publica o retira una habitación propia (autenticación requerida). |
| `DELETE` | `/api/habitaciones/{id}` | Elimina una habitación propia (autenticación requerida). |

Ejemplo de cuerpo para crear una habitación:

```json
{
  "titulo": "Cuarto amoblado cerca del parque",
  "descripcion": "Incluye servicios básicos y acceso a cocina.",
  "precioMensual": 850.00,
  "distritoId": 1,
  "direccion": "Av. Ejemplo 123",
  "telefonoContacto": "999888777",
  "cantidadCamas": 1,
  "urlImagen": "https://ejemplo.com/cuarto.jpg"
}
```

Para publicarla, envía `PATCH /api/habitaciones/{id}/publicacion` con `{"publicada": true}`. Los campos obligatorios se validan en el servidor. `distritoId` debe existir; el propietario se obtiene de la cuenta autenticada, así no se puede asignar una publicación a otro usuario enviando un ID.

## Ubicaciones

Las ubicaciones se crean en orden jerárquico (requiere autenticación):

1. `POST /api/ubicaciones/regiones` con `{"nombre":"Lima"}`.
2. `POST /api/ubicaciones/regiones/{regionId}/provincias` con `{"nombre":"Lima"}`.
3. `POST /api/ubicaciones/provincias/{provinciaId}/distritos` con `{"nombre":"Miraflores"}`.

Para llenar las listas del formulario, consulta `GET /api/ubicaciones/regiones`, `GET /api/ubicaciones/regiones/{regionId}/provincias` y `GET /api/ubicaciones/provincias/{provinciaId}/distritos`.

El modelo relacional es: una región tiene provincias; cada provincia pertenece a una región y tiene distritos; cada distrito pertenece a una provincia; una habitación pertenece a un distrito y a un usuario.

## Usuarios

| Método | Ruta | Descripción |
| --- | --- | --- |
| `POST` | `/api/usuarios` | Registra una cuenta. |
| `GET` | `/api/usuarios/me` | Consulta el perfil de la cuenta autenticada. |
| `PUT` | `/api/usuarios/me` | Actualiza el perfil autenticado; `clave` es opcional para cambiar la contraseña. |

El registro requiere `nombre`, `correo` y `clave` (mínimo 8 caracteres); `telefono` es opcional. La contraseña se guarda cifrada con BCrypt y nunca se devuelve en la respuesta. Los correos se normalizan a minúsculas y deben ser únicos.

Después del registro, inicia sesión en `POST /api/auth/login` con el correo y la contraseña. La respuesta contiene un JWT de acceso válido por 15 minutos y un refresh token válido por 7 días. Envía el token de acceso en las rutas protegidas usando el encabezado `Authorization: Bearer <accessToken>`.

Ejemplo de inicio de sesión:

```json
{
  "correo": "ana@example.com",
  "clave": "la-contraseña-registrada"
}
```

Para renovar los tokens, envía `POST /api/auth/refresh` con `{"refreshToken":"<refreshToken>"}`. En Thunder Client configura **Auth → Bearer** para las rutas privadas y pega el `accessToken` recibido al iniciar sesión. Para cerrar sesión, envía `POST /api/auth/logout` con el Bearer token.

| Método | Ruta | Descripción |
| --- | --- | --- |
| `POST` | `/api/auth/login` | Inicia sesión y entrega access token y refresh token. |
| `POST` | `/api/auth/refresh` | Renueva ambos tokens; el refresh token anterior queda invalidado. |
| `POST` | `/api/auth/logout` | Revoca el refresh token de la cuenta autenticada. |

Cada cuenta solo puede consultar y modificar su perfil y sus propias habitaciones. La búsqueda y lectura de habitaciones publicadas, además de las consultas de ubicaciones, son públicas. Para actualizar el perfil sin cambiar la contraseña, omite `clave` del cuerpo. El refresh token se guarda como hash en la cuenta y solo se permite una sesión de renovación activa por usuario.

Para desplegar, define `JWT_SECRET` con una clave aleatoria de al menos 32 bytes. El valor predeterminado de desarrollo no debe usarse en producción. Al cerrar sesión, el refresh token queda revocado; el JWT de acceso ya emitido sigue vigente hasta su vencimiento, como máximo 15 minutos.

Ejemplo para registrar una cuenta:

```json
{
  "nombre": "Ana Pérez",
  "correo": "ana@example.com",
  "clave": "una-clave-segura",
  "telefono": "999888777"
}
```

Las solicitudes validan campos requeridos, correo, longitud, teléfono, URL de imagen, precio, camas, nombres e IDs positivos. Los errores de validación devuelven estado 400 con el campo que falló; correos o ubicaciones duplicadas devuelven 409. Configura `CORS_ALLOWED_ORIGINS` con los orígenes exactos del frontend y usa HTTPS fuera del entorno local. La consola H2 está habilitada para desarrollo; desactívala con `H2_CONSOLE_ENABLED=false` en otros entornos.
