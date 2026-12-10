package com.metrodata.bookingroom.dto.response;

import com.metrodata.bookingroom.entity.enums.Floor;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;
import java.util.List;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class RoomResponse {
    private Long id;
    private String roomCode;
    private String name;
    private String description;
    private Integer capacity;
    private Floor floor;
    private String floorLabel;
    private Long partnerRoomId;
    private String partnerRoomCode;
    private String partnerRoomName;
    private Boolean isActive;
    private List<FacilityResponse> facilities;
    private Instant createdAt;
    private Instant updatedAt;
}
