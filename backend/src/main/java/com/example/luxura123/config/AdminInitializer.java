
package com.example.luxura123.config;

import com.example.luxura123.entity.Role;
import com.example.luxura123.entity.User;
import com.example.luxura123.repository.UserRepository;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

@Component
public class AdminInitializer implements ApplicationRunner {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Value("${app.admin.email:admin@gmail.com}")
    private String email;

    @Value("${app.admin.password}")
    private String password;

    @Value("${app.admin.reset-password:false}")
    private boolean resetPassword;

    public AdminInitializer(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder) {

        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(ApplicationArguments args) {

        User admin = userRepository.findByEmail(email)
                .orElse(null);

        if (admin == null) {

            admin = new User();
            admin.setFullName("Luxora Administrator");
            admin.setEmail(email);
            admin.setRole(Role.ADMIN);
            admin.setPassword(passwordEncoder.encode(password));

            userRepository.save(admin);

            System.out.println("LUXORA ADMIN CREATED");

        } else if (resetPassword) {

            admin.setPassword(passwordEncoder.encode(password));
            admin.setRole(Role.ADMIN);

            userRepository.save(admin);

            System.out.println("LUXORA ADMIN PASSWORD RESET SUCCESS");
        }
    }
}
