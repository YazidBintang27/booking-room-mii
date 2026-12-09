package com.metrodata.bookingroom.service;

import com.metrodata.bookingroom.entity.Booking;

public interface MailService {
    void sendBookingConfirmation(Booking booking);
    void sendBookingReminder(Booking booking);
}
