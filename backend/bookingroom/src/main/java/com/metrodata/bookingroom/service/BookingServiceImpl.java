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
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class BookingServiceImpl implements BookingService {

    private static final String BOOKING_CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    private static final int BOOKING_CODE_RANDOM_LENGTH = 6;
    private static final SecureRandom SECURE_RANDOM = new SecureRandom();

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
            throw new ConflictException("Satu atau lebih ruangan yang dipilih sudah dibooking pada rentang waktu tersebut");
        }

        String bookingCode = generateUniqueBookingCode();
        Booking booking = bookingMapper.toEntity(request, rooms, bookingCode);
        Booking saved = bookingRepository.saveAndFlush(booking);
        BookingResponse response = bookingMapper.toResponseWithCode(saved);

        mailService.sendBookingInformation(response);

        return response;
    }

    @Override
    @Transactional
    public BookingResponse updateBooking(Long id, BookingRequest request) {
        Booking booking = findBookingOrThrow(id);
        if (booking.getStatus() == BookingStatus.CANCELLED) {
            throw new BadRequestException("Booking yang sudah dibatalkan tidak dapat diubah");
        }
        assertBookingCodeMatches(booking, request.getBookingCode());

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
            throw new ConflictException("Satu atau lebih ruangan yang dipilih sudah dibooking pada rentang waktu tersebut");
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
    public void verifyBookingCode(Long id, String bookingCode) {
        Booking booking = findBookingOrThrow(id);
        assertBookingCodeMatches(booking, bookingCode);
    }

    @Override
    @Transactional
    public void cancelBooking(Long id, String bookingCode) {
        Booking booking = findBookingOrThrow(id);
        if (booking.getStatus() == BookingStatus.CANCELLED) {
            throw new BadRequestException("Booking ini sudah dibatalkan sebelumnya");
        }
        assertBookingCodeMatches(booking, bookingCode);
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

    private void assertBookingCodeMatches(Booking booking, String rawCode) {
        if (rawCode == null || rawCode.isBlank()) {
            throw new BadRequestException("Kode booking wajib diisi untuk mengubah atau membatalkan jadwal");
        }
        String normalizedInput = rawCode.trim().toUpperCase();
        String storedCode = booking.getBookingCode();
        if (storedCode == null || !storedCode.equalsIgnoreCase(normalizedInput)) {
            throw new BadRequestException("Kode booking tidak sesuai");
        }
    }

    private String generateUniqueBookingCode() {
        while (true) {
            StringBuilder sb = new StringBuilder("BK-");
            for (int i = 0; i < BOOKING_CODE_RANDOM_LENGTH; i++) {
                int idx = SECURE_RANDOM.nextInt(BOOKING_CODE_CHARS.length());
                sb.append(BOOKING_CODE_CHARS.charAt(idx));
            }
            String candidate = sb.toString();
            if (!bookingRepository.existsByBookingCodeIgnoreCase(candidate)) {
                return candidate;
            }
        }
    }

    private void validateTimeRange(LocalDateTime startTime, LocalDateTime endTime) {
        if (startTime == null || endTime == null) {
            throw new BadRequestException("Waktu mulai dan waktu selesai wajib diisi");
        }
        if (startTime.getDayOfWeek() == DayOfWeek.SUNDAY) {
            throw new BadRequestException("Booking tidak tersedia pada hari Minggu");
        }
        if (startTime.toLocalDate().isBefore(LocalDate.now())) {
            throw new BadRequestException("Tanggal booking tidak boleh di masa lalu");
        }
        if (!endTime.isAfter(startTime)) {
            throw new BadRequestException("Waktu selesai harus lebih akhir dari waktu mulai");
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
                throw new BadRequestException("Ruangan '" + room.getName() + "' sedang nonaktif dan tidak dapat dibooking");
            }
        }

        if (foundRooms.size() > 1) {
            if (foundRooms.size() != 2) {
                throw new BadRequestException("Maksimal hanya 2 ruangan yang dapat digabung dalam satu booking");
            }
            Room first = foundRooms.get(0);
            Room second = foundRooms.get(1);
            boolean canJoin = first.getFloor() == second.getFloor()
                    && first.getPartnerRoom() != null
                    && second.getPartnerRoom() != null
                    && first.getPartnerRoom().getId().equals(second.getId())
                    && second.getPartnerRoom().getId().equals(first.getId());
            if (!canJoin) {
                throw new BadRequestException("Ruangan yang dipilih tidak dapat digabung bersama");
            }
        }

        return new HashSet<>(foundRooms);
    }
}
