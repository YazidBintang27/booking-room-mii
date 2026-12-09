package com.metrodata.bookingroom.repository;

import com.metrodata.bookingroom.entity.Booking;
import com.metrodata.bookingroom.entity.enums.BookingStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.Collection;

@Repository
public interface BookingRepository extends JpaRepository<Booking, Long> {

    @Query("""
            SELECT COUNT(b) > 0 FROM Booking b
            JOIN b.rooms r
            WHERE r.id IN :roomIds
              AND b.status = :status
              AND b.startTime < :endTime
              AND b.endTime > :startTime
            """)
    boolean existsConflictingBooking(
            @Param("roomIds") Collection<Long> roomIds,
            @Param("status") BookingStatus status,
            @Param("startTime") LocalDateTime startTime,
            @Param("endTime") LocalDateTime endTime
    );

    @Query("""
            SELECT COUNT(b) > 0 FROM Booking b
            JOIN b.rooms r
            WHERE r.id IN :roomIds
              AND b.status = :status
              AND b.id <> :excludeBookingId
              AND b.startTime < :endTime
              AND b.endTime > :startTime
            """)
    boolean existsConflictingBookingExcludingId(
            @Param("roomIds") Collection<Long> roomIds,
            @Param("status") BookingStatus status,
            @Param("startTime") LocalDateTime startTime,
            @Param("endTime") LocalDateTime endTime,
            @Param("excludeBookingId") Long excludeBookingId
    );

    boolean existsByRoomsId(Long roomId);
}
