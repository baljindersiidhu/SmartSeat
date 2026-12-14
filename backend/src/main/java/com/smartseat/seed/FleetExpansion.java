package com.smartseat.seed;

import com.smartseat.bus.Bus;
import com.smartseat.bus.BusRepository;
import com.smartseat.bus.BusService;
import com.smartseat.bus.BusType;
import com.smartseat.bus.Seat;
import com.smartseat.route.Route;
import com.smartseat.route.RouteRepository;
import com.smartseat.route.RouteStop;
import com.smartseat.trip.Trip;
import com.smartseat.trip.TripRepository;
import com.smartseat.user.Role;
import com.smartseat.user.User;
import com.smartseat.user.UserRepository;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.*;

/**
 * Gives every route a realistic day: several departures from different (fictional) operators, and a return
 * route for each one so a passenger can travel both ways.
 *
 * <p>Safe to run on every startup: routes, operators and buses that already exist are skipped. Each new service
 * gets trips for today and tomorrow; {@link com.smartseat.trip.TimetableRoller} then repeats it daily.</p>
 */
@Component
@RequiredArgsConstructor
public class FleetExpansion {

    private static final Logger log = LoggerFactory.getLogger(FleetExpansion.class);

    private static final String VOLVO = "3.00";
    private static final String AC = "2.40";
    private static final String ORDINARY = "1.70";
    private static final String PREMIUM = "WiFi,Charging Point,Water Bottle,Blanket,Reading Light";
    private static final String AC_KIT = "Charging Point,Water Bottle";
    private static final String BASIC = "Charging Point";

    /** Forward route name → name of its return route. */
    private static final String[][] RETURNS = {
            {"Chandigarh – Amritsar", "Amritsar – Chandigarh"},
            {"Delhi – Amritsar", "Amritsar – Delhi"},
            {"Delhi – Chandigarh", "Chandigarh – Delhi"},
            {"Chandigarh – Bathinda", "Bathinda – Chandigarh"},
            {"Chandigarh – Pathankot", "Pathankot – Chandigarh"},
    };

