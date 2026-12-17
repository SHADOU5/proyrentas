package com.rent.rentas.repository;

import com.rent.rentas.model.Region;
import org.springframework.data.jpa.repository.JpaRepository;

public interface RegionRepository extends JpaRepository<Region, Long> {
    boolean existsByNombreIgnoreCase(String nombre);
}
