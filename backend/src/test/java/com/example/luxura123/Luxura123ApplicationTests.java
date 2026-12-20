 package com.example.luxura123;

import com.example.luxura123.entity.Booking;
import com.example.luxura123.entity.BookingStatus;
import com.example.luxura123.entity.Role;
import com.example.luxura123.entity.Room;
import com.example.luxura123.entity.User;
import com.example.luxura123.repository.BookingRepository;
import com.example.luxura123.repository.RoomRepository;
import com.example.luxura123.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.time.LocalDate;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.forwardedUrl;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class Luxura123ApplicationTests {

	@Autowired
	private MockMvc mockMvc;

	@Autowired
	private UserRepository userRepository;

	@Autowired
	private RoomRepository roomRepository;

	@Autowired
	private BookingRepository bookingRepository;

	@Test
	void contextLoads() {
	}

	@Test
	void publicHomepageLoadsWithoutAuthentication() throws Exception {
		mockMvc.perform(get("/"))
			.andExpect(status().isOk())
			.andExpect(forwardedUrl("index.html"));

		mockMvc.perform(get("/index.html"))
			.andExpect(status().isOk())
			.andExpect(content().contentTypeCompatibleWith("text/html"))
			.andExpect(content().string(org.hamcrest.Matchers.containsString("Find your stillness")));
	}

	@Test
	void publicRoomApiLoadsWithoutAuthentication() throws Exception {
		mockMvc.perform(get("/api/rooms"))
			.andExpect(status().isOk())
			.andExpect(content().contentTypeCompatibleWith("application/json"))
			.andExpect(jsonPath("$").isArray());
	}

	@Test
	void frontendPreflightFromViteOriginIsAllowed() throws Exception {
		mockMvc.perform(options("/api/auth/login")
				.header("Origin", "http://localhost:5173")
				.header("Access-Control-Request-Method", "POST")
				.header("Access-Control-Request-Headers", "content-type,authorization"))
			.andExpect(status().isOk())
			.andExpect(header().string("Access-Control-Allow-Origin", "http://localhost:5173"))
			.andExpect(header().string("Access-Control-Allow-Methods", org.hamcrest.Matchers.containsString("POST")));
	}

	@Test
	@WithMockUser(username = "guest@example.com", roles = "CUSTOMER")
	void customerBookingResponseDoesNotExposePassword() throws Exception {
		User customer = new User();
		customer.setFullName("Test Guest");
		customer.setEmail("guest@example.com");
		customer.setPassword("stored-password-hash");
		customer.setRole(Role.CUSTOMER);
		customer = userRepository.saveAndFlush(customer);

		Room room = new Room();
		room.setName("Ocean View");
		room.setCategory("Suite");
		room.setPricePerNight(new BigDecimal("125.00"));
		room.setCapacity(2);
		room.setTotalRooms(1);
		room.setActive(true);
		room = roomRepository.saveAndFlush(room);

		Booking booking = new Booking();
		booking.setCustomer(customer);
		booking.setRoom(room);
		booking.setCheckIn(LocalDate.now().plusDays(1));
		booking.setCheckOut(LocalDate.now().plusDays(2));
		booking.setGuests(2);
		booking.setTotalAmount(new BigDecimal("125.00"));
		booking.setStatus(BookingStatus.CONFIRMED);
		bookingRepository.saveAndFlush(booking);

		MvcResult result = mockMvc.perform(get("/api/customer/bookings"))
			.andExpect(status().isOk())
			.andExpect(jsonPath("$[0].customerName").value("Test Guest"))
			.andExpect(jsonPath("$[0].roomName").value("Ocean View"))
			.andReturn();

		assertFalse(result.getResponse().getContentAsString().contains("stored-password-hash"));
	}
}
