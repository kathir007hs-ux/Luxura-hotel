package com.example.luxura123.controller;

import com.example.luxura123.entity.BookingStatus;
import com.example.luxura123.entity.Role;
import com.example.luxura123.repository.BookingRepository;
import com.example.luxura123.repository.RoomRepository;
import com.example.luxura123.repository.UserRepository;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.LinkedHashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/admin")
public class AdminDashboardController {
    private final BookingRepository bookingRepository;
    private final RoomRepository roomRepository;
    private final UserRepository userRepository;

    public AdminDashboardController(BookingRepository bookingRepository,
                                    RoomRepository roomRepository,
                                    UserRepository userRepository) {
        this.bookingRepository = bookingRepository;
        this.roomRepository = roomRepository;
        this.userRepository = userRepository;
    }

    @GetMapping("/dashboard")
    public Map<String, Long> dashboard() {
        Map<String, Long> report = new LinkedHashMap<>();
        report.put("customers", userRepository.countByRole(Role.CUSTOMER));
        report.put("rooms", roomRepository.countByActiveTrue());
        report.put("bookings", bookingRepository.count());
        report.put("pendingBookings", bookingRepository.countByStatus(BookingStatus.PENDING));
        report.put("confirmedBookings", bookingRepository.countByStatus(BookingStatus.CONFIRMED));
        return report;
    }
}
