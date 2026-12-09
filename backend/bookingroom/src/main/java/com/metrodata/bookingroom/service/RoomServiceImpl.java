package com.metrodata.bookingroom.service;

import com.metrodata.bookingroom.dto.request.RoomRequest;
import com.metrodata.bookingroom.dto.response.RoomResponse;
import com.metrodata.bookingroom.entity.Facility;
import com.metrodata.bookingroom.entity.Room;
import com.metrodata.bookingroom.exception.ConflictException;
import com.metrodata.bookingroom.exception.ResourceNotFoundException;
import com.metrodata.bookingroom.mapper.RoomMapper;
import com.metrodata.bookingroom.repository.BookingRepository;
import com.metrodata.bookingroom.repository.FacilityRepository;
import com.metrodata.bookingroom.repository.RoomRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class RoomServiceImpl implements RoomService {

    private final RoomRepository roomRepository;
    private final FacilityRepository facilityRepository;
    private final BookingRepository bookingRepository;
    private final RoomMapper roomMapper;

    @Override
    public List<RoomResponse> getAllRooms() {
        return roomRepository.findAll().stream()
                .map(roomMapper::toResponse)
                .toList();
    }

    @Override
    public RoomResponse getRoomById(Long id) {
        Room room = findRoomOrThrow(id);
        return roomMapper.toResponse(room);
    }

    @Override
    @Transactional
    public RoomResponse createRoom(RoomRequest request) {
        String name = request.getName().trim();
        if (roomRepository.existsByNameIgnoreCase(name)) {
            throw new ConflictException("Room already exists with name: " + name);
        }

        Set<Facility> facilities = resolveFacilities(request.getFacilityIds());
        Room room = roomMapper.toEntity(request, facilities);
        Room saved = roomRepository.save(room);
        return roomMapper.toResponse(saved);
    }

    @Override
    @Transactional
    public RoomResponse updateRoom(Long id, RoomRequest request) {
        Room room = findRoomOrThrow(id);
        String name = request.getName().trim();
        if (roomRepository.existsByNameIgnoreCaseAndIdNot(name, id)) {
            throw new ConflictException("Room already exists with name: " + name);
        }

        String normalizedJoinGroup = request.getJoinGroup() != null && !request.getJoinGroup().isBlank()
                ? request.getJoinGroup().trim()
                : null;

        room.setName(name);
        room.setDescription(request.getDescription());
        room.setCapacity(request.getCapacity());
        room.setFloor(request.getFloor());
        room.setJoinGroup(normalizedJoinGroup);
        if (request.getIsActive() != null) {
            room.setIsActive(request.getIsActive());
        }
        if (request.getFacilityIds() != null) {
            room.setFacilities(resolveFacilities(request.getFacilityIds()));
        }

        Room updated = roomRepository.save(room);
        return roomMapper.toResponse(updated);
    }

    @Override
    @Transactional
    public void deleteRoom(Long id) {
        Room room = findRoomOrThrow(id);
        if (bookingRepository.existsByRoomsId(id)) {
            throw new ConflictException("Cannot delete room because it is referenced by existing bookings");
        }
        roomRepository.delete(room);
    }

    private Room findRoomOrThrow(Long id) {
        return roomRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Room not found with id: " + id));
    }

    private Set<Facility> resolveFacilities(Set<Long> facilityIds) {
        if (facilityIds == null || facilityIds.isEmpty()) {
            return new HashSet<>();
        }

        List<Facility> foundFacilities = facilityRepository.findAllById(facilityIds);
        if (foundFacilities.size() != facilityIds.size()) {
            Set<Long> foundIds = foundFacilities.stream().map(Facility::getId).collect(Collectors.toSet());
            Set<Long> missingIds = facilityIds.stream()
                    .filter(facilityId -> !foundIds.contains(facilityId))
                    .collect(Collectors.toSet());
            throw new ResourceNotFoundException("Facility not found with id: " + missingIds);
        }

        return new HashSet<>(foundFacilities);
    }
}
