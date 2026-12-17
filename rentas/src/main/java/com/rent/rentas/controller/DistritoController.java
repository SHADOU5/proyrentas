    
package com.rent.rentas.controller;

import com.rent.rentas.model.Distrito;
import com.rent.rentas.model.Region.NombreRequest;
import com.rent.rentas.service.DistritoService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Positive;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.validation.annotation.Validated;

import java.util.List;

@RestController
@Validated
@RequestMapping("/api/ubicaciones/provincias/{provinciaId}/distritos")
public class DistritoController {

    private final DistritoService service;

    public DistritoController(DistritoService service) {
        this.service = service;
    }

    @GetMapping
    public List<Distrito> listar(@PathVariable("provinciaId") @Positive Long provinciaId) {
        return service.listar(provinciaId);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Distrito crear(@PathVariable("provinciaId") @Positive Long provinciaId,
                          @Valid @RequestBody NombreRequest request) {
        return service.crear(provinciaId, request);
    }
}
