package com.metrodata.bookingroom.service;

import com.metrodata.bookingroom.dto.request.RoomRequest;
import com.metrodata.bookingroom.dto.response.RoomResponse;
import com.metrodata.bookingroom.entity.Facility;
import com.metrodata.bookingroom.entity.Room;
import com.metrodata.bookingroom.entity.enums.Floor;
import com.metrodata.bookingroom.exception.BadRequestException;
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
            throw new ConflictException("Nama ruangan sudah digunakan: " + name);
        }

        String roomCode = resolveAndValidateRoomCode(request.getRoomCode(), request.getFloor(), null);
        Room partnerRoom = resolveAndValidatePartnerRoom(request.getPartnerRoomId(), request.getFloor(), null);
        Set<Facility> facilities = resolveFacilities(request.getFacilityIds());

        Room room = roomMapper.toEntity(request, roomCode, facilities);
        room.setPartnerRoom(partnerRoom);
        Room saved = roomRepository.saveAndFlush(room);

        if (partnerRoom != null) {
            partnerRoom.setPartnerRoom(saved);
            roomRepository.save(partnerRoom);
        }

        return roomMapper.toResponse(saved);
    }

    @Override
    @Transactional
    public RoomResponse updateRoom(Long id, RoomRequest request) {
        Room room = findRoomOrThrow(id);
        String name = request.getName().trim();
        if (roomRepository.existsByNameIgnoreCaseAndIdNot(name, id)) {
            throw new ConflictException("Nama ruangan sudah digunakan: " + name);
        }

        String roomCode = resolveAndValidateRoomCode(request.getRoomCode(), request.getFloor(), id);
        Room newPartner = resolveAndValidatePartnerRoom(request.getPartnerRoomId(), request.getFloor(), id);
        Room oldPartner = room.getPartnerRoom();

        boolean partnerChanged = (oldPartner == null && newPartner != null)
                || (oldPartner != null && (newPartner == null || !oldPartner.getId().equals(newPartner.getId())));

        if (partnerChanged && oldPartner != null) {
            oldPartner.setPartnerRoom(null);
            room.setPartnerRoom(null);
            roomRepository.saveAndFlush(oldPartner);
            roomRepository.saveAndFlush(room);
        }

        room.setRoomCode(roomCode);
        room.setName(name);
        room.setDescription(request.getDescription());
        room.setCapacity(request.getCapacity());
        room.setFloor(request.getFloor());
        if (request.getIsActive() != null) {
            room.setIsActive(request.getIsActive());
        }
        if (request.getFacilityIds() != null) {
            room.setFacilities(resolveFacilities(request.getFacilityIds()));
        }

        if (partnerChanged && newPartner != null) {
            room.setPartnerRoom(newPartner);
            newPartner.setPartnerRoom(room);
            roomRepository.save(newPartner);
        }

        Room updated = roomRepository.save(room);
        return roomMapper.toResponse(updated);
    }

    @Override
    @Transactional
    public void deleteRoom(Long id) {
        Room room = findRoomOrThrow(id);
        if (bookingRepository.existsByRoomsId(id)) {
            throw new ConflictException(
                    "Ruangan tidak dapat dihapus karena masih memiliki riwayat booking. Gunakan status Nonaktif untuk menyembunyikannya."
            );
        }
        if (room.getPartnerRoom() != null) {
            Room partner = room.getPartnerRoom();
            partner.setPartnerRoom(null);
            room.setPartnerRoom(null);
            roomRepository.saveAndFlush(partner);
            roomRepository.saveAndFlush(room);
        }
        roomRepository.delete(room);
    }

    private String resolveAndValidateRoomCode(String rawRoomCode, Floor floor, Long excludeRoomId) {
        String prefix = floor.getCodePrefix() + "-";

        if (rawRoomCode == null || rawRoomCode.isBlank()) {
            return generateNextRoomCode(floor);
        }

        String normalized = rawRoomCode.trim().toUpperCase();
        if (!normalized.startsWith(prefix)) {
            throw new BadRequestException(
                    "Kode ruangan untuk " + floor.getLabel() + " harus diawali dengan '" + prefix + "'"
            );
        }
        if (normalized.length() <= prefix.length()) {
            throw new BadRequestException("Format kode ruangan tidak valid. Contoh: " + prefix + "01");
        }

        boolean exists = excludeRoomId == null
                ? roomRepository.existsByRoomCodeIgnoreCase(normalized)
                : roomRepository.existsByRoomCodeIgnoreCaseAndIdNot(normalized, excludeRoomId);

        if (exists) {
            throw new ConflictException("Kode ruangan sudah digunakan: " + normalized);
        }

        return normalized;
    }

    private String generateNextRoomCode(Floor floor) {
        String prefix = floor.getCodePrefix() + "-";
        int sequence = 1;
        while (true) {
            String candidate = String.format("%s%02d", prefix, sequence);
            if (!roomRepository.existsByRoomCodeIgnoreCase(candidate)) {
                return candidate;
            }
            sequence++;
        }
    }

    private Room resolveAndValidatePartnerRoom(Long partnerRoomId, Floor floor, Long currentRoomId) {
        if (partnerRoomId == null) {
            return null;
        }
        if (currentRoomId != null && partnerRoomId.equals(currentRoomId)) {
            throw new BadRequestException("Ruangan tidak dapat digabung dengan dirinya sendiri");
        }

        Room partner = findRoomOrThrow(partnerRoomId);

        if (partner.getFloor() != floor) {
            throw new BadRequestException(
                    "Ruangan hanya dapat digabung dengan ruangan di lantai yang sama (" + floor.getLabel() + ")"
            );
        }

        Room existingPartnerOfTarget = partner.getPartnerRoom();
        if (existingPartnerOfTarget != null
                && (currentRoomId == null || !existingPartnerOfTarget.getId().equals(currentRoomId))) {
            throw new ConflictException(
                    "Ruangan '" + partner.getName() + "' sudah berpasangan dengan ruangan '"
                            + existingPartnerOfTarget.getName() + "'"
            );
        }

        return partner;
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
