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
        String madridValenciaGroup = "FLOOR_37_MADRID_VALENCIA";

        List<Room> roomsToSeed = List.of(
                // Floor 37
                buildRoom("Madrid", "Meeting Room Madrid - Lantai 37", 10, Floor.FLOOR_37, madridValenciaGroup,
                        f.get("Projector"), f.get("Whiteboard"), f.get("AC"), f.get("Video Conference")),
                buildRoom("Munich", "Meeting Room Munich - Lantai 37", 10, Floor.FLOOR_37, null,
                        f.get("Projector"), f.get("Whiteboard"), f.get("AC")),
                buildRoom("Valencia", "Meeting Room Valencia - Lantai 37", 8, Floor.FLOOR_37, madridValenciaGroup,
                        f.get("Projector"), f.get("Whiteboard"), f.get("AC")),
                buildRoom("Liverpool", "Meeting Room Liverpool - Lantai 37", 12, Floor.FLOOR_37, null,
                        f.get("Projector"), f.get("Whiteboard"), f.get("AC"), f.get("Video Conference")),
                buildRoom("Manchester", "Meeting Room Manchester - Lantai 37", 12, Floor.FLOOR_37, null,
                        f.get("Projector"), f.get("Whiteboard"), f.get("AC"), f.get("Video Conference")),

                // Floor 18
                buildRoom("Amsterdam", "Meeting Room Amsterdam - Lantai 18", 10, Floor.FLOOR_18, null,
                        f.get("Projector"), f.get("Whiteboard"), f.get("AC"), f.get("Video Conference")),
                buildRoom("Osaka", "Meeting Room Osaka - Lantai 18", 8, Floor.FLOOR_18, null,
                        f.get("Projector"), f.get("Whiteboard"), f.get("AC"))
        );

        int created = 0;
        for (Room room : roomsToSeed) {
            Room existing = roomRepository.findByNameIgnoreCase(room.getName()).orElse(null);
            if (existing == null) {
                roomRepository.save(room);
                created++;
            } else if (existing.getJoinGroup() == null && room.getJoinGroup() != null) {
                existing.setJoinGroup(room.getJoinGroup());
                roomRepository.save(existing);
            }
        }

        if (created > 0) {
            log.info("Seeded {} rooms", created);
        }
    }

    private Room buildRoom(
            String name,
            String description,
            int capacity,
            Floor floor,
            String joinGroup,
            Facility... facilities
    ) {
        return Room.builder()
                .name(name)
                .description(description)
                .capacity(capacity)
                .floor(floor)
                .joinGroup(joinGroup)
                .isActive(true)
                .facilities(new HashSet<>(Set.of(facilities)))
                .build();
    }
}
