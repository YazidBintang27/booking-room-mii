package com.metrodata.bookingroom.controller;

import com.metrodata.bookingroom.dto.request.FacilityRequest;
import com.metrodata.bookingroom.dto.response.BaseResponse;
import com.metrodata.bookingroom.dto.response.FacilityResponse;
import com.metrodata.bookingroom.service.FacilityService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/facilities")
@RequiredArgsConstructor
public class FacilityController {

    private final FacilityService facilityService;

    @GetMapping
    public ResponseEntity<BaseResponse<List<FacilityResponse>>> getAllFacilities() {
        List<FacilityResponse> facilities = facilityService.getAllFacilities();
        BaseResponse<List<FacilityResponse>> response = BaseResponse.<List<FacilityResponse>>builder()
                .success(true)
                .status(HttpStatus.OK.value())
                .message("Facilities retrieved successfully")
                .data(facilities)
                .build();
        return ResponseEntity.ok(response);
    }

    @GetMapping("/{id}")
    public ResponseEntity<BaseResponse<FacilityResponse>> getFacilityById(@PathVariable Long id) {
        FacilityResponse facility = facilityService.getFacilityById(id);
        BaseResponse<FacilityResponse> response = BaseResponse.<FacilityResponse>builder()
                .success(true)
                .status(HttpStatus.OK.value())
                .message("Facility retrieved successfully")
                .data(facility)
                .build();
        return ResponseEntity.ok(response);
    }

    @PostMapping
    public ResponseEntity<BaseResponse<FacilityResponse>> createFacility(@Valid @RequestBody FacilityRequest request) {
        FacilityResponse facility = facilityService.createFacility(request);
        BaseResponse<FacilityResponse> response = BaseResponse.<FacilityResponse>builder()
                .success(true)
                .status(HttpStatus.CREATED.value())
                .message("Facility created successfully")
                .data(facility)
                .build();
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @PutMapping("/{id}")
    public ResponseEntity<BaseResponse<FacilityResponse>> updateFacility(
            @PathVariable Long id,
            @Valid @RequestBody FacilityRequest request
    ) {
        FacilityResponse facility = facilityService.updateFacility(id, request);
        BaseResponse<FacilityResponse> response = BaseResponse.<FacilityResponse>builder()
                .success(true)
                .status(HttpStatus.OK.value())
                .message("Facility updated successfully")
                .data(facility)
                .build();
        return ResponseEntity.ok(response);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<BaseResponse<Void>> deleteFacility(@PathVariable Long id) {
        facilityService.deleteFacility(id);
        BaseResponse<Void> response = BaseResponse.<Void>builder()
                .success(true)
                .status(HttpStatus.OK.value())
                .message("Facility deleted successfully")
                .build();
        return ResponseEntity.ok(response);
    }
}
