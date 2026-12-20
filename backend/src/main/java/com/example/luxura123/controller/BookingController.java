package com.example.luxura123.controller;

import com.example.luxura123.dto.BookingRequest;
import com.example.luxura123.dto.BookingResponse;
import com.example.luxura123.entity.BookingStatus;
import com.example.luxura123.service.BookingService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.util.List;

@RestController
@RequestMapping("/api")
public class BookingController {
    private final BookingService bookingService;

    public BookingController(BookingService bookingService) {
        this.bookingService = bookingService;
    }

    @PostMapping("/bookings")
    public ResponseEntity<BookingResponse> create(
            Principal principal, @Valid @RequestBody BookingRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(bookingService.create(principal.getName(), request));
    }

    @GetMapping("/customer/bookings")
    public List<BookingResponse> customerBookings(Principal principal) {
        return bookingService.customerBookings(principal.getName());
    }

    @PutMapping("/customer/bookings/{id}/cancel")
    public ResponseEntity<Void> cancel(Principal principal, @PathVariable Long id) {
        bookingService.cancel(principal.getName(), id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/admin/bookings")
    public List<BookingResponse> allBookings() {
        return bookingService.allBookings();
    }

    @PutMapping("/admin/bookings/{id}/status")
    public BookingResponse updateStatus(
            @PathVariable Long id, @RequestParam BookingStatus status) {
        return bookingService.updateStatus(id, status);
    }
}
