package com.example.luxura.repository;

import com.example.luxura.model.AuthSession;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.EntityGraph;

import java.time.Instant;
import java.util.Optional;

public interface AuthSessionRepository extends JpaRepository<AuthSession, String> {
	@EntityGraph(attributePaths = "user")
	Optional<AuthSession> findByTokenHashAndExpiresAtAfter(String tokenHash, Instant now);
}
