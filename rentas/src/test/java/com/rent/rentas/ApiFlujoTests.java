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
    @DisplayName("Crear ubicaciones: 401 sin token, 409 si ya existe")
    void crearUbicacion() throws Exception {
        assertEquals(401, pedir("POST", "/api/ubicaciones/regiones", null, "{\"nombre\":\"Lima\"}").estado());
        String correo = correoNuevo();
        registrar(correo);
        assertEquals(409, pedir("POST", "/api/ubicaciones/regiones", token(correo), "{\"nombre\":\"lima\"}").estado());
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