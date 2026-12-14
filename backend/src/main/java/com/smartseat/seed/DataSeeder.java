package com.smartseat.seed;

import com.smartseat.booking.Booking;
import com.smartseat.booking.BookingLeg;
import com.smartseat.booking.BookingRepository;
import com.smartseat.booking.BookingStatus;
import com.smartseat.bus.Bus;
import com.smartseat.bus.BusRepository;
import com.smartseat.bus.BusPhoto;
import com.smartseat.bus.BusService;
import com.smartseat.bus.BusType;
import com.smartseat.bus.Seat;
import com.smartseat.route.*;
import com.smartseat.trip.FareCalculator;
import com.smartseat.trip.Trip;
import com.smartseat.trip.TripRepository;
import com.smartseat.user.Role;
import com.smartseat.user.User;
import com.smartseat.user.UserRepository;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.temporal.ChronoUnit;
import java.util.*;

/**
 * Fills an empty database with a realistic demo: five routes on real North Indian highways, four fictional
 * operators with their own brand colours,
 * a week of trips and some bookings that show seats being resold across segments.
 *
 * Demo logins (password in brackets):
 *   admin@smartseat.in (admin123), operator@smartseat.in (operator123, Doaba Coach Lines),
 *   passenger@smartseat.in (passenger123). Other operators: panjaab@, sardar@, shivalik@ (operator123).
 */
