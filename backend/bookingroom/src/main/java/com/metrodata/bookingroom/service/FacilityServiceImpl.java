package com.metrodata.bookingroom.service;

import com.metrodata.bookingroom.dto.request.FacilityRequest;
import com.metrodata.bookingroom.dto.response.FacilityResponse;
import com.metrodata.bookingroom.entity.Facility;
import com.metrodata.bookingroom.entity.Room;
import com.metrodata.bookingroom.exception.ConflictException;
import com.metrodata.bookingroom.exception.ResourceNotFoundException;
import com.metrodata.bookingroom.mapper.FacilityMapper;
import com.metrodata.bookingroom.repository.FacilityRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashSet;
import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class FacilityServiceImpl implements FacilityService {

    private final FacilityRepository facilityRepository;
    private final FacilityMapper facilityMapper;

    @Override
    public List<FacilityResponse> getAllFacilities() {
        return facilityRepository.findAll().stream()
                .map(facilityMapper::toResponse)
                .toList();
    }

    @Override
    public FacilityResponse getFacilityById(Long id) {
        Facility facility = findFacilityOrThrow(id);
        return facilityMapper.toResponse(facility);
    }

    @Override
    @Transactional
    public FacilityResponse createFacility(FacilityRequest request) {
        String name = request.getName().trim();
        if (facilityRepository.existsByNameIgnoreCase(name)) {
            throw new ConflictException("Facility already exists with name: " + name);
        }

        Facility facility = facilityMapper.toEntity(request);
        Facility saved = facilityRepository.save(facility);
        return facilityMapper.toResponse(saved);
    }

    @Override
    @Transactional
    public FacilityResponse updateFacility(Long id, FacilityRequest request) {
        Facility facility = findFacilityOrThrow(id);
        String name = request.getName().trim();
        if (facilityRepository.existsByNameIgnoreCaseAndIdNot(name, id)) {
            throw new ConflictException("Facility already exists with name: " + name);
        }

        facility.setName(name);
        Facility updated = facilityRepository.save(facility);
        return facilityMapper.toResponse(updated);
    }

    @Override
    @Transactional
    public void deleteFacility(Long id) {
        Facility facility = findFacilityOrThrow(id);
        for (Room room : new HashSet<>(facility.getRooms())) {
            room.getFacilities().remove(facility);
        }
        facilityRepository.delete(facility);
    }

    private Facility findFacilityOrThrow(Long id) {
        return facilityRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Facility not found with id: " + id));
    }
}
