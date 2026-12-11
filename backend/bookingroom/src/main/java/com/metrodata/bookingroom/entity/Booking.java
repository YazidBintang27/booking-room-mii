package com.metrodata.bookingroom.entity;

import com.metrodata.bookingroom.entity.enums.BookingStatus;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;
import java.util.HashSet;
import java.util.Set;

@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Setter
@Getter
@Table(name = "tb_bookings")
public class Booking extends BaseEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "booking_code", unique = true, length = 20)
    private String bookingCode;

    @Column(nullable = false)
    private String title;

    @Column(name = "booked_by_name", nullable = false)
    private String bookedByName;

    @Column(nullable = false)
    private String email;

    @Column(name = "start_time", nullable = false)
    private LocalDateTime startTime;

    @Column(name = "end_time", nullable = false)
    private LocalDateTime endTime;

    @Builder.Default
    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private BookingStatus status = BookingStatus.CONFIRMED;

    @Builder.Default
    @Column(name = "is_join", nullable = false)
    private Boolean isJoin = false;

    @Builder.Default
    @Column(name = "reminder_sent", nullable = false, columnDefinition = "boolean default false")
    private Boolean reminderSent = false;

    @Builder.Default
    @ManyToMany
    @JoinTable(
            name = "tb_booking_rooms",
            joinColumns = @JoinColumn(name = "booking_id"),
            inverseJoinColumns = @JoinColumn(name = "room_id")
    )
    private Set<Room> rooms = new HashSet<>();

    @PrePersist
    @PreUpdate
    private void syncJoinStatus() {
        this.isJoin = this.rooms != null && this.rooms.size() > 1;
    }
}
