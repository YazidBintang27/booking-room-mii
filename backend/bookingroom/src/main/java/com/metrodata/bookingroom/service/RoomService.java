package com.metrodata.bookingroom.service;

import com.metrodata.bookingroom.dto.request.RoomRequest;
import com.metrodata.bookingroom.dto.response.RoomResponse;

import java.util.List;

public interface RoomService {
    List<RoomResponse> getAllRooms();
    RoomResponse getRoomById(Long id);
    RoomResponse createRoom(RoomRequest request);
    RoomResponse updateRoom(Long id, RoomRequest request);
    void deleteRoom(Long id);
}
