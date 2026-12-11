package com.metrodata.bookingroom.seeder;

import com.metrodata.bookingroom.entity.Booking;
import com.metrodata.bookingroom.entity.Facility;
import com.metrodata.bookingroom.entity.Room;
import com.metrodata.bookingroom.entity.enums.BookingStatus;
import com.metrodata.bookingroom.entity.enums.Floor;
import com.metrodata.bookingroom.repository.BookingRepository;
import com.metrodata.bookingroom.repository.FacilityRepository;
import com.metrodata.bookingroom.repository.RoomRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.temporal.TemporalAdjusters;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

@Slf4j
@Component
@RequiredArgsConstructor
public class DataSeeder implements CommandLineRunner {

    private static final int TARGET_SEED_BOOKINGS = 50;
    private static final String BOOKING_CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    private static final SecureRandom SECURE_RANDOM = new SecureRandom();

    private final FacilityRepository facilityRepository;
    private final RoomRepository roomRepository;
    private final BookingRepository bookingRepository;

    @Override
    @Transactional
    public void run(String... args) {
        Map<String, Facility> facilities = seedFacilities();
        Map<String, Room> rooms = seedRooms(facilities);
        seedBookings(rooms);
        backfillMissingBookingCodes();
    }

    private Map<String, Facility> seedFacilities() {
        List<String> facilityNames = List.of(
                "Projector",
                "Whiteboard",
                "AC",
                "Video Conference"
        );

        Map<String, Facility> facilityMap = new HashMap<>();
        int created = 0;

        for (String name : facilityNames) {
            Facility facility = facilityRepository.findByNameIgnoreCase(name)
                    .orElse(null);
            if (facility == null) {
                facility = facilityRepository.save(Facility.builder().name(name).build());
                created++;
            }
            facilityMap.put(name, facility);
        }

        if (created > 0) {
            log.info("Seeded {} facilities", created);
        }
        return facilityMap;
    }

    private Map<String, Room> seedRooms(Map<String, Facility> f) {
        List<Room> roomsToSeed = List.of(
                // Floor 37
                buildRoom("LT37-01", "Madrid", "Meeting Room Madrid - Lantai 37", 10, Floor.FLOOR_37,
                        f.get("Projector"), f.get("Whiteboard"), f.get("AC"), f.get("Video Conference")),
                buildRoom("LT37-02", "Munich", "Meeting Room Munich - Lantai 37", 10, Floor.FLOOR_37,
                        f.get("Projector"), f.get("Whiteboard"), f.get("AC")),
                buildRoom("LT37-03", "Valencia", "Meeting Room Valencia - Lantai 37", 8, Floor.FLOOR_37,
                        f.get("Projector"), f.get("Whiteboard"), f.get("AC")),
                buildRoom("LT37-04", "Liverpool", "Meeting Room Liverpool - Lantai 37", 12, Floor.FLOOR_37,
                        f.get("Projector"), f.get("Whiteboard"), f.get("AC"), f.get("Video Conference")),
                buildRoom("LT37-05", "Manchester", "Meeting Room Manchester - Lantai 37", 12, Floor.FLOOR_37,
                        f.get("Projector"), f.get("Whiteboard"), f.get("AC"), f.get("Video Conference")),

                // Floor 18
                buildRoom("LT18-01", "Amsterdam", "Meeting Room Amsterdam - Lantai 18", 10, Floor.FLOOR_18,
                        f.get("Projector"), f.get("Whiteboard"), f.get("AC"), f.get("Video Conference")),
                buildRoom("LT18-02", "Osaka", "Meeting Room Osaka - Lantai 18", 8, Floor.FLOOR_18,
                        f.get("Projector"), f.get("Whiteboard"), f.get("AC"))
        );

        Map<String, Room> savedRoomsByName = new HashMap<>();
        int created = 0;
        for (Room room : roomsToSeed) {
            Room existing = roomRepository.findByNameIgnoreCase(room.getName()).orElse(null);
            if (existing == null) {
                existing = roomRepository.save(room);
                created++;
            } else if (existing.getRoomCode() == null || existing.getRoomCode().isBlank()) {
                existing.setRoomCode(room.getRoomCode());
                existing = roomRepository.save(existing);
            }
            savedRoomsByName.put(room.getName(), existing);
        }

        // Pasangkan Madrid <-> Valencia secara default jika keduanya belum memiliki pasangan
        Room madrid = savedRoomsByName.get("Madrid");
        Room valencia = savedRoomsByName.get("Valencia");
        if (madrid != null && valencia != null
                && madrid.getPartnerRoom() == null && valencia.getPartnerRoom() == null) {
            madrid.setPartnerRoom(valencia);
            valencia.setPartnerRoom(madrid);
            roomRepository.save(madrid);
            roomRepository.save(valencia);
        }

        if (created > 0) {
            log.info("Seeded {} rooms", created);
        }

        return savedRoomsByName;
    }

