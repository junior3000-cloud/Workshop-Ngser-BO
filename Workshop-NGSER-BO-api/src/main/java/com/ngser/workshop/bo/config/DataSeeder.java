package com.ngser.workshop.bo.config;

import com.ngser.workshop.bo.domain.entity.User;
import com.ngser.workshop.bo.domain.enums.UserRole;
import com.ngser.workshop.bo.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
@Slf4j
public class DataSeeder implements CommandLineRunner {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final AppProperties appProperties;

    @Override
    public void run(String... args) {
        var seed = appProperties.getSeed().getSuperAdmin();
        if (seed == null || seed.getEmail() == null || seed.getEmail().isBlank()
                || seed.getPassword() == null || seed.getPassword().isBlank()) {
            return;
        }
        if (!userRepository.existsByEmailIgnoreCase(seed.getEmail())) {
            User admin = User.builder()
                    .email(seed.getEmail().toLowerCase())
                    .password(passwordEncoder.encode(seed.getPassword()))
                    .firstname("Super")
                    .lastname("Admin")
                    .role(UserRole.SUPER_ADMIN)
                    .active(true)
                    .build();
            userRepository.save(admin);
            log.info("Super administrateur initial créé: {}", seed.getEmail());
        }
    }
}
