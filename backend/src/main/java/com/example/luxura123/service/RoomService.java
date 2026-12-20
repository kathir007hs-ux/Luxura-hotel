package com.example.luxura123.service;

import com.example.luxura123.dto.RoomRequest;
import com.example.luxura123.entity.Room;
import com.example.luxura123.repository.RoomRepository;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class RoomService {
    private final RoomRepository roomRepository;

    public RoomService(RoomRepository roomRepository) {
        this.roomRepository = roomRepository;
    }

    public List<Room> getActiveRooms() {
        return roomRepository.findByActiveTrue();
    }

    public Room getRoom(Long id) {
        return roomRepository.findById(id)
            .orElseThrow(() -> new IllegalArgumentException("Room not found"));
    }

    public Room getActiveRoom(Long id) {
        Room room = getRoom(id);
        if (!room.isActive()) {
            throw new IllegalArgumentException("Room not found");
        }
        return room;
    }

    public Room create(RoomRequest request) {
        if (roomRepository.existsByNameIgnoreCase(request.getName().trim())) {
            throw new IllegalArgumentException("A room with this name already exists");
        }
        return roomRepository.save(map(new Room(), request));
    }

    public Room update(Long id, RoomRequest request) {
        Room room = getRoom(id);
        return roomRepository.save(map(room, request));
    }

    public void delete(Long id) {
        Room room = getRoom(id);
        room.setActive(false);
        roomRepository.save(room);
    }

    private Room map(Room room, RoomRequest request) {
        room.setName(request.getName().trim());
        room.setCategory(request.getCategory().trim());
        room.setDescription(request.getDescription());
        room.setPricePerNight(request.getPricePerNight());
        room.setCapacity(request.getCapacity());
        room.setTotalRooms(request.getTotalRooms());
        room.setActive(request.isActive());
        return room;
    }
}
