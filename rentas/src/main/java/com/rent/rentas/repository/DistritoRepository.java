package com.rent.rentas.repository;

import com.rent.rentas.model.Distrito;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface DistritoRepository extends JpaRepository<Distrito, Long> {
    List<Distrito> findByProvinciaIdOrderByNombre(Long provinciaId);
    boolean existsByNombreIgnoreCaseAndProvincia_Id(String nombre, Long provinciaId);
}
