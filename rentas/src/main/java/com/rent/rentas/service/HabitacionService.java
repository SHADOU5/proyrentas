package com.rent.rentas.service;

import com.rent.rentas.model.Habitacion;
import com.rent.rentas.model.Distrito;
import com.rent.rentas.model.Habitacion.Request;
import com.rent.rentas.model.Usuario;
import com.rent.rentas.repository.DistritoRepository;
import com.rent.rentas.repository.HabitacionRepository;
import com.rent.rentas.repository.UsuarioRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.UUID;

@Service
public class HabitacionService {

    private static final int MAX_FOTOS = 5;

    private final HabitacionRepository repository;
    private final DistritoRepository distritoRepository;
    private final UsuarioRepository usuarioRepository;
    private final Path carpetaFotos;

    public HabitacionService(HabitacionRepository repository, DistritoRepository distritoRepository,
                             UsuarioRepository usuarioRepository,
                             @Value("${app.fotos.carpeta:${user.home}/rentas-fotos}") String carpetaFotos) {
        this.repository = repository;
        this.distritoRepository = distritoRepository;
        this.usuarioRepository = usuarioRepository;
        this.carpetaFotos = Path.of(carpetaFotos).toAbsolutePath();
    }

    public List<Habitacion> buscarPublicadas(String region, String provincia, String distrito) {
        return repository.buscarPublicadas(normalizar(region), normalizar(provincia), normalizar(distrito));
    }

    public Habitacion obtenerPublicada(Long id) {
        Habitacion habitacion = repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Habitación no encontrada"));
        if (!habitacion.isPublicada() || habitacion.isSuspendida() || habitacion.getPropietario().isBloqueado()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Habitación no encontrada");
        }
        return habitacion;
    }

    public List<Habitacion> listarPropias(String correo) {
        return repository.findByPropietario_CorreoIgnoreCaseOrderByFechaCreacionDesc(correo);
    }

    public Habitacion crear(Request request, String correo) {
        Habitacion habitacion = new Habitacion();
        request.aplicarA(habitacion);
        habitacion.setDistrito(encontrarDistrito(request.distritoId()));
        habitacion.setPropietario(usuarioRepository.findByCorreoIgnoreCase(correo)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Usuario no encontrado")));
        return repository.save(habitacion);
    }

    public Habitacion actualizar(Long id, Request request, String correo) {
        Habitacion habitacion = encontrarGestionable(id, correo);
        request.aplicarA(habitacion);
        habitacion.setDistrito(encontrarDistrito(request.distritoId()));
        return repository.save(habitacion);
    }

    public Habitacion cambiarPublicacion(Long id, boolean publicada, String correo) {
        Habitacion habitacion = encontrarGestionable(id, correo);
        if (publicada && habitacion.isSuspendida()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "El administrador suspendió este anuncio");
        }
        habitacion.setPublicada(publicada);
        return repository.save(habitacion);
    }

    /** Solo para el administrador. */
    public List<Habitacion> listarTodas() {
        return repository.findAllByOrderByFechaCreacionDesc();
    }

    /** Solo para el administrador. Al suspender, el anuncio deja de estar publicado. */
    public Habitacion cambiarSuspension(Long id, boolean suspendida) {
        Habitacion habitacion = repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Habitación no encontrada"));
        habitacion.setSuspendida(suspendida);
        if (suspendida) {
            habitacion.setPublicada(false);
        }
        return repository.save(habitacion);
    }

    public void eliminar(Long id, String correo) {
        Habitacion habitacion = encontrarGestionable(id, correo);
        List<String> fotos = List.copyOf(habitacion.getFotos());
        repository.delete(habitacion);
        fotos.forEach(this::borrarArchivo);
    }

    public Habitacion agregarFoto(Long id, MultipartFile archivo, String correo) {
        Habitacion habitacion = encontrarGestionable(id, correo);
        if (habitacion.getFotos().size() >= MAX_FOTOS) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Solo se permiten " + MAX_FOTOS + " fotos por anuncio");
        }
        try {
            byte[] datos = archivo.getBytes();
            String nombre = UUID.randomUUID() + extensionDe(datos);
            Files.createDirectories(carpetaFotos);
            Files.write(carpetaFotos.resolve(nombre), datos);
            habitacion.getFotos().add(nombre);
            return repository.save(habitacion);
        } catch (IOException error) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "No se pudo guardar la foto", error);
        }
    }

    public Habitacion quitarFoto(Long id, String nombre, String correo) {
        Habitacion habitacion = encontrarGestionable(id, correo);
        if (!habitacion.getFotos().remove(nombre)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Foto no encontrada");
        }
        Habitacion guardada = repository.save(habitacion);
        borrarArchivo(nombre);
        return guardada;
    }

    public Resource leerFoto(String nombre) {
        Path archivo = carpetaFotos.resolve(nombre);
        if (!Files.isRegularFile(archivo)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Foto no encontrada");
        }
        return new FileSystemResource(archivo);
    }

    private void borrarArchivo(String nombre) {
        try {
            Files.deleteIfExists(carpetaFotos.resolve(nombre));
        } catch (IOException ignorado) {
            // El anuncio ya no usa la foto; si el archivo queda en el disco no afecta a nadie.
        }
    }

    /** Reconoce el tipo por el contenido, no por el nombre, para no guardar archivos que no sean fotos. */
    private static String extensionDe(byte[] d) {
        if (d.length > 12) {
            if ((d[0] & 0xFF) == 0xFF && (d[1] & 0xFF) == 0xD8 && (d[2] & 0xFF) == 0xFF) return ".jpg";
            if ((d[0] & 0xFF) == 0x89 && d[1] == 'P' && d[2] == 'N' && d[3] == 'G') return ".png";
            if (d[0] == 'R' && d[1] == 'I' && d[2] == 'F' && d[3] == 'F'
                    && d[8] == 'W' && d[9] == 'E' && d[10] == 'B' && d[11] == 'P') return ".webp";
        }
        throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "La foto debe ser JPG, PNG o WebP");
    }

    /** El administrador gestiona cualquier anuncio; los demás, solo los suyos. */
    private Habitacion encontrarGestionable(Long id, String correo) {
        boolean esAdmin = usuarioRepository.findByCorreoIgnoreCase(correo)
                .filter(usuario -> usuario.getRol() == Usuario.Rol.ADMIN)
                .isPresent();
        return (esAdmin ? repository.findById(id) : repository.findByIdAndPropietario_CorreoIgnoreCase(id, correo))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Habitación no encontrada"));
    }

    private String normalizar(String valor) {
        return valor == null || valor.isBlank() ? null : valor.trim();
    }

    private Distrito encontrarDistrito(Long id) {
        return distritoRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Distrito no encontrado"));
    }
}