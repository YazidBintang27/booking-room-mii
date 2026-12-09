package com.metrodata.bookingroom.service;

import com.metrodata.bookingroom.dto.response.BookingResponse;
import com.metrodata.bookingroom.entity.Booking;

public interface MailService {
    void sendBookingConfirmation(BookingResponse booking);
    void sendBookingReminder(Booking booking);
}