    /** route, operator email, bus name, registration, type, seats, departure, fare per km */
    private static final Object[][] SERVICES = {
            // Chandigarh – Amritsar (already 06:15, 14:00, 17:45)
            {"Chandigarh – Amritsar", "panjaab@smartseat.in", "Panj Aab Volvo 9600", "PB02GH1101", BusType.VOLVO_AC, 40, "08:30", VOLVO},
            {"Chandigarh – Amritsar", "malwa@smartseat.in", "Malwa AC Seater", "PB13AB2201", BusType.AC_SEATER, 40, "11:00", AC},
            {"Chandigarh – Amritsar", "doaba@seed", "Doaba Night Volvo", "PB08GH1102", BusType.VOLVO_AC, 36, "20:30", VOLVO},
            // Delhi – Amritsar (already 07:30, 21:30, 22:45)
            {"Delhi – Amritsar", "shivalik@smartseat.in", "Shivalik AC Seater", "CH01GH1103", BusType.AC_SEATER, 40, "10:00", AC},
            {"Delhi – Amritsar", "malwa@smartseat.in", "Malwa Express", "PB13CD2202", BusType.NON_AC_SEATER, 44, "13:30", ORDINARY},
            {"Delhi – Amritsar", "panjaab@smartseat.in", "Panj Aab Volvo B11R", "PB02GH1104", BusType.VOLVO_AC, 36, "20:00", VOLVO},
            // Delhi – Chandigarh (already 06:30, 13:15, 23:00)
            {"Delhi – Chandigarh", "doaba@seed", "Doaba Volvo 9600", "PB08GH1105", BusType.VOLVO_AC, 40, "08:00", VOLVO},
            {"Delhi – Chandigarh", "himgiri@smartseat.in", "Himgiri AC Seater", "HP01AB3301", BusType.AC_SEATER, 40, "10:30", AC},
            {"Delhi – Chandigarh", "shivalik@smartseat.in", "Shivalik Volvo 9600", "CH01GH1106", BusType.VOLVO_AC, 40, "16:00", VOLVO},
            {"Delhi – Chandigarh", "sardar@smartseat.in", "Sardar Express III", "PB03GH1107", BusType.NON_AC_SEATER, 44, "19:30", ORDINARY},
            // Chandigarh – Bathinda (already 06:00, 16:30)
            {"Chandigarh – Bathinda", "malwa@smartseat.in", "Malwa AC Seater II", "PB13EF2203", BusType.AC_SEATER, 40, "09:30", AC},
            {"Chandigarh – Bathinda", "panjaab@smartseat.in", "Panj Aab Express", "PB02GH1108", BusType.NON_AC_SEATER, 44, "12:30", ORDINARY},
            {"Chandigarh – Bathinda", "malwa@smartseat.in", "Malwa Volvo", "PB13GH2204", BusType.VOLVO_AC, 40, "19:00", VOLVO},
            // Chandigarh – Pathankot (already 08:00)
            {"Chandigarh – Pathankot", "himgiri@smartseat.in", "Himgiri AC Seater II", "HP01CD3302", BusType.AC_SEATER, 40, "06:30", AC},
            {"Chandigarh – Pathankot", "sardar@smartseat.in", "Sardar Hill Express", "PB03GH1109", BusType.NON_AC_SEATER, 44, "11:30", ORDINARY},
            {"Chandigarh – Pathankot", "himgiri@smartseat.in", "Himgiri Volvo", "HP01EF3303", BusType.VOLVO_AC, 40, "15:00", VOLVO},
            {"Chandigarh – Pathankot", "panjaab@smartseat.in", "Panj Aab Night Volvo", "PB02GH1110", BusType.VOLVO_AC, 36, "22:00", VOLVO},

            // Return routes
            {"Amritsar – Chandigarh", "doaba@seed", "Doaba Volvo 9600 (R)", "PB08RT2001", BusType.VOLVO_AC, 40, "06:00", VOLVO},
            {"Amritsar – Chandigarh", "malwa@smartseat.in", "Malwa AC Seater (R)", "PB13RT2002", BusType.AC_SEATER, 40, "09:15", AC},
            {"Amritsar – Chandigarh", "sardar@smartseat.in", "Sardar Express (R)", "PB03RT2003", BusType.NON_AC_SEATER, 44, "12:30", ORDINARY},
            {"Amritsar – Chandigarh", "panjaab@smartseat.in", "Panj Aab Volvo (R)", "PB02RT2004", BusType.VOLVO_AC, 40, "16:00", VOLVO},
            {"Amritsar – Chandigarh", "doaba@seed", "Doaba AC Seater (R)", "PB08RT2005", BusType.AC_SEATER, 40, "19:45", AC},
            {"Amritsar – Delhi", "panjaab@smartseat.in", "Panj Aab Volvo B11R (R)", "PB02RT2006", BusType.VOLVO_AC, 36, "07:00", VOLVO},
            {"Amritsar – Delhi", "shivalik@smartseat.in", "Shivalik AC Seater (R)", "CH01RT2007", BusType.AC_SEATER, 40, "10:30", AC},
            {"Amritsar – Delhi", "malwa@smartseat.in", "Malwa Express (R)", "PB13RT2008", BusType.NON_AC_SEATER, 44, "14:00", ORDINARY},
            {"Amritsar – Delhi", "doaba@seed", "Doaba Night Volvo (R)", "PB08RT2009", BusType.VOLVO_AC, 36, "21:00", VOLVO},
            {"Amritsar – Delhi", "panjaab@smartseat.in", "Panj Aab Sleeper Volvo (R)", "PB02RT2010", BusType.VOLVO_AC, 36, "22:30", VOLVO},
            {"Chandigarh – Delhi", "shivalik@smartseat.in", "Shivalik Volvo (R)", "CH01RT2011", BusType.VOLVO_AC, 40, "06:00", VOLVO},
            {"Chandigarh – Delhi", "himgiri@smartseat.in", "Himgiri AC Seater (R)", "HP01RT2012", BusType.AC_SEATER, 40, "09:00", AC},
            {"Chandigarh – Delhi", "doaba@seed", "Doaba Volvo (R)", "PB08RT2013", BusType.VOLVO_AC, 40, "12:00", VOLVO},
            {"Chandigarh – Delhi", "sardar@smartseat.in", "Sardar Express (R2)", "PB03RT2014", BusType.NON_AC_SEATER, 44, "15:30", ORDINARY},
            {"Chandigarh – Delhi", "shivalik@smartseat.in", "Shivalik Night Volvo (R)", "CH01RT2015", BusType.VOLVO_AC, 36, "23:30", VOLVO},
            {"Bathinda – Chandigarh", "sardar@smartseat.in", "Sardar AC Seater (R)", "PB03RT2016", BusType.AC_SEATER, 40, "05:45", AC},
            {"Bathinda – Chandigarh", "malwa@smartseat.in", "Malwa Volvo (R)", "PB13RT2017", BusType.VOLVO_AC, 40, "08:30", VOLVO},
            {"Bathinda – Chandigarh", "panjaab@smartseat.in", "Panj Aab Express (R)", "PB02RT2018", BusType.NON_AC_SEATER, 44, "11:45", ORDINARY},
            {"Bathinda – Chandigarh", "malwa@smartseat.in", "Malwa AC Seater (R2)", "PB13RT2019", BusType.AC_SEATER, 40, "15:00", AC},
            {"Bathinda – Chandigarh", "sardar@smartseat.in", "Sardar Express (R3)", "PB03RT2020", BusType.NON_AC_SEATER, 44, "18:15", ORDINARY},
            {"Pathankot – Chandigarh", "himgiri@smartseat.in", "Himgiri Volvo (R)", "HP01RT2021", BusType.VOLVO_AC, 40, "06:00", VOLVO},
            {"Pathankot – Chandigarh", "panjaab@smartseat.in", "Panj Aab Hill Express (R)", "PB02RT2022", BusType.AC_SEATER, 36, "09:30", AC},
            {"Pathankot – Chandigarh", "sardar@smartseat.in", "Sardar Hill Express (R)", "PB03RT2023", BusType.NON_AC_SEATER, 44, "12:00", ORDINARY},
            {"Pathankot – Chandigarh", "himgiri@smartseat.in", "Himgiri AC Seater (R)", "HP01RT2024", BusType.AC_SEATER, 40, "15:30", AC},
            {"Pathankot – Chandigarh", "panjaab@smartseat.in", "Panj Aab Night Volvo (R)", "PB02RT2025", BusType.VOLVO_AC, 36, "21:30", VOLVO},
    };

