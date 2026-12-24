package com.rent.rentas;

import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.core.env.Environment;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

/** Levanta la API completa con H2 y la prueba con peticiones HTTP reales. */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class ApiFlujoTests {

    private static final String CLAVE = "ClaveSegura123";
    private static final String ADMIN = "admin@example.com";

    private final HttpClient http = HttpClient.newHttpClient();

    @Autowired
    private Environment environment;

    record Respuesta(int estado, String cuerpo) {
        <T> T leer(String ruta) { return JsonPath.read(cuerpo, ruta); }
    }

    // ---------- Cuentas y tokens ----------

    @Test
    @DisplayName("Registro: 201, sin mostrar la clave; correo repetido: 409")
    void registro() throws Exception {
        String correo = correoNuevo();
        Respuesta creada = registrar(correo);
        assertEquals(201, creada.estado());
        assertFalse(creada.cuerpo().contains("clave"));
        assertEquals(409, registrar(correo.toUpperCase()).estado());
    }

    @Test
    @DisplayName("Registro con datos inválidos: 400 e indica los campos")
    void registroInvalido() throws Exception {
        Respuesta r = pedir("POST", "/api/usuarios", null,
                "{\"nombre\":\"\",\"correo\":\"no-es-correo\",\"clave\":\"123\"}");
        assertEquals(400, r.estado());
        assertTrue(r.cuerpo().contains("\"nombre\""));
        assertTrue(r.cuerpo().contains("\"correo\""));
        assertTrue(r.cuerpo().contains("\"clave\""));
    }

    @Test
    @DisplayName("Login con clave incorrecta: 401")
    void loginIncorrecto() throws Exception {
        String correo = correoNuevo();
        registrar(correo);
        assertEquals(401, login(correo, "otra-clave-123").estado());
        assertEquals(200, login(correo, CLAVE).estado());
    }

    @Test
    @DisplayName("El refresh token rota y deja de servir después del logout")
    void refreshYLogout() throws Exception {
        String correo = correoNuevo();
        registrar(correo);
        String primero = login(correo, CLAVE).leer("$.refreshToken");

        Respuesta renovado = refrescar(primero);
        assertEquals(200, renovado.estado());
        String segundo = renovado.leer("$.refreshToken");
        String acceso = renovado.leer("$.accessToken");
        assertNotEquals(primero, segundo);
        assertEquals(401, refrescar(primero).estado());

        assertEquals(204, pedir("POST", "/api/auth/logout", acceso, "{}").estado());
        assertEquals(401, refrescar(segundo).estado());
    }

    @Test
    @DisplayName("El perfil exige un token válido")
    void perfilProtegido() throws Exception {
        assertEquals(401, pedir("GET", "/api/usuarios/me", null, null).estado());
        assertEquals(401, pedir("GET", "/api/usuarios/me", "token-falso", null).estado());
        String correo = correoNuevo();
        registrar(correo);
        Respuesta perfil = pedir("GET", "/api/usuarios/me", token(correo), null);
        assertEquals(200, perfil.estado());
        assertEquals(correo, perfil.leer("$.correo"));
    }

    // ---------- Ubicaciones ----------

    @Test
    @DisplayName("El catálogo del Perú está cargado")
    void catalogo() throws Exception {
        List<String> regiones = pedir("GET", "/api/ubicaciones/regiones", null, null).leer("$[*].nombre");
        assertTrue(regiones.containsAll(List.of("Lima", "Cusco", "Callao", "Junín", "Tacna")));
        assertTrue(distritoId("Lima", "Lima", "Miraflores") > 0);
        assertTrue(distritoId("Arequipa", "Arequipa", "Yanahuara") > 0);
    }

    @Test
    @DisplayName("Solo el administrador crea ubicaciones")
    void crearUbicacion() throws Exception {
        String lima = "{\"nombre\":\"lima\"}";
        assertEquals(401, pedir("POST", "/api/ubicaciones/regiones", null, lima).estado());
        String correo = correoNuevo();
        registrar(correo);
        assertEquals(403, pedir("POST", "/api/ubicaciones/regiones", token(correo), lima).estado());
        assertEquals(409, pedir("POST", "/api/ubicaciones/regiones", token(ADMIN), lima).estado());
    }

    // ---------- Habitaciones ----------

    @Test
    @DisplayName("Borrador, publicar, buscar, retirar y eliminar")
    void cicloDeHabitacion() throws Exception {
        String correo = correoNuevo();
        registrar(correo);
        String token = token(correo);
        Respuesta creada = pedir("POST", "/api/habitaciones", token,
                habitacion(850, distritoId("Tacna", "Tacna", "Tacna")));
        assertEquals(201, creada.estado());
        int id = creada.leer("$.id");
        String buscar = "/api/habitaciones?region=tacna&provincia=Tacna&distrito=TACNA";

        assertFalse(ids(buscar).contains(id), "un borrador no debe aparecer");
        assertEquals(404, pedir("GET", "/api/habitaciones/" + id, null, null).estado());

        assertEquals(200, publicar(id, true, token).estado());
        assertTrue(ids(buscar).contains(id));
        assertFalse(ids("/api/habitaciones?region=Lima").contains(id), "el filtro debe excluir otras regiones");

        assertEquals(200, publicar(id, false, token).estado());
        assertFalse(ids(buscar).contains(id));

        assertEquals(204, pedir("DELETE", "/api/habitaciones/" + id, token, null).estado());
        assertFalse(ids("/api/habitaciones/mias", token).contains(id));
    }

    @Test
    @DisplayName("El anuncio público no muestra el correo del propietario")
    void privacidad() throws Exception {
        String correo = correoNuevo();
        registrar(correo);
        String token = token(correo);
        int id = pedir("POST", "/api/habitaciones", token,
                habitacion(500, distritoId("Cusco", "Cusco", "Wanchaq"))).leer("$.id");
        publicar(id, true, token);
        Respuesta detalle = pedir("GET", "/api/habitaciones/" + id, null, null);
        assertEquals(200, detalle.estado());
        assertEquals("Ana Prueba", detalle.leer("$.propietario.nombre"));
        assertFalse(detalle.cuerpo().contains(correo));
    }

    @Test
    @DisplayName("Nadie puede cambiar la habitación de otra persona")
    void soloElPropietario() throws Exception {
        String duenia = correoNuevo();
        String intruso = correoNuevo();
        registrar(duenia);
        registrar(intruso);
        long distrito = distritoId("Lima", "Lima", "Miraflores");
        int id = pedir("POST", "/api/habitaciones", token(duenia), habitacion(700, distrito)).leer("$.id");
        String ajeno = token(intruso);
        assertEquals(404, pedir("PUT", "/api/habitaciones/" + id, ajeno, habitacion(1, distrito)).estado());
        assertEquals(404, publicar(id, true, ajeno).estado());
        assertEquals(404, pedir("DELETE", "/api/habitaciones/" + id, ajeno, null).estado());
    }

    @Test
    @DisplayName("Datos e identificadores inválidos: 400")
    void habitacionInvalida() throws Exception {
        String correo = correoNuevo();
        registrar(correo);
        long distrito = distritoId("Lima", "Lima", "Miraflores");
        assertEquals(401, pedir("POST", "/api/habitaciones", null, habitacion(700, distrito)).estado());
        assertEquals(400, pedir("POST", "/api/habitaciones", token(correo), habitacion(0, distrito)).estado());
        assertEquals(400, pedir("GET", "/api/habitaciones/0", null, null).estado());
        assertEquals(400, pedir("GET", "/api/habitaciones/abc", null, null).estado());
    }

    // ---------- Tipo de alquiler y fotos ----------

    @Test
    @DisplayName("El anuncio guarda su tipo; si no se indica, es un cuarto")
    void tipoDeAlquiler() throws Exception {
        String correo = correoNuevo();
        registrar(correo);
        String token = token(correo);
        String json = habitacion(900, distritoId("Lima", "Lima", "Surquillo"));
        assertEquals("CUARTO", pedir("POST", "/api/habitaciones", token, json).leer("$.tipo"));

        String departamento = json.replaceFirst("\\{", "{\"tipo\":\"DEPARTAMENTO\",");
        assertEquals("DEPARTAMENTO", pedir("POST", "/api/habitaciones", token, departamento).leer("$.tipo"));

        String invalido = json.replaceFirst("\\{", "{\"tipo\":\"CASTILLO\",");
        assertEquals(400, pedir("POST", "/api/habitaciones", token, invalido).estado());
    }

    @Test
    @DisplayName("Solo el propietario sube y quita fotos, y solo se aceptan imágenes")
    void fotos() throws Exception {
        String duenia = correoNuevo();
        String intruso = correoNuevo();
        registrar(duenia);
        registrar(intruso);
        String token = token(duenia);
        int id = pedir("POST", "/api/habitaciones", token,
                habitacion(700, distritoId("Lima", "Lima", "Miraflores"))).leer("$.id");
        byte[] png = {(byte) 0x89, 'P', 'N', 'G', 13, 10, 26, 10, 0, 0, 0, 13, 'I', 'H', 'D', 'R'};

        Respuesta subida = subirFoto(id, token, png);
        assertEquals(201, subida.estado());
        List<String> nombres = subida.leer("$.fotos");
        assertEquals(1, nombres.size());
        String foto = nombres.getFirst();
        assertEquals(200, pedir("GET", "/api/habitaciones/fotos/" + foto, null, null).estado());

        assertEquals(400, subirFoto(id, token, "esto no es una foto".getBytes(StandardCharsets.UTF_8)).estado());
        assertEquals(404, subirFoto(id, token(intruso), png).estado());
        assertEquals(401, subirFoto(id, null, png).estado());

        for (int i = 2; i <= 5; i++) assertEquals(201, subirFoto(id, token, png).estado());
        assertEquals(409, subirFoto(id, token, png).estado());

        String ruta = "/api/habitaciones/" + id + "/fotos/" + foto;
        assertEquals(404, pedir("DELETE", ruta, token(intruso), null).estado());
        assertEquals(200, pedir("DELETE", ruta, token, null).estado());
        assertEquals(404, pedir("GET", "/api/habitaciones/fotos/" + foto, null, null).estado());
        assertEquals(204, pedir("DELETE", "/api/habitaciones/" + id, token, null).estado());
    }

    // ---------- Administrador ----------

    @Test
    @DisplayName("Un propietario no puede entrar a las funciones del administrador")
    void funcionesDeAdministrador() throws Exception {
        String correo = correoNuevo();
        assertEquals("PROPIETARIO", registrar(correo).leer("$.rol"));
        String token = token(correo);
        assertEquals(401, pedir("GET", "/api/admin/usuarios", null, null).estado());
        assertEquals(403, pedir("GET", "/api/admin/usuarios", token, null).estado());
        assertEquals(403, pedir("GET", "/api/habitaciones/todas", token, null).estado());
        assertEquals(403, pedir("PATCH", "/api/habitaciones/1/suspension", token, "{\"suspendida\":true}").estado());

        String admin = token(ADMIN);
        assertEquals("ADMIN", pedir("GET", "/api/usuarios/me", admin, null).leer("$.rol"));
        List<String> correos = pedir("GET", "/api/admin/usuarios", admin, null).leer("$[*].correo");
        assertTrue(correos.contains(correo));
    }

    @Test
    @DisplayName("El administrador suspende un anuncio y el propietario ya no puede publicarlo")
    void suspenderAnuncio() throws Exception {
        String correo = correoNuevo();
        registrar(correo);
        String token = token(correo);
        String admin = token(ADMIN);
        long distrito = distritoId("Ica", "Ica", "Ica");
        int id = pedir("POST", "/api/habitaciones", token, habitacion(400, distrito)).leer("$.id");
        publicar(id, true, token);
        assertTrue(ids("/api/habitaciones/todas", admin).contains(id));

        String ruta = "/api/habitaciones/" + id + "/suspension";
        assertEquals(200, pedir("PATCH", ruta, admin, "{\"suspendida\":true}").estado());
        assertEquals(404, pedir("GET", "/api/habitaciones/" + id, null, null).estado());
        assertEquals(409, publicar(id, true, token).estado());

        assertEquals(200, pedir("PATCH", ruta, admin, "{\"suspendida\":false}").estado());
        assertEquals(200, publicar(id, true, token).estado());

        Respuesta editada = pedir("PUT", "/api/habitaciones/" + id, admin, habitacion(450, distrito));
        assertEquals(200, editada.estado());
        assertEquals("Ana Prueba", editada.leer("$.propietario.nombre"), "editar no debe cambiar al propietario");
        assertEquals(204, pedir("DELETE", "/api/habitaciones/" + id, admin, null).estado());
    }

    @Test
    @DisplayName("Al bloquear una cuenta se cierra su sesión y se ocultan sus anuncios")
    void bloquearCuenta() throws Exception {
        String correo = correoNuevo();
        int usuario = registrar(correo).leer("$.id");
        Respuesta sesion = login(correo, CLAVE);
        String token = sesion.leer("$.accessToken");
        String admin = token(ADMIN);
        int id = pedir("POST", "/api/habitaciones", token,
                habitacion(400, distritoId("Puno", "Puno", "Puno"))).leer("$.id");
        publicar(id, true, token);

        String ruta = "/api/admin/usuarios/" + usuario + "/bloqueo";
        assertEquals(200, pedir("PATCH", ruta, admin, "{\"bloqueado\":true}").estado());
        assertEquals(401, pedir("GET", "/api/usuarios/me", token, null).estado());
        assertEquals(401, refrescar(sesion.leer("$.refreshToken")).estado());
        assertEquals(403, login(correo, CLAVE).estado());
        assertFalse(ids("/api/habitaciones?region=Puno").contains(id));

        assertEquals(200, pedir("PATCH", ruta, admin, "{\"bloqueado\":false}").estado());
        assertEquals(200, login(correo, CLAVE).estado());
        assertTrue(ids("/api/habitaciones?region=Puno").contains(id));

        int idAdmin = pedir("GET", "/api/usuarios/me", admin, null).leer("$.id");
        assertEquals(409, pedir("PATCH", "/api/admin/usuarios/" + idAdmin + "/bloqueo", admin,
                "{\"bloqueado\":true}").estado());
    }

    // ---------- Ayudas ----------

    private Respuesta pedir(String metodo, String ruta, String token, String json) throws Exception {
        HttpRequest.Builder peticion = HttpRequest.newBuilder(
                        URI.create("http://localhost:" + environment.getProperty("local.server.port") + ruta))
                .method(metodo, json == null ? HttpRequest.BodyPublishers.noBody()
                        : HttpRequest.BodyPublishers.ofString(json, StandardCharsets.UTF_8));
        if (json != null) peticion.header("Content-Type", "application/json");
        if (token != null) peticion.header("Authorization", "Bearer " + token);
        HttpResponse<String> r = http.send(peticion.build(),
                HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
        return new Respuesta(r.statusCode(), r.body());
    }

    private Respuesta subirFoto(int id, String token, byte[] datos) throws Exception {
        String limite = "limite-de-prueba";
        byte[] inicio = ("--" + limite + "\r\nContent-Disposition: form-data; name=\"archivo\"; filename=\"foto.png\"\r\n"
                + "Content-Type: image/png\r\n\r\n").getBytes(StandardCharsets.UTF_8);
        byte[] fin = ("\r\n--" + limite + "--\r\n").getBytes(StandardCharsets.UTF_8);
        HttpRequest.Builder peticion = HttpRequest.newBuilder(URI.create("http://localhost:"
                        + environment.getProperty("local.server.port") + "/api/habitaciones/" + id + "/fotos"))
                .header("Content-Type", "multipart/form-data; boundary=" + limite)
                .POST(HttpRequest.BodyPublishers.ofByteArrays(List.of(inicio, datos, fin)));
        if (token != null) peticion.header("Authorization", "Bearer " + token);
        HttpResponse<String> r = http.send(peticion.build(),
                HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
        return new Respuesta(r.statusCode(), r.body());
    }

    private static String correoNuevo() {
        return "prueba-" + UUID.randomUUID() + "@example.com";
    }

    private Respuesta registrar(String correo) throws Exception {
        return pedir("POST", "/api/usuarios", null,
                "{\"nombre\":\"Ana Prueba\",\"correo\":\"" + correo + "\",\"clave\":\"" + CLAVE + "\"}");
    }

    private Respuesta login(String correo, String clave) throws Exception {
        return pedir("POST", "/api/auth/login", null,
                "{\"correo\":\"" + correo + "\",\"clave\":\"" + clave + "\"}");
    }

    private String token(String correo) throws Exception {
        return login(correo, CLAVE).leer("$.accessToken");
    }

    private Respuesta refrescar(String refreshToken) throws Exception {
        return pedir("POST", "/api/auth/refresh", null, "{\"refreshToken\":\"" + refreshToken + "\"}");
    }

    private Respuesta publicar(int id, boolean publicada, String token) throws Exception {
        return pedir("PATCH", "/api/habitaciones/" + id + "/publicacion", token, "{\"publicada\":" + publicada + "}");
    }

    private List<Integer> ids(String ruta) throws Exception {
        return ids(ruta, null);
    }

    private List<Integer> ids(String ruta, String token) throws Exception {
        return pedir("GET", ruta, token, null).leer("$[*].id");
    }

    private static String habitacion(int precio, long distritoId) {
        return """
                {"titulo":"Cuarto de prueba","descripcion":"Con baño propio","precioMensual":%d,
                 "distritoId":%d,"telefonoContacto":"999888777","cantidadCamas":1}
                """.formatted(precio, distritoId);
    }

    private long distritoId(String region, String provincia, String distrito) throws Exception {
        long regionId = idPorNombre("/api/ubicaciones/regiones", region);
        long provinciaId = idPorNombre("/api/ubicaciones/regiones/" + regionId + "/provincias", provincia);
        return idPorNombre("/api/ubicaciones/provincias/" + provinciaId + "/distritos", distrito);
    }

    private long idPorNombre(String ruta, String nombre) throws Exception {
        List<Integer> encontrados = pedir("GET", ruta, null, null).leer("$[?(@.nombre == '" + nombre + "')].id");
        assertEquals(1, encontrados.size(), "debe existir una sola vez: " + nombre);
        return encontrados.getFirst();
    }
}