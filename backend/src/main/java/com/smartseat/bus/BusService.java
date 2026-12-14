package com.smartseat.bus;

import com.smartseat.bus.BusDtos.*;
import com.smartseat.common.ApiException;
import com.smartseat.user.User;
import com.smartseat.user.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@Service
@RequiredArgsConstructor
public class BusService {

    private static final int SEATS_PER_ROW = 4;

    private static final int MAX_PHOTOS_PER_BUS = 8;

    private final BusRepository busRepository;
    private final UserRepository userRepository;
    private final PhotoStorage photoStorage;

    @Transactional(readOnly = true)
    public List<BusResponse> myBuses(Long operatorId) {
        return busRepository.findByOperatorIdOrderByCreatedAtDesc(operatorId).stream().map(BusResponse::from).toList();
    }

    @Transactional
    public BusResponse create(Long operatorId, BusRequest req) {
        if (busRepository.existsByRegistrationNumberIgnoreCase(req.registrationNumber())) {
            throw ApiException.conflict("A bus with this registration number already exists");
        }
        User operator = userRepository.findById(operatorId).orElseThrow(() -> ApiException.notFound("Operator"));
        Bus bus = Bus.builder()
                .operator(operator)
                .name(req.name().trim())
                .registrationNumber(req.registrationNumber().trim().toUpperCase())
                .busType(req.busType())
                .amenities(req.amenities())
                .build();
        generateSeats(bus, req.totalSeats());
        return BusResponse.from(busRepository.save(bus));
    }

    @Transactional
    public BusResponse addPhoto(Long operatorId, Long busId, MultipartFile file, BusPhoto.Kind kind, String caption) {
        Bus bus = ownedBus(operatorId, busId);
        if (bus.getPhotos().size() >= MAX_PHOTOS_PER_BUS) {
            throw ApiException.badRequest("A bus can have at most " + MAX_PHOTOS_PER_BUS + " photos");
        }
        String fileName = photoStorage.save(file);
        int order = (int) bus.getPhotos().stream().filter(p -> p.getKind() == kind).count();
        bus.getPhotos().add(BusPhoto.builder().bus(bus).kind(kind == null ? BusPhoto.Kind.EXTERIOR : kind)
                .fileName(fileName)
                .caption(caption == null || caption.isBlank() ? null : caption.trim().substring(0, Math.min(caption.trim().length(), 120)))
                .sortOrder(order).build());
        return BusResponse.from(busRepository.saveAndFlush(bus));
    }

    @Transactional
    public BusResponse deletePhoto(Long operatorId, Long busId, Long photoId) {
        Bus bus = ownedBus(operatorId, busId);
        BusPhoto photo = bus.getPhotos().stream().filter(p -> p.getId().equals(photoId)).findFirst()
                .orElseThrow(() -> ApiException.notFound("Photo"));
        bus.getPhotos().remove(photo);
        photoStorage.delete(photo.getFileName());
        return BusResponse.from(bus);
    }

    private Bus ownedBus(Long operatorId, Long busId) {
        Bus bus = busRepository.findById(busId).orElseThrow(() -> ApiException.notFound("Bus"));
        if (!bus.getOperator().getId().equals(operatorId)) {
            throw ApiException.forbidden("This bus does not belong to you");
        }
        return bus;
    }

    /** Column index of the middle seat in a five-seat back row (it sits where the aisle is). */
    public static final int BACK_MIDDLE_COLUMN = 4;

    /**
     * Seats are numbered 1..N row by row in a 2 + 2 layout. When N leaves one over (N = 4k + 1), the last row is a
     * five-seat back bench, as on most Indian coaches: the extra seat fills the aisle.
     */
    public static void generateSeats(Bus bus, int totalSeats) {
        boolean backBench = totalSeats >= 5 && totalSeats % SEATS_PER_ROW == 1;
        int regular = backBench ? totalSeats - 5 : totalSeats;
        for (int i = 0; i < regular; i++) {
            bus.getSeats().add(seat(bus, i + 1, i / SEATS_PER_ROW, i % SEATS_PER_ROW));
        }
        if (backBench) {
            int row = regular / SEATS_PER_ROW;
            int[] columns = {0, 1, BACK_MIDDLE_COLUMN, 2, 3}; // left to right
            for (int j = 0; j < 5; j++) {
                bus.getSeats().add(seat(bus, regular + j + 1, row, columns[j]));
            }
        }
    }

    public static Seat seat(Bus bus, int number, int row, int column) {
        return Seat.builder().bus(bus).seatNumber(String.valueOf(number)).rowIndex(row).columnIndex(column).build();
    }
}
