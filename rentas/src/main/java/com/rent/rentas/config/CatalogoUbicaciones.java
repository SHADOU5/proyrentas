package com.rent.rentas.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;

import javax.sql.DataSource;
import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.text.Normalizer;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

/**
 * Al arrancar, lee ubicaciones-peru.csv y agrega las regiones, provincias y distritos que falten.
 * Lo que ya existe no se modifica ni se duplica, así que puede ejecutarse en cada arranque.
 */
@Component
public class CatalogoUbicaciones implements ApplicationRunner {

    private static final String ARCHIVO = "/ubicaciones-peru.csv";

    private final DataSource dataSource;
    private final boolean cargar;

    public CatalogoUbicaciones(DataSource dataSource, @Value("${app.catalogo.cargar:true}") boolean cargar) {
        this.dataSource = dataSource;
        this.cargar = cargar;
    }

    @Override
    public void run(ApplicationArguments args) throws Exception {
        if (cargar) {
            System.out.println("Ubicaciones nuevas guardadas: " + cargarFaltantes());
        }
    }

    /** Devuelve cuántos registros nuevos se guardaron. */
    int cargarFaltantes() throws IOException, SQLException {
        List<String[]> filas = leerArchivo();
        try (Connection conexion = dataSource.getConnection()) {
            boolean autoCommit = conexion.getAutoCommit();
            conexion.setAutoCommit(false);
            try {
                int nuevos = guardar(conexion, filas);
                conexion.commit();
                return nuevos;
            } catch (SQLException | RuntimeException error) {
                conexion.rollback();
                throw error;
            } finally {
                conexion.setAutoCommit(autoCommit);
            }
        }
    }

    private int guardar(Connection conexion, List<String[]> filas) throws SQLException {
        // La clave de cada mapa es "idPadre|nombre sin tildes ni mayúsculas".
        Map<String, Long> regiones = existentes(conexion, "select id, nombre, 0 from regiones");
        Map<String, Long> provincias = existentes(conexion, "select id, nombre, region_id from provincias");
        Map<String, Long> distritos = existentes(conexion, "select id, nombre, provincia_id from distritos");
        int nuevos = 0;

        try (PreparedStatement nuevaRegion = conexion.prepareStatement(
                     "insert into regiones (nombre) values (?)", Statement.RETURN_GENERATED_KEYS);
             PreparedStatement nuevaProvincia = conexion.prepareStatement(
                     "insert into provincias (nombre, region_id) values (?, ?)", Statement.RETURN_GENERATED_KEYS);
             PreparedStatement nuevoDistrito = conexion.prepareStatement(
                     "insert into distritos (nombre, provincia_id) values (?, ?)")) {

            for (String[] fila : filas) {
                Long regionId = regiones.get(clave(0, fila[0]));
                if (regionId == null) {
                    nuevaRegion.setString(1, fila[0]);
                    regionId = insertar(nuevaRegion);
                    regiones.put(clave(0, fila[0]), regionId);
                    nuevos++;
                }
                Long provinciaId = provincias.get(clave(regionId, fila[1]));
                if (provinciaId == null) {
                    nuevaProvincia.setString(1, fila[1]);
                    nuevaProvincia.setLong(2, regionId);
                    provinciaId = insertar(nuevaProvincia);
                    provincias.put(clave(regionId, fila[1]), provinciaId);
                    nuevos++;
                }
                if (!distritos.containsKey(clave(provinciaId, fila[2]))) {
                    nuevoDistrito.setString(1, fila[2]);
                    nuevoDistrito.setLong(2, provinciaId);
                    nuevoDistrito.addBatch();
                    nuevos++;
                }
            }
            nuevoDistrito.executeBatch();
        }
        return nuevos;
    }

    private static long insertar(PreparedStatement sentencia) throws SQLException {
        sentencia.executeUpdate();
        try (ResultSet ids = sentencia.getGeneratedKeys()) {
            ids.next();
            return ids.getLong(1);
        }
    }

    private static Map<String, Long> existentes(Connection conexion, String sql) throws SQLException {
        Map<String, Long> resultado = new HashMap<>();
        try (Statement consulta = conexion.createStatement(); ResultSet filas = consulta.executeQuery(sql)) {
            while (filas.next()) {
                resultado.putIfAbsent(clave(filas.getLong(3), filas.getString(2)), filas.getLong(1));
            }
        }
        return resultado;
    }

    private static String clave(long padreId, String nombre) {
        String sinTildes = Normalizer.normalize(nombre.trim(), Normalizer.Form.NFD).replaceAll("\\p{M}", "");
        return padreId + "|" + sinTildes.toLowerCase(Locale.ROOT);
    }

    private static List<String[]> leerArchivo() throws IOException {
        InputStream entrada = CatalogoUbicaciones.class.getResourceAsStream(ARCHIVO);
        if (entrada == null) {
            throw new IOException("No se encontró " + ARCHIVO);
        }
        try (BufferedReader lector = new BufferedReader(new InputStreamReader(entrada, StandardCharsets.UTF_8))) {
            return lector.lines().skip(1).filter(linea -> !linea.isBlank()).map(linea -> linea.split(";")).toList();
        }
    }
}