    private void seedBookings(Map<String, Room> roomsByName) {
        long existingCount = bookingRepository.count();
        if (existingCount >= TARGET_SEED_BOOKINGS) {
            return;
        }

        List<Room> singleRooms = List.of(
                roomsByName.get("Madrid"),
                roomsByName.get("Munich"),
                roomsByName.get("Valencia"),
                roomsByName.get("Liverpool"),
                roomsByName.get("Manchester"),
                roomsByName.get("Amsterdam"),
                roomsByName.get("Osaka")
        ).stream().filter(r -> r != null && Boolean.TRUE.equals(r.getIsActive())).toList();

        if (singleRooms.isEmpty()) {
            return;
        }

        Room madrid = roomsByName.get("Madrid");
        Room valencia = roomsByName.get("Valencia");
        boolean canSeedJoinedPair = madrid != null && valencia != null
                && madrid.getPartnerRoom() != null
                && madrid.getPartnerRoom().getId().equals(valencia.getId());

        List<String> titles = List.of(
                "Sprint Planning Backend",
                "Weekly Engineering Sync",
                "Product Roadmap Review",
                "Client Onboarding Demo",
                "Technical Interview Java",
                "UI/UX Design Critique",
                "Architecture Review Board",
                "QA Regression Kickoff",
                "Monthly Finance Alignment",
                "Sales Pipeline Review",
                "HR Recruitment Briefing",
                "Database Performance Tuning",
                "Cloud Infrastructure Sync",
                "Security Audit Preparation",
                "Training React & TypeScript",
                "All-Hands Engineering",
                "Release Readiness Check",
                "Customer Support Escalation",
                "Mobile App Demo Session",
                "Data Analytics Workshop"
        );

        List<String[]> bookers = List.of(
                new String[]{"Budi Santoso", "budi.santoso@metrodata.co.id"},
                new String[]{"Siti Rahmawati", "siti.rahmawati@metrodata.co.id"},
                new String[]{"Andi Wijaya", "andi.wijaya@metrodata.co.id"},
                new String[]{"Dewi Lestari", "dewi.lestari@metrodata.co.id"},
                new String[]{"Rizky Pratama", "rizky.pratama@metrodata.co.id"},
                new String[]{"Nadia Kusuma", "nadia.kusuma@metrodata.co.id"},
                new String[]{"Fajar Nugroho", "fajar.nugroho@metrodata.co.id"},
                new String[]{"Putri Handayani", "putri.handayani@metrodata.co.id"},
                new String[]{"Hendra Gunawan", "hendra.gunawan@metrodata.co.id"},
                new String[]{"Rina Melati", "rina.melati@metrodata.co.id"},
                new String[]{"Dimas Saputra", "dimas.saputra@metrodata.co.id"},
                new String[]{"Ayu Kartika", "ayu.kartika@metrodata.co.id"}
        );

        // 4 slot waktu non-overlapping per hari (pagi, siang, sore)
        LocalTime[][] timeSlots = {
                {LocalTime.of(9, 0), LocalTime.of(10, 30)},
                {LocalTime.of(11, 0), LocalTime.of(12, 30)},
                {LocalTime.of(13, 30), LocalTime.of(15, 0)},
                {LocalTime.of(15, 30), LocalTime.of(17, 0)}
        };

        // Kumpulkan tanggal Senin - Sabtu (tanpa hari Minggu) dari minggu ini, minggu depan, minggu lalu, dan 2 minggu ke depan
        LocalDate currentMonday = LocalDate.now().with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
        int[] weekOffsets = {0, 1, -1, 2};
        List<LocalDate> bookableDates = new ArrayList<>();
        for (int weekOffset : weekOffsets) {
            LocalDate monday = currentMonday.plusWeeks(weekOffset);
            for (int dayOffset = 0; dayOffset < 6; dayOffset++) {
                bookableDates.add(monday.plusDays(dayOffset));
            }
        }

        int needed = (int) (TARGET_SEED_BOOKINGS - existingCount);
        int created = 0;
        int seedIndex = 0;

        outer:
        for (int slotIdx = 0; slotIdx < timeSlots.length; slotIdx++) {
            for (LocalDate date : bookableDates) {
                if (created >= needed) {
                    break outer;
                }

                LocalDateTime startTime = LocalDateTime.of(date, timeSlots[slotIdx][0]);
                LocalDateTime endTime = LocalDateTime.of(date, timeSlots[slotIdx][1]);

                // Setiap booking ke-6 menggunakan ruangan gabungan (Madrid + Valencia)
                Set<Room> selectedRooms = new HashSet<>();
                if (canSeedJoinedPair && seedIndex % 6 == 0) {
                    selectedRooms.add(madrid);
                    selectedRooms.add(valencia);
                } else {
                    Room room = singleRooms.get((seedIndex + slotIdx) % singleRooms.size());
                    selectedRooms.add(room);
                }

                Set<Long> roomIds = selectedRooms.stream()
                        .map(Room::getId)
                        .collect(Collectors.toSet());

                boolean hasConflict = bookingRepository.existsConflictingBooking(
                        roomIds,
                        BookingStatus.CONFIRMED,
                        startTime,
                        endTime
                );

                seedIndex++;
                if (hasConflict) {
                    continue;
                }

                String title = titles.get(created % titles.size());
                String[] booker = bookers.get(created % bookers.size());

                Booking booking = Booking.builder()
                        .bookingCode(generateUniqueBookingCode())
                        .title(selectedRooms.size() > 1 ? title + " (Gabungan)" : title)
                        .bookedByName(booker[0])
                        .email(booker[1])
                        .startTime(startTime)
                        .endTime(endTime)
                        .status(BookingStatus.CONFIRMED)
                        .isJoin(selectedRooms.size() > 1)
                        .reminderSent(true)
                        .rooms(selectedRooms)
                        .build();

                bookingRepository.save(booking);
                created++;
            }
        }

        if (created > 0) {
            log.info("Seeded {} bookings (total in DB: {})", created, existingCount + created);
        }
    }

