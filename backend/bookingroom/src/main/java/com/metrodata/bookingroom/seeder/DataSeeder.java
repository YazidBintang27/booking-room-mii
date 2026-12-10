package com.metrodata.bookingroom.seeder;

import com.metrodata.bookingroom.entity.Facility;
import com.metrodata.bookingroom.entity.Room;
import com.metrodata.bookingroom.entity.enums.Floor;
import com.metrodata.bookingroom.repository.FacilityRepository;
import com.metrodata.bookingroom.repository.RoomRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

@Slf4j
@Component
@RequiredArgsConstructor
public class DataSeeder implements CommandLineRunner {

    private final FacilityRepository facilityRepository;
    private final RoomRepository roomRepository;

    @Override
    @Transactional
    public void run(String... args) {
        Map<String, Facility> facilities = seedFacilities();
        seedRooms(facilities);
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

    private void seedRooms(Map<String, Facility> f) {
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
