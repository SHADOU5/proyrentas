package com.rent.rentas.repository;

import com.rent.rentas.model.Provincia;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ProvinciaRepository extends JpaRepository<Provincia, Long> {
    List<Provincia> findByRegionIdOrderByNombre(Long regionId);
    boolean existsByNombreIgnoreCaseAndRegion_Id(String nombre, Long regionId);
}
