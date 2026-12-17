package com.rent.rentas.controller;

import com.rent.rentas.model.Provincia;
import com.rent.rentas.model.Region.NombreRequest;
import com.rent.rentas.service.ProvinciaService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Positive;
import org.springframework.validation.annotation.Validated;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@Validated
@RequestMapping("/api/ubicaciones/regiones/{regionId}/provincias")
public class ProvinciaController {
    private final ProvinciaService service;

    public ProvinciaController(ProvinciaService service) { this.service = service; }

    @GetMapping
    public List<Provincia> listar(@PathVariable("regionId") @Positive Long regionId) {
        return service.listar(regionId);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Provincia crear(@PathVariable("regionId") @Positive Long regionId, @Valid @RequestBody NombreRequest request) {
        return service.crear(regionId, request);
    }
}
