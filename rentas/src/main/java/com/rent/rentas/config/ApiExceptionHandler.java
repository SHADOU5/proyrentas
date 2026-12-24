package com.rent.rentas.config;

import jakarta.validation.ConstraintViolationException;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;

@RestControllerAdvice
public class ApiExceptionHandler {

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ApiError> manejarCamposInvalidos(MethodArgumentNotValidException exception) {
        Map<String, String> errores = new LinkedHashMap<>();
        exception.getBindingResult().getFieldErrors().forEach(error ->
                errores.putIfAbsent(error.getField(), error.getDefaultMessage()));
        return respuesta(HttpStatus.BAD_REQUEST, "Hay campos inválidos", errores);
    }

    @ExceptionHandler(ConstraintViolationException.class)
    public ResponseEntity<ApiError> manejarParametrosInvalidos(ConstraintViolationException exception) {
        Map<String, String> errores = new LinkedHashMap<>();
        exception.getConstraintViolations().forEach(error ->
                errores.putIfAbsent(error.getPropertyPath().toString(), error.getMessage()));
        return respuesta(HttpStatus.BAD_REQUEST, "Hay parámetros inválidos", errores);
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<ApiError> manejarJsonInvalido() {
        return respuesta(HttpStatus.BAD_REQUEST, "El cuerpo JSON está vacío o tiene un formato incorrecto", Map.of());
    }

    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    public ResponseEntity<ApiError> manejarTipoInvalido(MethodArgumentTypeMismatchException exception) {
        return respuesta(HttpStatus.BAD_REQUEST, "Hay parámetros inválidos",
                Map.of(exception.getName(), "tiene un formato incorrecto"));
    }

    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<ApiError> manejarEstado(ResponseStatusException exception) {
        HttpStatus status = HttpStatus.valueOf(exception.getStatusCode().value());
        String mensaje = exception.getReason() == null ? status.getReasonPhrase() : exception.getReason();
        return respuesta(status, mensaje, Map.of());
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<ApiError> manejarDuplicados() {
        return respuesta(HttpStatus.CONFLICT, "El registro ya existe o tiene datos relacionados", Map.of());
    }

    private ResponseEntity<ApiError> respuesta(HttpStatus status, String mensaje, Map<String, String> detalles) {
        return ResponseEntity.status(status)
                .body(new ApiError(Instant.now(), status.value(), mensaje, detalles));
    }

    public record ApiError(Instant fecha, int estado, String mensaje, Map<String, String> detalles) {}
}