package com.smartseat.auth;

import com.smartseat.auth.AuthDtos.*;
import com.smartseat.common.ApiException;
import com.smartseat.security.AppUserPrincipal;
import com.smartseat.security.JwtService;
import com.smartseat.user.Role;
import com.smartseat.user.User;
import com.smartseat.user.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;

    @Transactional
    public AuthResponse register(RegisterRequest req) {
        if (userRepository.existsByEmailIgnoreCase(req.email())) {
            throw ApiException.conflict("An account with this email already exists");
        }
        Role role = req.role() == null ? Role.PASSENGER : req.role();
        if (role == Role.ADMIN) {
            throw ApiException.forbidden("Admin accounts cannot be created through sign-up");
        }
        if (role == Role.OPERATOR && (req.companyName() == null || req.companyName().isBlank())) {
            throw ApiException.badRequest("Company name is required for bus operators");
        }
        User user = User.builder()
                .fullName(req.fullName().trim())
                .email(req.email().trim().toLowerCase())
                .passwordHash(passwordEncoder.encode(req.password()))
                .phone(req.phone())
                .role(role)
                .companyName(role == Role.OPERATOR ? req.companyName().trim() : null)
                // operators wait for admin approval before they can publish trips
                .approved(role != Role.OPERATOR)
                .build();
        userRepository.save(user);
        return issue(user);
    }

    public AuthResponse login(LoginRequest req) {
        authenticationManager.authenticate(new UsernamePasswordAuthenticationToken(req.email(), req.password()));
        User user = userRepository.findByEmailIgnoreCase(req.email())
                .orElseThrow(() -> ApiException.notFound("User"));
        return issue(user);
    }

    public UserResponse me(Long userId) {
        return userRepository.findById(userId).map(UserResponse::from)
                .orElseThrow(() -> ApiException.notFound("User"));
    }

    private AuthResponse issue(User user) {
        return new AuthResponse(jwtService.generateToken(AppUserPrincipal.from(user)), UserResponse.from(user));
    }
}
