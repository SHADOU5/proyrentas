package com.rent.rentas.repository;

import com.rent.rentas.model.Usuario;
import org.springframework.data.jpa.repository.JpaRepository;

public interface UsuarioRepository extends JpaRepository<Usuario, Long> {
    boolean existsByCorreoIgnoreCase(String correo);
    java.util.Optional<Usuario> findByCorreoIgnoreCase(String correo);
    java.util.Optional<Usuario> findByRefreshTokenHash(String refreshTokenHash);
}
