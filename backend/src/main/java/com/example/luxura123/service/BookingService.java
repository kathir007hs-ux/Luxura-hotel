package com.example.luxura123.service;

import com.example.luxura123.dto.BookingRequest;
import com.example.luxura123.dto.BookingResponse;
import com.example.luxura123.entity.Booking;
import com.example.luxura123.entity.BookingStatus;
import com.example.luxura123.entity.Room;
import com.example.luxura123.entity.User;
import com.example.luxura123.repository.BookingRepository;
import com.example.luxura123.repository.RoomRepository;
import com.example.luxura123.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.temporal.ChronoUnit;
import java.util.List;

@Service
public class BookingService {
    private final BookingRepository bookingRepository;
    private final RoomRepository roomRepository;
    private final UserRepository userRepository;

    public BookingService(BookingRepository bookingRepository, RoomRepository roomRepository,
                          UserRepository userRepository) {
        this.bookingRepository = bookingRepository;
        this.roomRepository = roomRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public BookingResponse create(String email, BookingRequest request) {
        if (!request.getCheckOut().isAfter(request.getCheckIn())) {
            throw new IllegalArgumentException("Check-out date must be after check-in date");
        }
        if (request.getCheckIn().isBefore(java.time.LocalDate.now())) {
            throw new IllegalArgumentException("Check-in date cannot be in the past");
        }

        User customer = userRepository.findByEmail(email)
            .orElseThrow(() -> new IllegalArgumentException("Customer not found"));
        Room room = roomRepository.findByIdForUpdate(request.getRoomId())
            .orElseThrow(() -> new IllegalArgumentException("Room not found"));
        if (!room.isActive()) {
            throw new IllegalArgumentException("This room is not available");
        }
        if (request.getGuests() > room.getCapacity()) {
            throw new IllegalArgumentException("Guest count exceeds room capacity");
        }

        long overlapping = bookingRepository.countOverlappingBookings(
            room.getId(), request.getCheckIn(), request.getCheckOut(),
            List.of(BookingStatus.PENDING, BookingStatus.CONFIRMED));
        if (overlapping >= room.getTotalRooms()) {
            throw new IllegalArgumentException("Room is fully booked for the selected dates");
        }

        long nights = ChronoUnit.DAYS.between(request.getCheckIn(), request.getCheckOut());
        Booking booking = new Booking();
        booking.setCustomer(customer);
        booking.setRoom(room);
        booking.setCheckIn(request.getCheckIn());
        booking.setCheckOut(request.getCheckOut());
        booking.setGuests(request.getGuests());
        booking.setTotalAmount(room.getPricePerNight().multiply(BigDecimal.valueOf(nights)));
        booking.setStatus(BookingStatus.PENDING);
        return BookingResponse.from(bookingRepository.save(booking));
    }

    @Transactional(readOnly = true)
    public List<BookingResponse> customerBookings(String email) {
        User customer = userRepository.findByEmail(email)
            .orElseThrow(() -> new IllegalArgumentException("Customer not found"));
        return bookingRepository.findByCustomerIdOrderByCreatedAtDesc(customer.getId())
            .stream()
            .map(BookingResponse::from)
            .toList();
    }

    @Transactional(readOnly = true)
    public List<BookingResponse> allBookings() {
        return bookingRepository.findAllByOrderByCreatedAtDesc()
            .stream()
            .map(BookingResponse::from)
            .toList();
    }

    @Transactional
    public BookingResponse updateStatus(Long id, BookingStatus status) {
        Booking booking = bookingRepository.findById(id)
            .orElseThrow(() -> new IllegalArgumentException("Booking not found"));
        booking.setStatus(status);
        return BookingResponse.from(bookingRepository.save(booking));
    }

    @Transactional
    public void cancel(String email, Long id) {
        Booking booking = bookingRepository.findById(id)
            .orElseThrow(() -> new IllegalArgumentException("Booking not found"));
        if (!booking.getCustomer().getEmail().equalsIgnoreCase(email)) {
            throw new IllegalArgumentException("Cannot cancel another customer's booking");
        }
        if (booking.getStatus() == BookingStatus.COMPLETED) {
            throw new IllegalArgumentException("Completed bookings cannot be cancelled");
        }
        booking.setStatus(BookingStatus.CANCELLED);
        bookingRepository.save(booking);
    }
}