@Component
@RequiredArgsConstructor
public class DataSeeder implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DataSeeder.class);

    private final UserRepository userRepository;
    private final StopRepository stopRepository;
    private final RouteRepository routeRepository;
    private final BusRepository busRepository;
    private final TripRepository tripRepository;
    private final BookingRepository bookingRepository;
    private final PasswordEncoder passwordEncoder;
    private final FareCalculator fareCalculator;
    private final FleetExpansion fleetExpansion;

    @Value("${app.seed.enabled}")
    private boolean enabled;

    private final Random random = new Random(42);
    private int pnrCounter = 1000;

    @Override
    @Transactional
    public void run(String... args) {
        if (!enabled) {
            return;
        }
        if (userRepository.count() > 0) {
            refreshDemoPhotos();
            fleetExpansion.apply();
            return;
        }
        log.info("Seeding demo data...");

        user("Platform Admin", "admin@smartseat.in", "admin123", Role.ADMIN, null, true);
        // Fictional operators with their own brand colours (used for bus liveries in the UI)
        User doaba = operator("Harpreet Gill", "operator@smartseat.in", "Doaba Coach Lines", "#8B1E3F",
                "Jalandhar-based coaches linking Delhi, Chandigarh and Amritsar", true);
        User panjAab = operator("Jasleen Bedi", "panjaab@smartseat.in", "Panj Aab Travels", "#1E4FA0",
                "Overnight multi-axle Volvos and day coaches across Punjab", true);
        User sardar = operator("Manpreet Brar", "sardar@smartseat.in", "Sardar Highways", "#C2410C",
                "Everyday fares from Chandigarh to the Malwa belt", true);
        User shivalik = operator("Rohit Verma", "shivalik@smartseat.in", "Shivalik Coachlines", "#0F5E3C",
                "Delhi to Chandigarh every few hours", true);
        operator("Kamal Rana", "majha@smartseat.in", "Majha Express", "#6D28D9",
                "New operator waiting for approval", false);
        User passenger = user("Aman Sharma", "passenger@smartseat.in", "passenger123", Role.PASSENGER, null, true);
        List<User> riders = new ArrayList<>();
        String[] names = {"Simran Kaur", "Arjun Mehta", "Neha Bansal", "Gurpreet Singh", "Priya Malhotra", "Vikram Sidhu"};
        for (int i = 0; i < names.length; i++) {
            riders.add(user(names[i], "rider" + (i + 1) + "@smartseat.in", "passenger123", Role.PASSENGER, null, true));
        }

        // Real cities and public bus stands; distances and running times are typical for these highways.
        Map<String, Stop> s = new HashMap<>();
        stop(s, "Delhi ISBT Kashmere Gate", "Delhi", "DEL");
        stop(s, "Panipat Bus Stand", "Panipat", "PNP");
        stop(s, "Karnal Bus Stand", "Karnal", "KNL");
        stop(s, "Ambala Cantt Bus Stand", "Ambala", "AMB");
        stop(s, "Rajpura Bus Stand", "Rajpura", "RJP");
        stop(s, "Chandigarh ISBT Sector 43", "Chandigarh", "CHD");
        stop(s, "Kharar Bus Stand", "Kharar", "KHR");
        stop(s, "Ludhiana Bus Stand", "Ludhiana", "LDH");
        stop(s, "Phagwara Bus Stand", "Phagwara", "PGW");
        stop(s, "Jalandhar Bus Stand", "Jalandhar", "JUC");
        stop(s, "Amritsar ISBT", "Amritsar", "ASR");
        stop(s, "Patiala Bus Stand", "Patiala", "PTA");
        stop(s, "Sangrur Bus Stand", "Sangrur", "SGR");
        stop(s, "Barnala Bus Stand", "Barnala", "BNL");
        stop(s, "Bathinda Bus Stand", "Bathinda", "BTI");
        stop(s, "Rupnagar (Ropar) Bus Stand", "Ropar", "ROP");
        stop(s, "Garhshankar Bus Stand", "Garhshankar", "GSR");
        stop(s, "Hoshiarpur Bus Stand", "Hoshiarpur", "HSP");
        stop(s, "Dasuya Bus Stand", "Dasuya", "DSY");
        stop(s, "Mukerian Bus Stand", "Mukerian", "MKN");
        stop(s, "Pathankot Bus Stand", "Pathankot", "PTK");

        Route chdAsr = route("Chandigarh – Amritsar", s,
                new Object[][]{{"CHD", 0, 0}, {"KHR", 15, 30}, {"LDH", 105, 150}, {"PGW", 140, 195}, {"JUC", 160, 225}, {"ASR", 240, 315}});
        Route delAsr = route("Delhi – Amritsar", s,
                new Object[][]{{"DEL", 0, 0}, {"PNP", 90, 110}, {"KNL", 125, 150}, {"AMB", 200, 230}, {"RJP", 225, 260},
                        {"LDH", 310, 360}, {"PGW", 350, 405}, {"JUC", 370, 430}, {"ASR", 450, 520}});
        Route delChd = route("Delhi – Chandigarh", s,
                new Object[][]{{"DEL", 0, 0}, {"PNP", 90, 105}, {"KNL", 125, 150}, {"AMB", 200, 225}, {"CHD", 250, 285}});
        Route chdBti = route("Chandigarh – Bathinda", s,
                new Object[][]{{"CHD", 0, 0}, {"PTA", 70, 90}, {"SGR", 135, 165}, {"BNL", 175, 210}, {"BTI", 230, 270}});
        Route chdPtk = route("Chandigarh – Pathankot", s,
                new Object[][]{{"CHD", 0, 0}, {"ROP", 45, 65}, {"GSR", 100, 140}, {"HSP", 140, 195}, {"DSY", 180, 245},
                        {"MKN", 205, 275}, {"PTK", 245, 325}});

        String premium = "WiFi,Charging Point,Water Bottle,Blanket,Reading Light";
        // one bus per timetable line, so no bus is ever in two places at once
        Bus dVolvo = bus(doaba, "Doaba Volvo 9600", "PB08AB1234", BusType.VOLVO_AC, 32, premium, 0);
        Bus dAc = bus(doaba, "Doaba AC Seater", "PB08CD5678", BusType.AC_SEATER, 40, "Charging Point,Water Bottle", 1);
        Bus dNight = bus(doaba, "Doaba Volvo Multi-Axle", "PB08EF9012", BusType.VOLVO_AC, 36, premium, 2);
        Bus pNight = bus(panjAab, "Panj Aab Volvo B11R", "PB02AB4321", BusType.VOLVO_AC, 36, premium + ",Snacks", 3);
        Bus pDay = bus(panjAab, "Panj Aab AC Seater", "PB02CD8765", BusType.AC_SEATER, 40, "Charging Point,Water Bottle", 4);
        Bus pHills = bus(panjAab, "Panj Aab Hill Express", "PB02EF2468", BusType.AC_SEATER, 36, "Charging Point,Reading Light", 5);
        Bus sAc = bus(sardar, "Sardar AC Seater", "PB03AB1357", BusType.AC_SEATER, 40, "Charging Point,Water Bottle", 6);
        Bus sOrd = bus(sardar, "Sardar Express", "PB03CD2468", BusType.NON_AC_SEATER, 40, "Charging Point", 7);
        Bus sEve = bus(sardar, "Sardar Express II", "PB03EF3579", BusType.NON_AC_SEATER, 40, "Charging Point", 8);
        Bus hMorning = bus(shivalik, "Shivalik Volvo Multi-Axle", "CH01AB4321", BusType.VOLVO_AC, 36, "WiFi,Charging Point,Snacks,Blanket", 9);
        Bus hDay = bus(shivalik, "Shivalik AC Seater", "CH01CD8765", BusType.AC_SEATER, 40, "Charging Point", 10);
        Bus hNight = bus(shivalik, "Shivalik Night Volvo", "CH01EF1122", BusType.VOLVO_AC, 36, "Charging Point,Blanket", 11);

        LocalDate today = LocalDate.now();
        List<Trip> chdAsrTrips = new ArrayList<>();
        for (int d = 0; d <= 7; d++) {
            LocalDate day = today.plusDays(d);
            chdAsrTrips.add(trip(chdAsr, dVolvo, day, LocalTime.of(6, 15), "3.00"));
            trip(chdAsr, dAc, day, LocalTime.of(14, 0), "3.00");
            trip(chdAsr, sEve, day, LocalTime.of(17, 45), "3.00");
            trip(delAsr, dNight, day, LocalTime.of(21, 30), "3.00");
            trip(delAsr, pNight, day, LocalTime.of(22, 45), "3.00");
            trip(delAsr, pDay, day, LocalTime.of(7, 30), "3.00");
            trip(chdPtk, pHills, day, LocalTime.of(8, 0), "3.00");
            trip(chdBti, sAc, day, LocalTime.of(6, 0), "3.00");
            trip(chdBti, sOrd, day, LocalTime.of(16, 30), "3.00");
            trip(delChd, hMorning, day, LocalTime.of(6, 30), "3.00");
            trip(delChd, hDay, day, LocalTime.of(13, 15), "3.00");
            trip(delChd, hNight, day, LocalTime.of(23, 0), "3.00");
        }

        // Tomorrow's Volvo: many seats sold CHD→LDH and resold LDH→ASR. Only a couple are free end-to-end.
        Trip busy = chdAsrTrips.get(1);
        List<Seat> seats = busy.getBus().getSeats();
        for (int i = 0; i < 20; i++) {
            book(busy, seats.get(i), 0, 2, rider(riders, passenger, i), 1 + (i % 9));
        }
        for (int i = 0; i < 12; i++) {
            book(busy, seats.get(i), 2, 5, rider(riders, passenger, i + 3), 1 + (i % 7));
        }
        for (int i = 20; i < 28; i++) {
            book(busy, seats.get(i), 0, 4, rider(riders, passenger, i), 2 + (i % 5));
        }
        book(busy, seats.get(28), 3, 5, riders.get(0), 1);
        book(busy, seats.get(29), 3, 5, riders.get(1), 2);

        // Day after tomorrow: every seat is taken somewhere, so no seat is free CHD→ASR. Smart plan kicks in.
        Trip full = chdAsrTrips.get(2);
        List<Seat> fullSeats = full.getBus().getSeats();
        for (int i = 0; i < 16; i++) {
            book(full, fullSeats.get(i), 0, 2, rider(riders, passenger, i), 1 + (i % 9));
        }
        for (int i = 16; i < 32; i++) {
            book(full, fullSeats.get(i), 2, 5, rider(riders, passenger, i), 1 + (i % 9));
        }

        fleetExpansion.apply();
        log.info("Demo data ready: {} stops, {} routes, {} trips, {} bookings", stopRepository.count(),
                routeRepository.count(), tripRepository.count(), bookingRepository.count());
        log.info("Logins: admin@smartseat.in/admin123, operator@smartseat.in/operator123, passenger@smartseat.in/passenger123");
    }

    private User rider(List<User> riders, User passenger, int i) {
        return i % 7 == 0 ? passenger : riders.get(i % riders.size());
    }

    private User user(String name, String email, String password, Role role, String company, boolean approved) {
        return userRepository.save(User.builder().fullName(name).email(email)
                .passwordHash(passwordEncoder.encode(password)).role(role).companyName(company)
                .phone("98" + (10000000 + random.nextInt(89999999))).approved(approved).build());
    }

    private User operator(String name, String email, String company, String color, String tagline, boolean approved) {
        User u = User.builder().fullName(name).email(email).passwordHash(passwordEncoder.encode("operator123"))
                .role(Role.OPERATOR).companyName(company).brandColor(color).tagline(tagline)
                .phone("98" + (10000000 + random.nextInt(89999999))).approved(approved).build();
        return userRepository.save(u);
    }

    private void stop(Map<String, Stop> map, String name, String city, String code) {
        map.put(code, stopRepository.save(Stop.builder().name(name).city(city).code(code).build()));
    }

    private Route route(String name, Map<String, Stop> stops, Object[][] points) {
        Route route = Route.builder().name(name).build();
        for (int i = 0; i < points.length; i++) {
            route.getStops().add(RouteStop.builder().route(route).stop(stops.get((String) points[i][0]))
                    .sequence(i).distanceKm((Integer) points[i][1]).minutesFromStart((Integer) points[i][2]).build());
        }
        return routeRepository.save(route);
    }

    /*
     * Demo photos: free under the Pexels License (https://www.pexels.com/license/) and the Unsplash License
     * (https://unsplash.com/license), credited in the UI. Real operators upload their own photos from the Fleet tab.
     */
    private static final String PX = "?auto=compress&cs=tinysrgb&w=1200";
    private static final String US = "?auto=format&fit=crop&w=1200&q=70";
    /** Volvo coaches on Indian roads, for the Volvo and AC buses. */
    private static final String[][] VOLVO_EXTERIORS = {
            {"https://images.pexels.com/photos/29586609/pexels-photo-29586609.jpeg" + PX, "Volvo 9600 coach", "Auto Click India (Pexels)"},
            {"https://images.pexels.com/photos/35362812/pexels-photo-35362812.jpeg" + PX, "Volvo coach on a city street", "Trishik Bose (Pexels)"},
    };
    /** Ordinary Indian state-style buses, for the non-AC express services. */
    private static final String[][] ORDINARY_EXTERIORS = {
            {"https://images.unsplash.com/photo-1570118054363-ff4d296962f5" + US, "On the highway", "Siddharth (Unsplash)"},
            {"https://images.unsplash.com/photo-1567516211940-21cc7895b2c1" + US, "Through the hills", "Faris Mohammed (Unsplash)"},
    };
    private static final String[][] INTERIORS = {
            {"https://images.pexels.com/photos/18029608/pexels-photo-18029608.jpeg" + PX, "Reclining seats", "Safi Erneste (Pexels)"},
            {"https://images.pexels.com/photos/24738022/pexels-photo-24738022.jpeg" + PX, "Aisle, looking to the front", "Александр Лич (Pexels)"},
            {"https://images.unsplash.com/photo-1597388522438-8f99f4cf354b" + US, "Seat rows", "Al Soot (Unsplash)"},
            {"https://images.unsplash.com/photo-1643095441227-eb3170c8aca4" + US, "Window seats", "khanh ngo (Unsplash)"},
    };

    private Bus bus(User operator, String name, String reg, BusType type, int seats, String amenities, int photoSet) {
        Bus bus = Bus.builder().operator(operator).name(name).registrationNumber(reg).busType(type).amenities(amenities).build();
        BusService.generateSeats(bus, seats);
        addDemoPhotos(bus, type, photoSet);
        return busRepository.save(bus);
    }

    static void addDemoPhotos(Bus bus, BusType type, int photoSet) {
        String[][] exteriors = type == BusType.NON_AC_SEATER ? ORDINARY_EXTERIORS : VOLVO_EXTERIORS;
        String[] ext = exteriors[photoSet % exteriors.length];
        bus.getPhotos().add(BusPhoto.builder().bus(bus).kind(BusPhoto.Kind.EXTERIOR).externalUrl(ext[0])
                .caption(ext[1]).credit(ext[2]).sortOrder(0).build());
        for (int i = 0; i < 2; i++) {
            String[] in = INTERIORS[(photoSet + i) % INTERIORS.length];
            bus.getPhotos().add(BusPhoto.builder().bus(bus).kind(BusPhoto.Kind.INTERIOR).externalUrl(in[0])
                    .caption(in[1]).credit(in[2]).sortOrder(i).build());
        }
    }

    /**
     * An existing database keeps the photos it was seeded with. On startup, buses that only have demo photos
     * (no uploads) get the current demo set. Photos an operator uploaded are never touched.
     */
    private void refreshDemoPhotos() {
        Set<String> current = new HashSet<>();
        for (String[][] set : new String[][][]{VOLVO_EXTERIORS, ORDINARY_EXTERIORS, INTERIORS}) {
            for (String[] p : set) {
                current.add(p[0]);
            }
        }
        List<Bus> buses = new ArrayList<>(busRepository.findAll());
        buses.sort(Comparator.comparing(Bus::getId));
        int updated = 0;
        for (int i = 0; i < buses.size(); i++) {
            Bus bus = buses.get(i);
            List<BusPhoto> photos = bus.getPhotos();
            boolean onlyDemo = !photos.isEmpty() && photos.stream().allMatch(p -> p.getFileName() == null && p.getExternalUrl() != null);
            boolean outdated = photos.stream().anyMatch(p -> !current.contains(p.getExternalUrl()));
            if (onlyDemo && outdated) {
                photos.clear();
                addDemoPhotos(bus, bus.getBusType(), i);
                busRepository.save(bus);
                updated++;
            }
        }
        if (updated > 0) {
            log.info("Updated demo photos on {} buses", updated);
        }
    }

    private Trip trip(Route route, Bus bus, LocalDate day, LocalTime time, String farePerKm) {
        return tripRepository.save(Trip.builder().route(route).bus(bus).departureTime(day.atTime(time))
                .farePerKm(new BigDecimal(farePerKm)).build());
    }

    private void book(Trip trip, Seat seat, int fromSeq, int toSeq, User user, int daysAgo) {
        BigDecimal fare = fareCalculator.journeyFare(trip, fromSeq, toSeq);
        Instant confirmedAt = Instant.now().minus(daysAgo, ChronoUnit.DAYS).minus(random.nextInt(600), ChronoUnit.MINUTES);
        Booking b = Booking.builder()
                .pnr("SSDEMO" + (pnrCounter++))
                .user(user).trip(trip)
                .fromStop(trip.getRoute().stopAt(fromSeq).getStop())
                .toStop(trip.getRoute().stopAt(toSeq).getStop())
                .fromSeq(fromSeq).toSeq(toSeq)
                .status(BookingStatus.CONFIRMED)
                .totalAmount(fare)
                .confirmedAt(confirmedAt)
                .contactPhone(user.getPhone())
                .build();
        b.getLegs().add(BookingLeg.builder().booking(b).seat(seat).passengerIndex(0)
                .passengerName(user.getFullName()).passengerAge(22 + random.nextInt(40))
                .passengerGender(random.nextBoolean() ? "MALE" : "FEMALE")
                .fromSeq(fromSeq).toSeq(toSeq).fare(fare).build());
        bookingRepository.save(b);
    }
}
