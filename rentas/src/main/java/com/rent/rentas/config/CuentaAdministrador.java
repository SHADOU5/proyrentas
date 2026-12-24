package com.rent.rentas.config;

import com.rent.rentas.model.Usuario;
import com.rent.rentas.repository.UsuarioRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.util.Locale;

/**
 * Crea la cuenta del administrador la primera vez, con los datos de secretos.properties.
 * Nadie puede registrarse como administrador desde la página.
 */
@Component
public class CuentaAdministrador implements ApplicationRunner {

    private final UsuarioRepository usuarios;
    private final PasswordEncoder passwordEncoder;
    private final String correo;
    private final String clave;

    public CuentaAdministrador(UsuarioRepository usuarios, PasswordEncoder passwordEncoder,
                               @Value("${app.admin.correo:}") String correo,
                               @Value("${app.admin.clave:}") String clave) {
        this.usuarios = usuarios;
        this.passwordEncoder = passwordEncoder;
        this.correo = correo.trim().toLowerCase(Locale.ROOT);
        this.clave = clave;
    }

    @Override
    public void run(ApplicationArguments args) {
        if (correo.isEmpty() || usuarios.existsByRol(Usuario.Rol.ADMIN)) {
            return;
        }
        if (clave.length() < 8) {
            throw new IllegalStateException("ADMIN_CLAVE debe tener al menos 8 caracteres");
        }
        Usuario admin = usuarios.findByCorreoIgnoreCase(correo).orElseGet(Usuario::new);
        if (admin.getId() == null) {
            admin.setNombre("Administrador");
            admin.setCorreo(correo);
        }
        admin.setClave(passwordEncoder.encode(clave));
        admin.setRol(Usuario.Rol.ADMIN);
        admin.setBloqueado(false);
        usuarios.save(admin);
        System.out.println("Cuenta de administrador lista: " + correo);
    }
}