    private void backfillMissingBookingCodes() {
        List<Booking> allBookings = bookingRepository.findAll();
        List<Booking> missingCodeBookings = allBookings.stream()
                .filter(b -> b.getBookingCode() == null || b.getBookingCode().isBlank())
                .toList();

        if (missingCodeBookings.isEmpty()) {
            return;
        }

        Set<String> usedCodes = allBookings.stream()
                .map(Booking::getBookingCode)
                .filter(code -> code != null && !code.isBlank())
                .map(String::toUpperCase)
                .collect(Collectors.toCollection(HashSet::new));

        for (Booking booking : missingCodeBookings) {
            String code = generateUniqueBookingCode(usedCodes);
            usedCodes.add(code);
            booking.setBookingCode(code);
        }

        bookingRepository.saveAllAndFlush(missingCodeBookings);
        log.info("Backfilled booking codes for {} existing bookings", missingCodeBookings.size());
    }

    private String generateUniqueBookingCode() {
        return generateUniqueBookingCode(Set.of());
    }

    private String generateUniqueBookingCode(Set<String> extraUsedCodes) {
        while (true) {
            StringBuilder sb = new StringBuilder("BK-");
            for (int i = 0; i < 6; i++) {
                sb.append(BOOKING_CODE_CHARS.charAt(SECURE_RANDOM.nextInt(BOOKING_CODE_CHARS.length())));
            }
            String candidate = sb.toString();
            if (!extraUsedCodes.contains(candidate)
                    && !bookingRepository.existsByBookingCodeIgnoreCase(candidate)) {
                return candidate;
            }
        }
    }

    private Room buildRoom(
            String roomCode,
            String name,
            String description,
            int capacity,
            Floor floor,
            Facility... facilities
    ) {
        return Room.builder()
                .roomCode(roomCode)
                .name(name)
                .description(description)
                .capacity(capacity)
                .floor(floor)
                .isActive(true)
                .facilities(new HashSet<>(Set.of(facilities)))
                .build();
    }
}
