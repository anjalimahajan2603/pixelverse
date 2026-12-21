package com.pixelverse.service;

import com.pixelverse.dto.AuthDtos.AuthResponse;
import com.pixelverse.dto.AuthDtos.LoginRequest;
import com.pixelverse.dto.AuthDtos.RegisterRequest;
import com.pixelverse.dto.AuthDtos.UserSummary;
import com.pixelverse.entity.User;
import com.pixelverse.exception.ApiException;
import com.pixelverse.repository.UserRepository;
import com.pixelverse.security.JwtService;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Locale;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public AuthService(UserRepository userRepository, PasswordEncoder passwordEncoder, JwtService jwtService) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        String username = request.username().trim();
        String email = request.email().trim().toLowerCase(Locale.ROOT);
        if (userRepository.existsByUsername(username)) {
            throw ApiException.conflict("That username is already taken");
        }
        if (userRepository.existsByEmail(email)) {
            throw ApiException.conflict("That email is already registered");
        }

        User user = new User();
        user.setUsername(username);
        user.setEmail(email);
        user.setPasswordHash(passwordEncoder.encode(request.password()));
        userRepository.save(user);
        return authResponse(user);
    }

    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest request) {
        String identifier = request.identifier().trim();
        User user = userRepository
                .findByUsernameOrEmail(identifier, identifier.toLowerCase(Locale.ROOT))
                .orElseThrow(() -> ApiException.unauthorized("Invalid credentials"));
        if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            throw ApiException.unauthorized("Invalid credentials");
        }
        return authResponse(user);
    }

    public UserSummary toSummary(User user) {
        return new UserSummary(user.getId(), user.getUsername(), user.getDisplayName(), user.getBio(),
                user.getLocation(), user.getSpecialty(), user.getWebsiteUrl(), user.getInstagramHandle(),
                user.getAvatarUrl(), user.getCoverUrl(), user.getCreatedAt());
    }

    private AuthResponse authResponse(User user) {
        String token = jwtService.generateToken(user.getId(), user.getUsername());
        return new AuthResponse(token, toSummary(user));
    }
}
