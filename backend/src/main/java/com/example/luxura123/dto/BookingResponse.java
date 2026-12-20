package com.example.luxura123.dto;

import com.example.luxura123.entity.Booking;
import com.example.luxura123.entity.BookingStatus;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

public class BookingResponse {
    private final Long id;
    private final Long customerId;
    private final String customerName;
    private final Long roomId;
    private final String roomName;
    private final LocalDate checkIn;
    private final LocalDate checkOut;
    private final int guests;
    private final BigDecimal totalAmount;
    private final BookingStatus status;
    private final LocalDateTime createdAt;

    private BookingResponse(Booking booking) {
        this.id = booking.getId();
        this.customerId = booking.getCustomer().getId();
        this.customerName = booking.getCustomer().getFullName();
        this.roomId = booking.getRoom().getId();
        this.roomName = booking.getRoom().getName();
        this.checkIn = booking.getCheckIn();
        this.checkOut = booking.getCheckOut();
        this.guests = booking.getGuests();
        this.totalAmount = booking.getTotalAmount();
        this.status = booking.getStatus();
        this.createdAt = booking.getCreatedAt();
    }

    public static BookingResponse from(Booking booking) {
        return new BookingResponse(booking);
    }

    public Long getId() { return id; }
    public Long getCustomerId() { return customerId; }
    public String getCustomerName() { return customerName; }
    public Long getRoomId() { return roomId; }
    public String getRoomName() { return roomName; }
    public LocalDate getCheckIn() { return checkIn; }
    public LocalDate getCheckOut() { return checkOut; }
    public int getGuests() { return guests; }
    public BigDecimal getTotalAmount() { return totalAmount; }
    public BookingStatus getStatus() { return status; }
    public LocalDateTime getCreatedAt() { return createdAt; }
}
