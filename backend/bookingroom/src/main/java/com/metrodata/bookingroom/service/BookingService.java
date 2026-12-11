package com.metrodata.bookingroom.service;

import com.metrodata.bookingroom.dto.request.BookingRequest;
import com.metrodata.bookingroom.dto.response.BookingResponse;

import java.util.List;

public interface BookingService {
    List<BookingResponse> getAllBooking();
    BookingResponse getBookingById(Long id);
    BookingResponse createBooking(BookingRequest request);
    BookingResponse updateBooking(Long id, BookingRequest request);
    void verifyBookingCode(Long id, String bookingCode);
    void cancelBooking(Long id, String bookingCode);
    void deleteBooking(Long id);
}
