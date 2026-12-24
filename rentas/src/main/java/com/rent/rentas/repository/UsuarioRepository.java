package com.rent.rentas.repository;

import com.rent.rentas.model.Usuario;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface UsuarioRepository extends JpaRepository<Usuario, Long> {
    boolean existsByCorreoIgnoreCase(String correo);
    boolean existsByRol(Usuario.Rol rol);
    List<Usuario> findAllByOrderByFechaRegistroDesc();
    Optional<Usuario> findByCorreoIgnoreCase(String correo);
    Optional<Usuario> findByRefreshTokenHash(String refreshTokenHash);
}