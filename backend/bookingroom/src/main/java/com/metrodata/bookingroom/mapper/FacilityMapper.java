package com.metrodata.bookingroom.mapper;

import com.metrodata.bookingroom.dto.request.FacilityRequest;
import com.metrodata.bookingroom.dto.response.FacilityResponse;
import com.metrodata.bookingroom.entity.Facility;
import org.springframework.stereotype.Component;

@Component
public class FacilityMapper {

    public Facility toEntity(FacilityRequest request) {
        return Facility.builder()
                .name(request.getName().trim())
                .build();
    }

    public FacilityResponse toResponse(Facility facility) {
        if (facility == null) {
            return null;
        }
        return FacilityResponse.builder()
                .id(facility.getId())
                .name(facility.getName())
                .createdAt(facility.getCreatedAt())
                .updatedAt(facility.getUpdatedAt())
                .build();
    }
}
