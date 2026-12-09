package com.metrodata.bookingroom.controller;

import com.metrodata.bookingroom.dto.request.RoomRequest;
import com.metrodata.bookingroom.dto.response.BaseResponse;
import com.metrodata.bookingroom.dto.response.RoomResponse;
import com.metrodata.bookingroom.service.RoomService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/rooms")
@RequiredArgsConstructor
public class RoomController {

    private final RoomService roomService;

    @GetMapping
    public ResponseEntity<BaseResponse<List<RoomResponse>>> getAllRooms() {
        List<RoomResponse> rooms = roomService.getAllRooms();
        BaseResponse<List<RoomResponse>> response = BaseResponse.<List<RoomResponse>>builder()
                .success(true)
                .status(HttpStatus.OK.value())
                .message("Rooms retrieved successfully")
                .data(rooms)
                .build();
        return ResponseEntity.ok(response);
    }

    @GetMapping("/{id}")
    public ResponseEntity<BaseResponse<RoomResponse>> getRoomById(@PathVariable Long id) {
        RoomResponse room = roomService.getRoomById(id);
        BaseResponse<RoomResponse> response = BaseResponse.<RoomResponse>builder()
                .success(true)
                .status(HttpStatus.OK.value())
                .message("Room retrieved successfully")
                .data(room)
                .build();
        return ResponseEntity.ok(response);
    }

    @PostMapping
    public ResponseEntity<BaseResponse<RoomResponse>> createRoom(@Valid @RequestBody RoomRequest request) {
        RoomResponse room = roomService.createRoom(request);
        BaseResponse<RoomResponse> response = BaseResponse.<RoomResponse>builder()
                .success(true)
                .status(HttpStatus.CREATED.value())
                .message("Room created successfully")
                .data(room)
                .build();
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @PutMapping("/{id}")
    public ResponseEntity<BaseResponse<RoomResponse>> updateRoom(
            @PathVariable Long id,
            @Valid @RequestBody RoomRequest request
    ) {
        RoomResponse room = roomService.updateRoom(id, request);
        BaseResponse<RoomResponse> response = BaseResponse.<RoomResponse>builder()
                .success(true)
                .status(HttpStatus.OK.value())
                .message("Room updated successfully")
                .data(room)
                .build();
        return ResponseEntity.ok(response);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<BaseResponse<Void>> deleteRoom(@PathVariable Long id) {
        roomService.deleteRoom(id);
        BaseResponse<Void> response = BaseResponse.<Void>builder()
                .success(true)
                .status(HttpStatus.OK.value())
                .message("Room deleted successfully")
                .build();
        return ResponseEntity.ok(response);
    }
}
