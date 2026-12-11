package com.metrodata.bookingroom.mapper;

import com.metrodata.bookingroom.dto.request.BookingRequest;
import com.metrodata.bookingroom.dto.response.BookingResponse;
import com.metrodata.bookingroom.dto.response.RoomResponse;
import com.metrodata.bookingroom.entity.Booking;
import com.metrodata.bookingroom.entity.Room;
import com.metrodata.bookingroom.entity.enums.BookingStatus;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.util.Collections;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

@Component
@RequiredArgsConstructor
public class BookingMapper {

    private final RoomMapper roomMapper;

    public Booking toEntity(BookingRequest request, Set<Room> rooms, String bookingCode) {
        Set<Room> bookingRooms = rooms != null ? new HashSet<>(rooms) : new HashSet<>();
        return Booking.builder()
                .bookingCode(bookingCode)
                .title(request.getTitle())
                .bookedByName(request.getBookedByName())
                .email(request.getEmail())
                .startTime(request.getStartTime())
                .endTime(request.getEndTime())
                .status(BookingStatus.CONFIRMED)
                .isJoin(bookingRooms.size() > 1)
                .rooms(bookingRooms)
                .build();
    }

    public BookingResponse toResponse(Booking booking) {
        return toResponse(booking, true);
    }

    public BookingResponse toResponseWithCode(Booking booking) {
        return toResponse(booking, true);
    }

    private BookingResponse toResponse(Booking booking, boolean includeBookingCode) {
        if (booking == null) {
            return null;
        }
        List<RoomResponse> rooms = booking.getRooms() == null
                ? Collections.emptyList()
                : booking.getRooms().stream()
                        .sorted(Comparator.comparing(r -> r.getName() != null ? r.getName() : ""))
                        .map(roomMapper::toResponse)
                        .toList();

        return BookingResponse.builder()
                .id(booking.getId())
                .bookingCode(includeBookingCode ? booking.getBookingCode() : null)
                .title(booking.getTitle())
                .bookedByName(booking.getBookedByName())
                .email(booking.getEmail())
                .startTime(booking.getStartTime())
                .endTime(booking.getEndTime())
                .status(booking.getStatus())
                .isJoin(booking.getIsJoin())
                .rooms(rooms)
                .createdAt(booking.getCreatedAt())
                .updatedAt(booking.getUpdatedAt())
                .build();
    }
}
