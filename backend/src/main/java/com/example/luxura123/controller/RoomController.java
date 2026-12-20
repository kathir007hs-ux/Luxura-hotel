package com.example.luxura123.controller;

import com.example.luxura123.dto.RoomRequest;
import com.example.luxura123.entity.Room;
import com.example.luxura123.service.RoomService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
public class RoomController {
    private final RoomService roomService;

    public RoomController(RoomService roomService) {
        this.roomService = roomService;
    }

    @GetMapping("/rooms")
    public List<Room> allRooms() {
        return roomService.getActiveRooms();
    }

    @GetMapping("/rooms/{id}")
    public Room room(@PathVariable Long id) {
        return roomService.getActiveRoom(id);
    }

    @PostMapping("/admin/rooms")
    public ResponseEntity<Room> create(@Valid @RequestBody RoomRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(roomService.create(request));
    }

    @PutMapping("/admin/rooms/{id}")
    public Room update(@PathVariable Long id, @Valid @RequestBody RoomRequest request) {
        return roomService.update(id, request);
    }

    @DeleteMapping("/admin/rooms/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        roomService.delete(id);
        return ResponseEntity.noContent().build();
    }
}
