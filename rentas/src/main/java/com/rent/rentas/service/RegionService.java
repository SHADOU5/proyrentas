package com.rent.rentas.service;

import com.rent.rentas.model.Region;
import com.rent.rentas.model.Region.NombreRequest;
import com.rent.rentas.repository.RegionRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
@Transactional
public class RegionService {
    private final RegionRepository repository;

    public RegionService(RegionRepository repository) { this.repository = repository; }

    public List<Region> listar() { return repository.findAll(); }

    public Region crear(NombreRequest request) {
        String nombre = request.nombre().trim();
        if (repository.existsByNombreIgnoreCase(nombre)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "La región ya existe");
        }
        Region region = new Region();
        region.setNombre(nombre);
        return repository.save(region);
    }
}
