package com.smartseat.admin;

import com.smartseat.auth.AuthDtos.UserResponse;
import com.smartseat.booking.BookingRepository;
import com.smartseat.booking.BookingStatus;
import com.smartseat.common.ApiException;
import com.smartseat.route.RouteRepository;
import com.smartseat.route.StopRepository;
import com.smartseat.trip.TripRepository;
import com.smartseat.trip.TripStatus;
import com.smartseat.user.Role;
import com.smartseat.user.User;
import com.smartseat.user.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;

@Service
@RequiredArgsConstructor
public class AdminService {

    private final UserRepository userRepository;
    private final BookingRepository bookingRepository;
    private final TripRepository tripRepository;
    private final RouteRepository routeRepository;
    private final StopRepository stopRepository;

    public record PlatformStats(long passengers, long operators, long pendingOperators, long stops, long routes,
                                long scheduledTrips, long confirmedBookings, long cancelledBookings,
                                BigDecimal totalRevenue) {
    }

    @Transactional(readOnly = true)
    public PlatformStats stats() {
        List<User> operators = userRepository.findByRoleOrderByCreatedAtDesc(Role.OPERATOR);
        return new PlatformStats(
                userRepository.countByRole(Role.PASSENGER),
                operators.size(),
                operators.stream().filter(o -> !o.isApproved()).count(),
                stopRepository.count(),
                routeRepository.count(),
                tripRepository.countByStatus(TripStatus.SCHEDULED),
                bookingRepository.countByStatus(BookingStatus.CONFIRMED),
                bookingRepository.countByStatus(BookingStatus.CANCELLED),
                java.util.Objects.requireNonNullElse(bookingRepository.totalConfirmedRevenue(), BigDecimal.ZERO));
    }

    @Transactional(readOnly = true)
    public List<UserResponse> operators() {
        return userRepository.findByRoleOrderByCreatedAtDesc(Role.OPERATOR).stream().map(UserResponse::from).toList();
    }

    @Transactional
    public UserResponse setOperatorApproval(Long operatorId, boolean approved) {
        User user = userRepository.findById(operatorId).orElseThrow(() -> ApiException.notFound("Operator"));
        if (user.getRole() != Role.OPERATOR) {
            throw ApiException.badRequest("This user is not an operator");
        }
        user.setApproved(approved);
        return UserResponse.from(user);
    }
}