    private final UserRepository userRepository;
    private final RouteRepository routeRepository;
    private final BusRepository busRepository;
    private final TripRepository tripRepository;
    private final PasswordEncoder passwordEncoder;
    private final Clock clock;

    /** Called by {@link DataSeeder} inside its transaction. */
    public void apply() {
        if (routeRepository.findByNameIgnoreCase("Chandigarh – Amritsar").isEmpty()) {
            return; // not the demo network
        }
        int routes = addReturnRoutes();
        Map<String, User> operators = operators();

        LocalDate today = LocalDate.now(clock);
        int buses = 0;
        int index = 0;
        for (Object[] s : SERVICES) {
            index++;
            String reg = (String) s[3];
            if (busRepository.existsByRegistrationNumberIgnoreCase(reg)) {
                continue;
            }
            Route route = routeRepository.findByNameIgnoreCase((String) s[0]).orElse(null);
            User operator = operators.get((String) s[1]);
            if (route == null || operator == null) {
                continue;
            }
            BusType type = (BusType) s[4];
            String amenities = type == BusType.VOLVO_AC ? PREMIUM : type == BusType.AC_SEATER ? AC_KIT : BASIC;
            Bus bus = Bus.builder().operator(operator).name((String) s[2]).registrationNumber(reg)
                    .busType(type).amenities(amenities).build();
            BusService.generateSeats(bus, (Integer) s[5]);
            DataSeeder.addDemoPhotos(bus, type, index);
            bus = busRepository.save(bus);

            LocalTime time = LocalTime.parse((String) s[6]);
            BigDecimal fare = new BigDecimal((String) s[7]);
            // two days make it a daily service; TimetableRoller fills in the rest
            for (int d = 0; d <= 1; d++) {
                tripRepository.save(Trip.builder().route(route).bus(bus)
                        .departureTime(today.plusDays(d).atTime(time)).farePerKm(fare).build());
            }
            buses++;
        }
        if (routes > 0 || buses > 0) {
            log.info("Fleet expansion: added {} return routes and {} daily services", routes, buses);
        }
        addBackBenches(operators.values());
    }

