package com.metrodata.bookingroom.repository;

import com.metrodata.bookingroom.entity.Room;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface RoomRepository extends JpaRepository<Room, Long> {
    Optional<Room> findByNameIgnoreCase(String name);
    boolean existsByNameIgnoreCase(String name);
    boolean existsByNameIgnoreCaseAndIdNot(String name, Long id);
    boolean existsByRoomCodeIgnoreCase(String roomCode);
    boolean existsByRoomCodeIgnoreCaseAndIdNot(String roomCode, Long id);
}
