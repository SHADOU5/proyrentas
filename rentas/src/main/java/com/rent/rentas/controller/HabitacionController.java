package com.rent.rentas.controller;

import com.rent.rentas.model.Habitacion;
import com.rent.rentas.model.Habitacion.Request;
import com.rent.rentas.service.HabitacionService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import org.springframework.security.core.Authentication;

@Validated
@RestController
@RequestMapping("/api/habitaciones")
public class HabitacionController {

    private static final String NOMBRE_FOTO = "^[0-9a-f-]{36}\\.(jpg|png|webp)$";

    private final HabitacionService service;

    public HabitacionController(HabitacionService service) {
        this.service = service;
    }

    @GetMapping
    public List<Habitacion> buscar(
            @RequestParam(name = "region", required = false) @Size(max = 100) @Pattern(regexp = "^[\\p{L}0-9 .'-]*$") String region,
            @RequestParam(name = "provincia", required = false) @Size(max = 100) @Pattern(regexp = "^[\\p{L}0-9 .'-]*$") String provincia,
            @RequestParam(name = "distrito", required = false) @Size(max = 100) @Pattern(regexp = "^[\\p{L}0-9 .'-]*$") String distrito
    ) {
        return service.buscarPublicadas(region, provincia, distrito);
    }

    @GetMapping("/mias")
    public List<Habitacion> listarPropias(Authentication authentication) {
        return service.listarPropias(authentication.getName());
    }

    @GetMapping("/todas")
    public List<Habitacion> listarTodas() {
        return service.listarTodas();
    }

    @GetMapping("/{id}")
    public Habitacion obtener(@PathVariable @Positive Long id) {
        return service.obtenerPublicada(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Habitacion crear(Authentication authentication, @Valid @RequestBody Request request) {
        return service.crear(request, authentication.getName());
    }

    @PutMapping("/{id}")
    public Habitacion actualizar(Authentication authentication, @PathVariable @Positive Long id,
                                 @Valid @RequestBody Request request) {
        return service.actualizar(id, request, authentication.getName());
    }

    @PatchMapping("/{id}/publicacion")
    public Habitacion cambiarPublicacion(Authentication authentication, @PathVariable @Positive Long id,
                                         @Valid @RequestBody PublicacionRequest request) {
        return service.cambiarPublicacion(id, request.publicada(), authentication.getName());
    }

    @PatchMapping("/{id}/suspension")
    public Habitacion cambiarSuspension(@PathVariable("id") @Positive Long id,
                                        @Valid @RequestBody SuspensionRequest request) {
        return service.cambiarSuspension(id, request.suspendida());
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void eliminar(Authentication authentication, @PathVariable @Positive Long id) {
        service.eliminar(id, authentication.getName());
    }

    @PostMapping("/{id}/fotos")
    @ResponseStatus(HttpStatus.CREATED)
    public Habitacion agregarFoto(Authentication authentication, @PathVariable("id") @Positive Long id,
                                  @RequestParam("archivo") MultipartFile archivo) {
        return service.agregarFoto(id, archivo, authentication.getName());
    }

    @DeleteMapping("/{id}/fotos/{nombre}")
    public Habitacion quitarFoto(Authentication authentication, @PathVariable("id") @Positive Long id,
                                 @PathVariable("nombre") @Pattern(regexp = NOMBRE_FOTO) String nombre) {
        return service.quitarFoto(id, nombre, authentication.getName());
    }

    @GetMapping("/fotos/{nombre}")
    public ResponseEntity<Resource> verFoto(@PathVariable("nombre") @Pattern(regexp = NOMBRE_FOTO) String nombre) {
        String tipo = nombre.endsWith(".png") ? "image/png" : nombre.endsWith(".webp") ? "image/webp" : "image/jpeg";
        return ResponseEntity.ok().contentType(MediaType.parseMediaType(tipo)).body(service.leerFoto(nombre));
    }

    public record PublicacionRequest(@NotNull Boolean publicada) {
    }

    public record SuspensionRequest(@NotNull Boolean suspendida) {
    }
}