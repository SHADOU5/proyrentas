package com.rent.rentas.service;

import com.rent.rentas.model.Provincia;
import com.rent.rentas.model.Region;
import com.rent.rentas.model.Region.NombreRequest;
import com.rent.rentas.repository.ProvinciaRepository;
import com.rent.rentas.repository.RegionRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
@Transactional
public class ProvinciaService {
    private final ProvinciaRepository provincias;
    private final RegionRepository regiones;

    public ProvinciaService(ProvinciaRepository provincias, RegionRepository regiones) {
        this.provincias = provincias;
        this.regiones = regiones;
    }

    public List<Provincia> listar(Long regionId) {
        if (!regiones.existsById(regionId)) throw noEncontrada();
        return provincias.findByRegionIdOrderByNombre(regionId);
    }

    public Provincia crear(Long regionId, NombreRequest request) {
        Region region = regiones.findById(regionId).orElseThrow(ProvinciaService::noEncontrada);
        String nombre = request.nombre().trim();
        if (provincias.existsByNombreIgnoreCaseAndRegion_Id(nombre, regionId)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "La provincia ya existe en esta región");
        }
        Provincia provincia = new Provincia();
        provincia.setNombre(nombre);
        provincia.setRegion(region);
        return provincias.save(provincia);
    }

    private static ResponseStatusException noEncontrada() {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, "Región no encontrada");
    }
}
