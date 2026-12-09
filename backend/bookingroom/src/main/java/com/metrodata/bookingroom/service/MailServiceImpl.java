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
    public void sendBookingConfirmation(Booking booking) {
        String subject = "[Konfirmasi] Booking Ruangan: " + booking.getTitle();
        String body = """
                Halo %s,

                Booking ruangan Anda telah berhasil dibuat dan dikonfirmasi.

                Detail Booking:
                - Judul    : %s
                - Ruangan  : %s
                - Mulai    : %s
                - Selesai  : %s
                - Status   : %s

                Anda akan menerima email pengingat 1 jam sebelum jadwal dimulai. Terima kasih.
                """.formatted(
                booking.getBookedByName(),
                booking.getTitle(),
                formatRoomNames(booking),
                booking.getStartTime().format(DATE_TIME_FORMATTER),
                booking.getEndTime().format(DATE_TIME_FORMATTER),
                booking.getStatus()
        );

        sendMail(booking.getEmail(), subject, body);
    }

    @Override
    public void sendBookingReminder(Booking booking) {
        String subject = "[Reminder] Booking Ruangan: " + booking.getTitle() + " (1 Jam Lagi)";
        String body = """
                Halo %s,

                Ini adalah pengingat bahwa jadwal booking ruangan Anda akan segera dimulai dalam waktu kurang dari 1 jam.

                Detail Booking:
                - Judul    : %s
                - Ruangan  : %s
                - Mulai    : %s
                - Selesai  : %s

                Mohon mempersiapkan diri sebelum jadwal dimulai. Terima kasih.
                """.formatted(
                booking.getBookedByName(),
                booking.getTitle(),
                formatRoomNames(booking),
                booking.getStartTime().format(DATE_TIME_FORMATTER),
                booking.getEndTime().format(DATE_TIME_FORMATTER)
        );

        sendMail(booking.getEmail(), subject, body);
    }

    private void sendMail(String to, String subject, String body) {
        SimpleMailMessage message = new SimpleMailMessage();
        if (fromEmail != null && !fromEmail.isBlank()) {
            message.setFrom(fromEmail);
        }
        message.setTo(to);
        message.setSubject(subject);
        message.setText(body);

        mailSender.send(message);
    }

    private String formatRoomNames(Booking booking) {
        return booking.getRooms().stream()
                .sorted(Comparator.comparing(Room::getName))
                .map(room -> room.getName() + " (" + room.getFloor().getLabel() + ")")
                .collect(Collectors.joining(", "));
    }
}