    /**
     * Demo coaches with 36 or more seats get a five-seat back row: one extra seat in the aisle of the last row.
     * Existing seats and bookings are left as they are. The 32-seat premium Volvo keeps its four-seat rear.
     */
    private void addBackBenches(Collection<User> operators) {
        Set<Long> demoOperators = new HashSet<>();
        operators.forEach(u -> demoOperators.add(u.getId()));
        userRepository.findByEmailIgnoreCase("majha@smartseat.in").ifPresent(u -> demoOperators.add(u.getId()));
        int added = 0;
        for (Bus bus : busRepository.findAll()) {
            List<Seat> seats = bus.getSeats();
            if (!demoOperators.contains(bus.getOperator().getId()) || seats.size() < 36 || seats.size() % 4 != 0
                    || seats.stream().anyMatch(s -> s.getColumnIndex() == BusService.BACK_MIDDLE_COLUMN)) {
                continue;
            }
            int lastRow = seats.stream().mapToInt(Seat::getRowIndex).max().orElse(0);
            seats.add(BusService.seat(bus, seats.size() + 1, lastRow, BusService.BACK_MIDDLE_COLUMN));
            busRepository.save(bus);
            added++;
        }
        if (added > 0) {
            log.info("Added a five-seat back row to {} buses", added);
        }
    }

    private int addReturnRoutes() {
        int added = 0;
        for (String[] pair : RETURNS) {
            if (routeRepository.existsByNameIgnoreCase(pair[1])) {
                continue;
            }
            Route forward = routeRepository.findByNameIgnoreCase(pair[0]).orElse(null);
            if (forward == null) {
                continue;
            }
            List<RouteStop> stops = new ArrayList<>(forward.getStops());
            stops.sort(Comparator.comparingInt(RouteStop::getSequence));
            RouteStop last = stops.get(stops.size() - 1);
            Route back = Route.builder().name(pair[1]).build();
            for (int i = 0; i < stops.size(); i++) {
                RouteStop rs = stops.get(stops.size() - 1 - i);
                back.getStops().add(RouteStop.builder().route(back).stop(rs.getStop()).sequence(i)
                        .distanceKm(last.getDistanceKm() - rs.getDistanceKm())
                        .minutesFromStart(last.getMinutesFromStart() - rs.getMinutesFromStart()).build());
            }
            routeRepository.save(back);
            added++;
        }
        return added;
    }

    /** Existing demo operators plus two new fictional ones. "doaba@seed" stands for the main demo operator. */
    private Map<String, User> operators() {
        Map<String, User> map = new HashMap<>();
        for (String email : List.of("panjaab@smartseat.in", "sardar@smartseat.in", "shivalik@smartseat.in")) {
            userRepository.findByEmailIgnoreCase(email).ifPresent(u -> map.put(email, u));
        }
        userRepository.findByEmailIgnoreCase("operator@smartseat.in").ifPresent(u -> map.put("doaba@seed", u));
        map.put("malwa@smartseat.in", operator("Gurdeep Dhillon", "malwa@smartseat.in", "Malwa Roadlines", "#B45309",
                "Bathinda and the Malwa belt to Chandigarh and Delhi"));
        map.put("himgiri@smartseat.in", operator("Ankit Thakur", "himgiri@smartseat.in", "Himgiri Travels", "#0E7490",
                "Hill routes from Pathankot to Chandigarh and Delhi"));
        return map;
    }

    private User operator(String name, String email, String company, String color, String tagline) {
        return userRepository.findByEmailIgnoreCase(email).orElseGet(() -> userRepository.save(User.builder()
                .fullName(name).email(email).passwordHash(passwordEncoder.encode("operator123"))
                .role(Role.OPERATOR).companyName(company).brandColor(color).tagline(tagline)
                .phone("98" + (10000000 + new Random(email.hashCode()).nextInt(89999999))).approved(true).build()));
    }
}
