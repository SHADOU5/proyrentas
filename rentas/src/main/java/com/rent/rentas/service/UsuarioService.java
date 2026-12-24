package com.rent.rentas.service;

import com.rent.rentas.model.Usuario;
import com.rent.rentas.model.Usuario.RegistrationRequest;
import com.rent.rentas.model.Usuario.Response;
import com.rent.rentas.model.Usuario.UpdateRequest;
import com.rent.rentas.repository.UsuarioRepository;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.security.SecureRandom;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.Base64;
import java.util.HexFormat;
import java.util.List;
import java.util.Locale;

@Service
public class UsuarioService {

    private final UsuarioRepository repository;
    private final PasswordEncoder passwordEncoder;
    private final JwtEncoder jwtEncoder;
    private final SecureRandom secureRandom = new SecureRandom();
    private static final Duration ACCESS_LIFETIME = Duration.ofMinutes(15);
    private static final Duration REFRESH_LIFETIME = Duration.ofDays(7);

    public UsuarioService(UsuarioRepository repository, PasswordEncoder passwordEncoder, JwtEncoder jwtEncoder) {
        this.repository = repository;
        this.passwordEncoder = passwordEncoder;
        this.jwtEncoder = jwtEncoder;
    }

    @Transactional
    public Response registrar(RegistrationRequest request) {
        String correo = normalizarCorreo(request.correo());
        if (repository.existsByCorreoIgnoreCase(correo)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Ya existe una cuenta con ese correo");
        }

        Usuario usuario = new Usuario();
        aplicar(usuario, request);
        usuario.setCorreo(correo);
        usuario.setClave(passwordEncoder.encode(request.clave()));
        return Response.desde(repository.save(usuario));
    }

    public Response obtener(String correo) {
        return Response.desde(encontrarPorCorreo(correo));
    }

    @Transactional
    public Response actualizar(String correoActual, UpdateRequest request) {
        Usuario usuario = encontrarPorCorreo(correoActual);
        String correo = normalizarCorreo(request.correo());
        boolean cambioCorreo = !usuario.getCorreo().equalsIgnoreCase(correo);
        if (cambioCorreo && repository.existsByCorreoIgnoreCase(correo)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Ya existe una cuenta con ese correo");
        }
        aplicar(usuario, request);
        usuario.setCorreo(correo);
        boolean cambioClave = request.clave() != null && !request.clave().isBlank();
        if (cambioClave) {
            usuario.setClave(passwordEncoder.encode(request.clave()));
        }
        if (cambioClave || cambioCorreo) {
            usuario.setRefreshTokenHash(null);
            usuario.setRefreshTokenExpira(null);
        }
        return Response.desde(repository.save(usuario));
    }

    @Transactional
    public Usuario.TokenResponse iniciarSesion(Usuario.LoginRequest request) {
        Usuario usuario = repository.findByCorreoIgnoreCase(normalizarCorreo(request.correo()))
                .filter(cuenta -> passwordEncoder.matches(request.clave(), cuenta.getClave()))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Correo o contraseña incorrectos"));
        if (usuario.isBloqueado()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Tu cuenta está bloqueada. Comunícate con el administrador");
        }
        return emitirTokens(usuario);
    }

    @Transactional
    public Usuario.TokenResponse renovar(String refreshToken) {
        Usuario usuario = repository.findByRefreshTokenHash(hash(refreshToken))
                .filter(cuenta -> !cuenta.isBloqueado() && cuenta.getRefreshTokenExpira() != null
                        && cuenta.getRefreshTokenExpira().isAfter(LocalDateTime.now(ZoneOffset.UTC)))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Refresh token inválido o vencido"));
        return emitirTokens(usuario);
    }

    @Transactional
    public void cerrarSesion(String correo) {
        Usuario usuario = encontrarPorCorreo(correo);
        usuario.setRefreshTokenHash(null);
        usuario.setRefreshTokenExpira(null);
        repository.save(usuario);
    }

    /** Solo para el administrador. */
    public List<Response> listar() {
        return repository.findAllByOrderByFechaRegistroDesc().stream().map(Response::desde).toList();
    }

    /** Solo para el administrador. Al bloquear, la sesión de esa cuenta deja de servir. */
    @Transactional
    public Response cambiarBloqueo(Long id, boolean bloqueado) {
        Usuario usuario = repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Usuario no encontrado"));
        if (usuario.getRol() == Usuario.Rol.ADMIN) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "No se puede bloquear a un administrador");
        }
        usuario.setBloqueado(bloqueado);
        if (bloqueado) {
            usuario.setRefreshTokenHash(null);
            usuario.setRefreshTokenExpira(null);
        }
        return Response.desde(repository.save(usuario));
    }

    private Usuario.TokenResponse emitirTokens(Usuario usuario) {
        Instant ahora = Instant.now();
        Instant expiraAcceso = ahora.plus(ACCESS_LIFETIME);
        JwtClaimsSet claims = JwtClaimsSet.builder()
                .issuer("rentas-api")
                .subject(usuario.getCorreo())
                .issuedAt(ahora)
                .expiresAt(expiraAcceso)
                .claim("role", usuario.getRol().name())
                .build();
        JwsHeader header = JwsHeader.with(MacAlgorithm.HS256).build();
        String accessToken = jwtEncoder.encode(JwtEncoderParameters.from(header, claims)).getTokenValue();

        byte[] bytes = new byte[48];
        secureRandom.nextBytes(bytes);
        String refreshToken = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        usuario.setRefreshTokenHash(hash(refreshToken));
        usuario.setRefreshTokenExpira(LocalDateTime.ofInstant(ahora.plus(REFRESH_LIFETIME), ZoneOffset.UTC));
        repository.save(usuario);

        return new Usuario.TokenResponse(accessToken, refreshToken, "Bearer",
                ACCESS_LIFETIME.toSeconds(), REFRESH_LIFETIME.toSeconds());
    }

    private String hash(String token) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256").digest(token.getBytes(java.nio.charset.StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException impossible) {
            throw new IllegalStateException("No se pudo generar el hash del token", impossible);
        }
    }

    private Usuario encontrarPorCorreo(String correo) {
        return repository.findByCorreoIgnoreCase(normalizarCorreo(correo))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Usuario no encontrado"));
    }

    private void aplicar(Usuario usuario, RegistrationRequest request) {
        usuario.setNombre(request.nombre().trim());
        usuario.setTelefono(request.telefono() == null ? null : request.telefono().trim());
    }

    private void aplicar(Usuario usuario, UpdateRequest request) {
        usuario.setNombre(request.nombre().trim());
        usuario.setTelefono(request.telefono() == null ? null : request.telefono().trim());
    }

    private String normalizarCorreo(String correo) {
        return correo.trim().toLowerCase(Locale.ROOT);
    }
}