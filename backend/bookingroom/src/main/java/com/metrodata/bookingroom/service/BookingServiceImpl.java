package com.metrodata.bookingroom.service;

import com.metrodata.bookingroom.dto.request.BookingRequest;
import com.metrodata.bookingroom.dto.response.BookingResponse;
import com.metrodata.bookingroom.entity.Booking;
import com.metrodata.bookingroom.entity.Room;
import com.metrodata.bookingroom.entity.enums.BookingStatus;
import com.metrodata.bookingroom.exception.BadRequestException;
import com.metrodata.bookingroom.exception.ConflictException;
import com.metrodata.bookingroom.exception.ResourceNotFoundException;
import com.metrodata.bookingroom.mapper.BookingMapper;
import com.metrodata.bookingroom.repository.BookingRepository;
import com.metrodata.bookingroom.repository.RoomRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class BookingServiceImpl implements BookingService {

    private final BookingRepository bookingRepository;
    private final RoomRepository roomRepository;
    private final BookingMapper bookingMapper;
    private final MailService mailService;

    @Override
    public List<BookingResponse> getAllBooking() {
        return bookingRepository.findAll().stream()
                .map(bookingMapper::toResponse)
                .toList();
    }

    @Override
    public BookingResponse getBookingById(Long id) {
        Booking booking = findBookingOrThrow(id);
        return bookingMapper.toResponse(booking);
    }

    @Override
    @Transactional
    public BookingResponse createBooking(BookingRequest request) {
        validateTimeRange(request.getStartTime(), request.getEndTime());
        Set<Room> rooms = resolveAndValidateRooms(request.getRoomIds());

        boolean hasConflict = bookingRepository.existsConflictingBooking(
                request.getRoomIds(),
                BookingStatus.CONFIRMED,
                request.getStartTime(),
                request.getEndTime()
        );
        if (hasConflict) {
            throw new ConflictException("One or more selected rooms are already booked for the requested time slot");
        }

        Booking booking = bookingMapper.toEntity(request, rooms);
        Booking saved = bookingRepository.save(booking);

        try {
            mailService.sendBookingConfirmation(saved);
            log.info("Sent booking confirmation email for booking id={} to {}", saved.getId(), saved.getEmail());
        } catch (Exception ex) {
            log.error("Failed to send booking confirmation email for booking id={} to {}: {}",
                    saved.getId(), saved.getEmail(), ex.getMessage());
        }

        return bookingMapper.toResponse(saved);
    }

    @Override
    @Transactional
    public BookingResponse updateBooking(Long id, BookingRequest request) {
        Booking booking = findBookingOrThrow(id);
        if (booking.getStatus() == BookingStatus.CANCELLED) {
            throw new BadRequestException("Cannot update a cancelled booking");
        }

        validateTimeRange(request.getStartTime(), request.getEndTime());
        Set<Room> rooms = resolveAndValidateRooms(request.getRoomIds());

        boolean hasConflict = bookingRepository.existsConflictingBookingExcludingId(
                request.getRoomIds(),
                BookingStatus.CONFIRMED,
                request.getStartTime(),
                request.getEndTime(),
                id
        );
        if (hasConflict) {
            throw new ConflictException("One or more selected rooms are already booked for the requested time slot");
        }

        boolean startTimeChanged = !booking.getStartTime().equals(request.getStartTime());

        booking.setTitle(request.getTitle());
        booking.setBookedByName(request.getBookedByName());
        booking.setEmail(request.getEmail());
        booking.setStartTime(request.getStartTime());
        booking.setEndTime(request.getEndTime());
        booking.setRooms(rooms);
        booking.setIsJoin(rooms.size() > 1);
        if (startTimeChanged) {
            booking.setReminderSent(false);
        }

        Booking updated = bookingRepository.save(booking);
        return bookingMapper.toResponse(updated);
    }

    @Override
    @Transactional
    public void cancelBooking(Long id) {
        Booking booking = findBookingOrThrow(id);
        if (booking.getStatus() == BookingStatus.CANCELLED) {
            throw new BadRequestException("Booking is already cancelled");
        }
        booking.setStatus(BookingStatus.CANCELLED);
        bookingRepository.save(booking);
    }

    @Override
    @Transactional
    public void deleteBooking(Long id) {
        Booking booking = findBookingOrThrow(id);
        bookingRepository.delete(booking);
    }

    private Booking findBookingOrThrow(Long id) {
        return bookingRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Booking not found with id: " + id));
    }

    private void validateTimeRange(LocalDateTime startTime, LocalDateTime endTime) {
        if (startTime == null || endTime == null) {
            throw new BadRequestException("Start time and end time are required");
        }
        if (!endTime.isAfter(startTime)) {
            throw new BadRequestException("End time must be after start time");
        }
    }

    private Set<Room> resolveAndValidateRooms(Set<Long> roomIds) {
        if (roomIds == null || roomIds.isEmpty()) {
            throw new BadRequestException("At least one room must be selected");
        }

        List<Room> foundRooms = roomRepository.findAllById(roomIds);
        if (foundRooms.size() != roomIds.size()) {
            Set<Long> foundIds = foundRooms.stream().map(Room::getId).collect(Collectors.toSet());
            Set<Long> missingIds = roomIds.stream()
                    .filter(roomId -> !foundIds.contains(roomId))
                    .collect(Collectors.toSet());
            throw new ResourceNotFoundException("Room not found with id: " + missingIds);
        }

        for (Room room : foundRooms) {
            if (!Boolean.TRUE.equals(room.getIsActive())) {
                throw new BadRequestException("Room '" + room.getName() + "' is currently inactive");
            }
        }

        if (foundRooms.size() > 1) {
            String firstGroup = foundRooms.get(0).getJoinGroup();
            boolean canJoin = firstGroup != null && !firstGroup.isBlank()
                    && foundRooms.stream().allMatch(room -> firstGroup.equals(room.getJoinGroup()));
            if (!canJoin) {
                throw new BadRequestException("Selected rooms cannot be joined together");
            }
        }

        return new HashSet<>(foundRooms);
    }
}
