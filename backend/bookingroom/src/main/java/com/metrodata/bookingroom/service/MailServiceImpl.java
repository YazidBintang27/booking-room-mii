package com.metrodata.bookingroom.service;

import com.metrodata.bookingroom.entity.Booking;
import com.metrodata.bookingroom.entity.Room;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

import java.time.format.DateTimeFormatter;
import java.util.Comparator;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class MailServiceImpl implements MailService {

    private static final DateTimeFormatter DATE_TIME_FORMATTER = DateTimeFormatter.ofPattern("dd MMM yyyy, HH:mm");

    private final JavaMailSender mailSender;

    @Value("${spring.mail.username:}")
    private String fromEmail;

    @Override
    public void sendBookingReminder(Booking booking) {
        SimpleMailMessage message = new SimpleMailMessage();
        if (fromEmail != null && !fromEmail.isBlank()) {
            message.setFrom(fromEmail);
        }
        message.setTo(booking.getEmail());
        message.setSubject("[Reminder] Booking Ruangan: " + booking.getTitle() + " (10 Menit Lagi)");
        message.setText(buildReminderBody(booking));

        mailSender.send(message);
    }

    private String buildReminderBody(Booking booking) {
        String roomNames = booking.getRooms().stream()
                .sorted(Comparator.comparing(Room::getName))
                .map(room -> room.getName() + " (" + room.getFloor().getLabel() + ")")
                .collect(Collectors.joining(", "));

        return """
                Halo %s,

                Ini adalah pengingat bahwa jadwal booking ruangan Anda akan segera dimulai dalam waktu kurang dari 10 menit.

                Detail Booking:
                - Judul    : %s
                - Ruangan  : %s
                - Mulai    : %s
                - Selesai  : %s

                Mohon mempersiapkan diri sebelum jadwal dimulai. Terima kasih.
                """.formatted(
                booking.getBookedByName(),
                booking.getTitle(),
                roomNames,
                booking.getStartTime().format(DATE_TIME_FORMATTER),
                booking.getEndTime().format(DATE_TIME_FORMATTER)
        );
    }
}
