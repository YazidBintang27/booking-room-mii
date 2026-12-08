package com.metrodata.bookingroom.dto.response;

import com.metrodata.bookingroom.entity.enums.BookingStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;
import java.time.LocalDateTime;
import java.util.List;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class BookingResponse {
    private Long id;
    private String title;
    private String bookedByName;
    private String email;
    private LocalDateTime startTime;
    private LocalDateTime endTime;
    private BookingStatus status;
    private Boolean isJoin;
    private List<RoomResponse> rooms;
    private Instant createdAt;
    private Instant updatedAt;
}
