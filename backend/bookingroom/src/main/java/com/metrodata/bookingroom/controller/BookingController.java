package com.metrodata.bookingroom.controller;

import com.metrodata.bookingroom.dto.request.BookingCodeRequest;
import com.metrodata.bookingroom.dto.request.BookingRequest;
import com.metrodata.bookingroom.dto.response.BaseResponse;
import com.metrodata.bookingroom.dto.response.BookingResponse;
import com.metrodata.bookingroom.service.BookingService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/bookings")
@RequiredArgsConstructor
public class BookingController {

    private final BookingService bookingService;

    @GetMapping
    public ResponseEntity<BaseResponse<List<BookingResponse>>> getAllBooking() {
        List<BookingResponse> bookings = bookingService.getAllBooking();
        BaseResponse<List<BookingResponse>> response = BaseResponse.<List<BookingResponse>>builder()
                .success(true)
                .status(HttpStatus.OK.value())
                .message("Bookings retrieved successfully")
                .data(bookings)
                .build();
        return ResponseEntity.ok(response);
    }

    @GetMapping("/{id}")
    public ResponseEntity<BaseResponse<BookingResponse>> getBookingById(@PathVariable Long id) {
        BookingResponse booking = bookingService.getBookingById(id);
        BaseResponse<BookingResponse> response = BaseResponse.<BookingResponse>builder()
                .success(true)
                .status(HttpStatus.OK.value())
                .message("Booking retrieved successfully")
                .data(booking)
                .build();
        return ResponseEntity.ok(response);
    }

    @PostMapping
    public ResponseEntity<BaseResponse<BookingResponse>> createBooking(@Valid @RequestBody BookingRequest request) {
        BookingResponse booking = bookingService.createBooking(request);
        BaseResponse<BookingResponse> response = BaseResponse.<BookingResponse>builder()
                .success(true)
                .status(HttpStatus.CREATED.value())
                .message("Booking created successfully")
                .data(booking)
                .build();
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @PutMapping("/{id}")
    public ResponseEntity<BaseResponse<BookingResponse>> updateBooking(
            @PathVariable Long id,
            @Valid @RequestBody BookingRequest request
    ) {
        BookingResponse booking = bookingService.updateBooking(id, request);
        BaseResponse<BookingResponse> response = BaseResponse.<BookingResponse>builder()
                .success(true)
                .status(HttpStatus.OK.value())
                .message("Booking updated successfully")
                .data(booking)
                .build();
        return ResponseEntity.ok(response);
    }

    @PostMapping("/{id}/verify-code")
    public ResponseEntity<BaseResponse<Void>> verifyBookingCode(
            @PathVariable Long id,
            @Valid @RequestBody BookingCodeRequest request
    ) {
        bookingService.verifyBookingCode(id, request.getBookingCode());
        BaseResponse<Void> response = BaseResponse.<Void>builder()
                .success(true)
                .status(HttpStatus.OK.value())
                .message("Kode booking valid")
                .build();
        return ResponseEntity.ok(response);
    }

    @PatchMapping("/{id}/cancel")
    public ResponseEntity<BaseResponse<Void>> cancelBooking(
            @PathVariable Long id,
            @Valid @RequestBody BookingCodeRequest request
    ) {
        bookingService.cancelBooking(id, request.getBookingCode());
        BaseResponse<Void> response = BaseResponse.<Void>builder()
                .success(true)
                .status(HttpStatus.OK.value())
                .message("Booking cancelled successfully")
                .build();
        return ResponseEntity.ok(response);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<BaseResponse<Void>> deleteBooking(@PathVariable Long id) {
        bookingService.deleteBooking(id);
        BaseResponse<Void> response = BaseResponse.<Void>builder()
                .success(true)
                .status(HttpStatus.OK.value())
                .message("Booking deleted successfully")
                .build();
        return ResponseEntity.ok(response);
    }
}
