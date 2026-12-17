package com.rent.rentas.controller;

import com.rent.rentas.model.Region;
import com.rent.rentas.model.Region.NombreRequest;
import com.rent.rentas.service.RegionService;
import jakarta.validation.Valid;
import org.springframework.validation.annotation.Validated;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@Validated
@RequestMapping("/api/ubicaciones/regiones")
public class RegionController {
    private final RegionService service;

    public RegionController(RegionService service) { this.service = service; }

    @GetMapping
    public List<Region> listar() { return service.listar(); }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Region crear(@Valid @RequestBody NombreRequest request) { return service.crear(request); }
}
