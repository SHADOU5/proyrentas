package com.rent.rentas.model;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OrderColumn;
import jakarta.persistence.Table;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import jakarta.validation.constraints.NotNull;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "habitaciones")
public class Habitacion {

    public enum Tipo { CUARTO, DEPARTAMENTO, MINIDEPARTAMENTO, CASA }

    public record Request(
            @NotBlank @Size(max = 120) String titulo,
            @NotBlank @Size(max = 2000) String descripcion,
            @NotNull @DecimalMin("0.01") @Digits(integer = 8, fraction = 2) BigDecimal precioMensual,
            @NotNull @Positive Long distritoId,
            @Size(max = 250) String direccion,
            @NotBlank @Size(max = 30) @Pattern(regexp = "^[+0-9() .-]{7,30}$") String telefonoContacto,
            @Positive @Max(20) Integer cantidadCamas,
            @Size(max = 500) @Pattern(regexp = "^https?://\\S+$") String urlImagen,
            Tipo tipo
    ) {
        public void aplicarA(Habitacion habitacion) {
            habitacion.setTitulo(titulo.trim());
            habitacion.setDescripcion(descripcion.trim());
            habitacion.setPrecioMensual(precioMensual);
            habitacion.setDireccion(direccion == null ? null : direccion.trim());
            habitacion.setTelefonoContacto(telefonoContacto.trim());
            habitacion.setCantidadCamas(cantidadCamas);
            habitacion.setUrlImagen(urlImagen == null ? null : urlImagen.trim());
            habitacion.setTipo(tipo);
        }
    }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotBlank
    @Size(max = 120)
    @Column(nullable = false, length = 120)
    private String titulo;

    @NotBlank
    @Size(max = 2000)
    @Column(nullable = false, length = 2000)
    private String descripcion;

    @NotNull
    @DecimalMin(value = "0.01")
    @Digits(integer = 8, fraction = 2)
    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal precioMensual;

    @NotNull
    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "distrito_id", nullable = false)
    private Distrito distrito;

    // La búsqueda es pública: del propietario solo se muestran el id y el nombre.
    @JsonIgnoreProperties({"correo", "telefono", "fechaRegistro", "rol", "bloqueado"})
    @NotNull
    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "usuario_id", nullable = false)
    private Usuario propietario;

    @Size(max = 250)
    @Column(length = 250)
    private String direccion;

    @NotBlank
    @Size(max = 30)
    @Pattern(regexp = "^[+0-9() .-]{7,30}$")
    @Column(nullable = false, length = 30)
    private String telefonoContacto;

    @Positive
    @Max(20)
    private Integer cantidadCamas;

    @Size(max = 500)
    @Pattern(regexp = "^https?://\\S+$")
    @Column(length = 500)
    private String urlImagen;

    // Si está vacío (anuncios antiguos), se considera un cuarto.
    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(length = 20)
    private Tipo tipo;

    // Nombres de los archivos de foto, en el orden en que se subieron.
    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "habitacion_fotos", joinColumns = @JoinColumn(name = "habitacion_id"))
    @OrderColumn(name = "posicion")
    @Column(name = "archivo", nullable = false, length = 60)
    private List<String> fotos = new ArrayList<>();

    @Column(nullable = false)
    private boolean publicada = false;

    // La cambia el administrador: mientras sea true, el propietario no puede publicar.
    private Boolean suspendida;

    @Column(nullable = false, updatable = false)
    private LocalDateTime fechaCreacion = LocalDateTime.now();

    public Habitacion() {
    }

    public Long getId() { return id; }
    public String getTitulo() { return titulo; }
    public void setTitulo(String titulo) { this.titulo = titulo; }
    public String getDescripcion() { return descripcion; }
    public void setDescripcion(String descripcion) { this.descripcion = descripcion; }
    public BigDecimal getPrecioMensual() { return precioMensual; }
    public void setPrecioMensual(BigDecimal precioMensual) { this.precioMensual = precioMensual; }
    public Distrito getDistrito() { return distrito; }
    public void setDistrito(Distrito distrito) { this.distrito = distrito; }
    public Usuario getPropietario() { return propietario; }
    public void setPropietario(Usuario propietario) { this.propietario = propietario; }
    public String getDireccion() { return direccion; }
    public void setDireccion(String direccion) { this.direccion = direccion; }
    public String getTelefonoContacto() { return telefonoContacto; }
    public void setTelefonoContacto(String telefonoContacto) { this.telefonoContacto = telefonoContacto; }
    public Integer getCantidadCamas() { return cantidadCamas; }
    public void setCantidadCamas(Integer cantidadCamas) { this.cantidadCamas = cantidadCamas; }
    public String getUrlImagen() { return urlImagen; }
    public void setUrlImagen(String urlImagen) { this.urlImagen = urlImagen; }
    public Tipo getTipo() { return tipo == null ? Tipo.CUARTO : tipo; }
    public void setTipo(Tipo tipo) { this.tipo = tipo; }
    public List<String> getFotos() { return fotos; }
    public boolean isPublicada() { return publicada; }
    public void setPublicada(boolean publicada) { this.publicada = publicada; }
    public boolean isSuspendida() { return Boolean.TRUE.equals(suspendida); }
    public void setSuspendida(boolean suspendida) { this.suspendida = suspendida; }
    public LocalDateTime getFechaCreacion() { return fechaCreacion; }
}