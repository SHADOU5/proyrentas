package com.rent.rentas.service;

import com.rent.rentas.model.Distrito;
import com.rent.rentas.model.Provincia;
import com.rent.rentas.model.Region.NombreRequest;
import com.rent.rentas.repository.DistritoRepository;
import com.rent.rentas.repository.ProvinciaRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
@Transactional
public class DistritoService {
    private final DistritoRepository distritos;
    private final ProvinciaRepository provincias;

    public DistritoService(DistritoRepository distritos, ProvinciaRepository provincias) {
        this.distritos = distritos;
        this.provincias = provincias;
    }

    public List<Distrito> listar(Long provinciaId) {
        if (!provincias.existsById(provinciaId)) throw noEncontrada();
        return distritos.findByProvinciaIdOrderByNombre(provinciaId);
    }

    public Distrito crear(Long provinciaId, NombreRequest request) {
        Provincia provincia = provincias.findById(provinciaId).orElseThrow(DistritoService::noEncontrada);
        String nombre = request.nombre().trim();
        if (distritos.existsByNombreIgnoreCaseAndProvincia_Id(nombre, provinciaId)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "El distrito ya existe en esta provincia");
        }
        Distrito distrito = new Distrito();
        distrito.setNombre(nombre);
        distrito.setProvincia(provincia);
        return distritos.save(distrito);
    }

    private static ResponseStatusException noEncontrada() {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, "Provincia no encontrada");
    }
}
