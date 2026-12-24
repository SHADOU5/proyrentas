package com.rent.rentas.model;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.LocalDateTime;

@Entity
@Table(name = "usuarios")
public class Usuario {

    public enum Rol { PROPIETARIO, ADMIN }

    public record RegistrationRequest(
            @NotBlank @Size(max = 100) String nombre,
            @NotBlank @Email @Size(max = 160) String correo,
            @NotBlank @Size(min = 8, max = 72) String clave,
            @Size(max = 30) @Pattern(regexp = "^[+0-9() .-]{7,30}$") String telefono
    ) {}

    public record UpdateRequest(
            @NotBlank @Size(max = 100) String nombre,
            @NotBlank @Email @Size(max = 160) String correo,
            @Size(min = 8, max = 72) String clave,
            @Size(max = 30) @Pattern(regexp = "^[+0-9() .-]{7,30}$") String telefono
    ) {}

    public record LoginRequest(
            @NotBlank @Email @Size(max = 160) String correo,
            @NotBlank @Size(max = 72) String clave
    ) {}

    public record RefreshRequest(@NotBlank @Size(max = 200) String refreshToken) {}

    public record TokenResponse(String accessToken, String refreshToken, String tokenType,
                                long expiresIn, long refreshExpiresIn) {}

    public record Response(Long id, String nombre, String correo, String telefono, LocalDateTime fechaRegistro,
                           Rol rol, boolean bloqueado) {
        public static Response desde(Usuario usuario) {
            return new Response(usuario.getId(), usuario.getNombre(), usuario.getCorreo(),
                    usuario.getTelefono(), usuario.getFechaRegistro(),
                    usuario.getRol(), usuario.isBloqueado());
        }
    }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotBlank
    @Size(max = 100)
    @Column(nullable = false, length = 100)
    private String nombre;

    @NotBlank
    @Email
    @Size(max = 160)
    @Column(nullable = false, unique = true, length = 160)
    private String correo;

    @NotBlank
    @Size(max = 100)
    @Column(nullable = false, length = 100)
    private String clave;

    @Size(max = 30)
    @Pattern(regexp = "^[+0-9() .-]{7,30}$")
    @Column(length = 30)
    private String telefono;

    // Si está vacío (cuentas antiguas), es un propietario.
    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(length = 20)
    private Rol rol;

    private Boolean bloqueado;

    @Column(length = 64)
    private String refreshTokenHash;

    private LocalDateTime refreshTokenExpira;

    @Column(nullable = false, updatable = false)
    private LocalDateTime fechaRegistro;

    public Usuario() {
    }

    @PrePersist
    void alCrear() {
        if (fechaRegistro == null) fechaRegistro = LocalDateTime.now();
    }

    public Long getId() { return id; }
    public String getNombre() { return nombre; }
    public void setNombre(String nombre) { this.nombre = nombre; }
    public String getCorreo() { return correo; }
    public void setCorreo(String correo) { this.correo = correo; }
    @JsonIgnore
    public String getClave() { return clave; }
    public void setClave(String clave) { this.clave = clave; }
    public String getTelefono() { return telefono; }
    public void setTelefono(String telefono) { this.telefono = telefono; }
    public Rol getRol() { return rol == null ? Rol.PROPIETARIO : rol; }
    public void setRol(Rol rol) { this.rol = rol; }
    public boolean isBloqueado() { return Boolean.TRUE.equals(bloqueado); }
    public void setBloqueado(boolean bloqueado) { this.bloqueado = bloqueado; }
    @JsonIgnore
    public String getRefreshTokenHash() { return refreshTokenHash; }
    public void setRefreshTokenHash(String refreshTokenHash) { this.refreshTokenHash = refreshTokenHash; }
    @JsonIgnore
    public LocalDateTime getRefreshTokenExpira() { return refreshTokenExpira; }
    public void setRefreshTokenExpira(LocalDateTime refreshTokenExpira) { this.refreshTokenExpira = refreshTokenExpira; }
    public LocalDateTime getFechaRegistro() { return fechaRegistro; }
}