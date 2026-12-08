package com.smartseat.auth;

import com.smartseat.user.Role;
import com.smartseat.user.User;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public final class AuthDtos {

    private AuthDtos() {
    }

    public record RegisterRequest(
            @NotBlank @Size(max = 80) String fullName,
            @NotBlank @Email String email,
            @NotBlank @Size(min = 6, max = 72, message = "must be at least 6 characters") String password,
            @Pattern(regexp = "^$|^[0-9+ -]{7,15}$", message = "is not a valid phone number") String phone,
            /** PASSENGER (default) or OPERATOR. Admins cannot self-register. */
            Role role,
            String companyName) {
    }

    public record LoginRequest(@NotBlank @Email String email, @NotBlank String password) {
    }

    public record UserResponse(Long id, String fullName, String email, String phone, Role role,
                               String companyName, boolean approved, String brandColor, String tagline) {
        public static UserResponse from(User u) {
            return new UserResponse(u.getId(), u.getFullName(), u.getEmail(), u.getPhone(), u.getRole(),
                    u.getCompanyName(), u.isApproved(), u.getBrandColor(), u.getTagline());
        }
    }

    public record AuthResponse(String token, UserResponse user) {
    }
}
