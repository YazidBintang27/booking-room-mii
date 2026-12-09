package com.metrodata.bookingroom.mapper;

import com.metrodata.bookingroom.dto.request.RoomRequest;
import com.metrodata.bookingroom.dto.response.FacilityResponse;
import com.metrodata.bookingroom.dto.response.RoomResponse;
import com.metrodata.bookingroom.entity.Facility;
import com.metrodata.bookingroom.entity.Room;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.util.Collections;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

@Component
@RequiredArgsConstructor
public class RoomMapper {

    private final FacilityMapper facilityMapper;

    public Room toEntity(RoomRequest request, Set<Facility> facilities) {
        String normalizedJoinGroup = request.getJoinGroup() != null && !request.getJoinGroup().isBlank()
                ? request.getJoinGroup().trim()
                : null;
        return Room.builder()
                .name(request.getName().trim())
                .description(request.getDescription())
                .capacity(request.getCapacity())
                .floor(request.getFloor())
                .joinGroup(normalizedJoinGroup)
                .isActive(request.getIsActive() != null ? request.getIsActive() : true)
                .facilities(facilities != null ? new HashSet<>(facilities) : new HashSet<>())
                .build();
    }

    public RoomResponse toResponse(Room room) {
        if (room == null) {
            return null;
        }
        List<FacilityResponse> facilities = room.getFacilities() == null
                ? Collections.emptyList()
                : room.getFacilities().stream()
                        .sorted(Comparator.comparing(f -> f.getName() != null ? f.getName() : ""))
                        .map(facilityMapper::toResponse)
                        .toList();

        return RoomResponse.builder()
                .id(room.getId())
                .name(room.getName())
                .description(room.getDescription())
                .capacity(room.getCapacity())
                .floor(room.getFloor())
                .floorLabel(room.getFloor() != null ? room.getFloor().getLabel() : null)
                .joinGroup(room.getJoinGroup())
                .isActive(room.getIsActive())
                .facilities(facilities)
                .createdAt(room.getCreatedAt())
                .updatedAt(room.getUpdatedAt())
                .build();
    }
}
