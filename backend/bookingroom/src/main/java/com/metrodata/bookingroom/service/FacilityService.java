package com.metrodata.bookingroom.service;

import com.metrodata.bookingroom.dto.request.FacilityRequest;
import com.metrodata.bookingroom.dto.response.FacilityResponse;

import java.util.List;

public interface FacilityService {
    List<FacilityResponse> getAllFacilities();
    FacilityResponse getFacilityById(Long id);
    FacilityResponse createFacility(FacilityRequest request);
    FacilityResponse updateFacility(Long id, FacilityRequest request);
    void deleteFacility(Long id);
}
