package com.metrodata.bookingroom.scheduler;

import com.metrodata.bookingroom.entity.Booking;
import com.metrodata.bookingroom.entity.enums.BookingStatus;
import com.metrodata.bookingroom.repository.BookingRepository;
import com.metrodata.bookingroom.service.MailService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;
import java.util.List;

@Slf4j
@Component
@RequiredArgsConstructor
public class BookingReminderScheduler {

    private static final long REMINDER_MINUTES_BEFORE = 10;

    private final BookingRepository bookingRepository;
    private final MailService mailService;

    @Scheduled(fixedRateString = "${app.reminder.check-interval-ms:60000}")
    public void sendUpcomingBookingReminders() {
        LocalDateTime now = LocalDateTime.now();
        LocalDateTime threshold = now.plusMinutes(REMINDER_MINUTES_BEFORE);

        List<Booking> dueBookings = bookingRepository.findBookingsDueForReminder(
                BookingStatus.CONFIRMED,
                now,
                threshold
        );

        for (Booking booking : dueBookings) {
            try {
                mailService.sendBookingReminder(booking);
                booking.setReminderSent(true);
                bookingRepository.save(booking);
                log.info("Sent 10-minute reminder email for booking id={} to {}", booking.getId(), booking.getEmail());
            } catch (Exception ex) {
                log.error("Failed to send reminder email for booking id={} to {}: {}",
                        booking.getId(), booking.getEmail(), ex.getMessage());
            }
        }
    }
}
