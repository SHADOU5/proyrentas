package com.rent.rentas.repository;

import com.rent.rentas.model.Habitacion;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface HabitacionRepository extends JpaRepository<Habitacion, Long> {

    @Query("""
            select h from Habitacion h
            where h.publicada = true
              and (h.suspendida is null or h.suspendida = false)
              and (h.propietario.bloqueado is null or h.propietario.bloqueado = false)
              and (:region is null or lower(h.distrito.provincia.region.nombre) = lower(:region))
              and (:provincia is null or lower(h.distrito.provincia.nombre) = lower(:provincia))
              and (:distrito is null or lower(h.distrito.nombre) = lower(:distrito))
            order by h.fechaCreacion desc
            """)
    List<Habitacion> buscarPublicadas(
            @Param("region") String region,
            @Param("provincia") String provincia,
            @Param("distrito") String distrito
    );

    List<Habitacion> findByPropietario_CorreoIgnoreCaseOrderByFechaCreacionDesc(String correo);

    List<Habitacion> findAllByOrderByFechaCreacionDesc();

    Optional<Habitacion> findByIdAndPropietario_CorreoIgnoreCase(Long id, String correo);
}