package com.rent.rentas.controller;

import com.rent.rentas.model.Usuario.RegistrationRequest;
import com.rent.rentas.model.Usuario.Response;
import com.rent.rentas.model.Usuario.UpdateRequest;
import com.rent.rentas.model.Usuario.LoginRequest;
import com.rent.rentas.model.Usuario.RefreshRequest;
import com.rent.rentas.model.Usuario.TokenResponse;
import com.rent.rentas.service.UsuarioService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
public class UsuarioController {

    private final UsuarioService service;

    public UsuarioController(UsuarioService service) {
        this.service = service;
    }

    @PostMapping("/usuarios")
    @ResponseStatus(HttpStatus.CREATED)
    public Response registrar(@Valid @RequestBody RegistrationRequest request) {
        return service.registrar(request);
    }

    @GetMapping("/usuarios/me")
    public Response obtener(Authentication authentication) {
        return service.obtener(authentication.getName());
    }

    @PutMapping("/usuarios/me")
    public Response actualizar(Authentication authentication, @Valid @RequestBody UpdateRequest request) {
        return service.actualizar(authentication.getName(), request);
    }

    @PostMapping("/auth/login")
    public TokenResponse iniciarSesion(@Valid @RequestBody LoginRequest request) {
        return service.iniciarSesion(request);
    }

    @PostMapping("/auth/refresh")
    public TokenResponse renovar(@Valid @RequestBody RefreshRequest request) {
        return service.renovar(request.refreshToken());
    }

    @PostMapping("/auth/logout")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void cerrarSesion(Authentication authentication) {
        service.cerrarSesion(authentication.getName());
    }
}
