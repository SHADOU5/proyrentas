package com.rent.rentas.service;

import com.rent.rentas.model.Habitacion;
import com.rent.rentas.model.Distrito;
import com.rent.rentas.model.Habitacion.Request;
import com.rent.rentas.model.Usuario;
import com.rent.rentas.repository.DistritoRepository;
import com.rent.rentas.repository.HabitacionRepository;
import com.rent.rentas.repository.UsuarioRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
public class HabitacionService {

    private final HabitacionRepository repository;
    private final DistritoRepository distritoRepository;
    private final UsuarioRepository usuarioRepository;

    public HabitacionService(HabitacionRepository repository, DistritoRepository distritoRepository,
                             UsuarioRepository usuarioRepository) {
        this.repository = repository;
        this.distritoRepository = distritoRepository;
        this.usuarioRepository = usuarioRepository;
    }

    public List<Habitacion> buscarPublicadas(String region, String provincia, String distrito) {
        return repository.buscarPublicadas(normalizar(region), normalizar(provincia), normalizar(distrito));
    }

    public Habitacion obtenerPublicada(Long id) {
        Habitacion habitacion = repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Habitación no encontrada"));
        if (!habitacion.isPublicada()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Habitación no encontrada");
        }
        return habitacion;
    }

    public List<Habitacion> listarPropias(String correo) {
        return repository.findByPropietario_CorreoIgnoreCaseOrderByFechaCreacionDesc(correo);
    }

    public Habitacion crear(Request request, String correoPropietario) {
        Habitacion habitacion = new Habitacion();
        request.aplicarA(habitacion);
        asignarRelaciones(habitacion, request, correoPropietario);
        return repository.save(habitacion);
    }

    public Habitacion actualizar(Long id, Request request, String correoPropietario) {
        Habitacion habitacion = encontrarPropia(id, correoPropietario);
        request.aplicarA(habitacion);
        asignarRelaciones(habitacion, request, correoPropietario);
        return repository.save(habitacion);
    }

    public Habitacion cambiarPublicacion(Long id, boolean publicada, String correoPropietario) {
        Habitacion habitacion = encontrarPropia(id, correoPropietario);
        habitacion.setPublicada(publicada);
        return repository.save(habitacion);
    }

    public void eliminar(Long id, String correoPropietario) {
        Habitacion habitacion = encontrarPropia(id, correoPropietario);
        repository.delete(habitacion);
    }

    private Habitacion encontrarPropia(Long id, String correoPropietario) {
        return repository.findByIdAndPropietario_CorreoIgnoreCase(id, correoPropietario)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Habitación no encontrada"));
    }

    private String normalizar(String valor) {
        return valor == null || valor.isBlank() ? null : valor.trim();
    }

    private void asignarRelaciones(Habitacion habitacion, Request request, String correoPropietario) {
        Distrito distrito = distritoRepository.findById(request.distritoId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Distrito no encontrado"));
        Usuario usuario = usuarioRepository.findByCorreoIgnoreCase(correoPropietario)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Usuario no encontrado"));
        habitacion.setDistrito(distrito);
        habitacion.setPropietario(usuario);
    }
}
