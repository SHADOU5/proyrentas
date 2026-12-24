# Rentas

Plataforma para publicar y buscar habitaciones y otros alquileres por región, provincia y distrito. El repositorio contiene la API Spring Boot; el frontend Angular está en la carpeta hermana `rentfront`.

## Tecnologías

- Java 21 y Spring Boot 4.1.2
- Spring MVC, Spring Data JPA y validación
- Spring Security con JWT y refresh tokens
- MySQL para ejecución local normal
- H2 en memoria para pruebas
- Angular 22 para la interfaz

## Modelo de datos

| Tabla | Relación |
| --- | --- |
| `usuarios` | Una cuenta puede tener varias publicaciones y un rol de propietario o administrador |
| `regiones` | Contiene provincias |
| `provincias` | Pertenece a una región y contiene distritos |
| `distritos` | Pertenece a una provincia y contiene habitaciones |
| `habitaciones` | Pertenece a un distrito y a un propietario |

Los paquetes `model`, `controller` y `service` conservan cinco archivos cada uno. Los records de entrada y salida están definidos dentro de los modelos.

## Preparar la configuración local

Requiere Java 21 y MySQL. Crea la base:

```sql
CREATE DATABASE IF NOT EXISTS bd_rentas CHARACTER SET utf8mb4;
```

Crea `secretos.properties` junto a `pom.xml`. Ese archivo está excluido de Git y no debe compartirse:

```properties
DB_USERNAME=usuario_mysql
DB_PASSWORD=clave_mysql
JWT_SECRET=secreto_aleatorio_de_al_menos_32_bytes
ADMIN_CORREO=admin@example.com
ADMIN_CLAVE=clave_admin_de_al_menos_8_caracteres
```

También se pueden definir esas propiedades como variables de entorno. El JWT no tiene valor predeterminado: hay que configurar `JWT_SECRET`. La cuenta administradora se crea al iniciar si se configura el correo y todavía no existe una cuenta con rol de administrador.

## Iniciar los servicios

En una terminal desde esta carpeta:

```powershell
./mvnw.cmd spring-boot:run
```

La API se sirve en `http://localhost:8080/api`. El catálogo inicial del Perú se carga desde `src/main/resources/ubicaciones-peru.csv` al arrancar, agregando los registros que falten. Para desactivarlo se puede definir `CARGAR_CATALOGO=false`.

En otra terminal, desde la carpeta hermana `rentfront`:

```powershell
npm install
npm start -- --host 0.0.0.0 --port 4200
```

La aplicación web queda en `http://localhost:4200`. Para CORS se puede ajustar `CORS_ALLOWED_ORIGINS`.

## Funciones de la API

### Usuarios y autenticación

| Método | Ruta | Acceso |
| --- | --- | --- |
| POST | `/api/usuarios` | Público, registra propietario |
| POST | `/api/auth/login` | Público, obtiene tokens |
| POST | `/api/auth/refresh` | Público, renueva tokens |
| POST | `/api/auth/logout` | Sesión autenticada |
| GET, PUT | `/api/usuarios/me` | Sesión autenticada |
| GET | `/api/admin/usuarios` | Administrador |
| PATCH | `/api/admin/usuarios/{id}/bloqueo` | Administrador |

El access token dura 15 minutos y el refresh token siete días. El refresh token rota al renovarse y se almacena como hash. Las contraseñas se guardan con BCrypt. Las cuentas bloqueadas no pueden iniciar sesión y sus anuncios quedan ocultos.

Usa el access token en rutas protegidas con `Authorization: Bearer <accessToken>`.

### Habitaciones

| Método | Ruta | Acceso |
| --- | --- | --- |
| GET | `/api/habitaciones?region=&provincia=&distrito=` | Público; solo publicaciones visibles |
| GET | `/api/habitaciones/{id}` | Público; publicación visible |
| GET | `/api/habitaciones/mias` | Propietario autenticado |
| GET | `/api/habitaciones/todas` | Administrador |
| POST | `/api/habitaciones` | Propietario autenticado; crea borrador |
| PUT | `/api/habitaciones/{id}` | Propietario o administrador |
| PATCH | `/api/habitaciones/{id}/publicacion` | Propietario |
| PATCH | `/api/habitaciones/{id}/suspension` | Administrador |
| DELETE | `/api/habitaciones/{id}` | Propietario o administrador |
| POST | `/api/habitaciones/{id}/fotos` | Propietario o administrador |
| DELETE | `/api/habitaciones/{id}/fotos/{nombre}` | Propietario o administrador |
| GET | `/api/habitaciones/fotos/{nombre}` | Público |

Una publicación tiene tipo, título, descripción, precio mensual, ubicación, teléfono, camas y hasta cinco fotos. Se aceptan JPG, PNG y WebP. El backend limita cada carga a 5 MB y genera el nombre del archivo.

### Ubicaciones

| Método | Ruta | Acceso |
| --- | --- | --- |
| GET | `/api/ubicaciones/regiones` | Público |
| GET, POST | `/api/ubicaciones/regiones/{regionId}/provincias` | GET público, POST administrador |
| GET, POST | `/api/ubicaciones/provincias/{provinciaId}/distritos` | GET público, POST administrador |
| POST | `/api/ubicaciones/regiones` | Administrador |

Las ubicaciones se crean por jerarquía. El frontend solo muestra su mantenimiento a administradores.

## Pruebas

La suite backend usa H2 y no modifica la base MySQL:

```powershell
./mvnw.cmd test
```

También se puede importar `postman/Rentas-API.postman_collection.json` en Postman y ejecutar la colección contra la API local. La colección crea datos de prueba; revisa la base de datos después de usarla.

Compilar Angular desde `rentfront`:

```powershell
npm run build
```

## Antes de publicar

- Definir secretos fuertes en el entorno de despliegue y no incluir `secretos.properties` en Git.
- Usar HTTPS y evaluar mover el refresh token a cookie HttpOnly.
- Limitar intentos de inicio de sesión.
- Reemplazar `ddl-auto=update` por migraciones controladas de esquema.
- Añadir paginación en la búsqueda y en las listas de administración.
