package com.ngser.workshop.bo.service.redis;

import lombok.RequiredArgsConstructor;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class BadgeIdempotencyService {

    private static final String KEY_PREFIX = "badge:scan:";
    private static final Duration TTL = Duration.ofHours(24);

    private final StringRedisTemplate redisTemplate;

    /**
     * SETNX atomique : retourne true si le scan est le premier (autorisé).
     */
    public boolean tryAcquireScan(UUID participantId) {
        String key = KEY_PREFIX + participantId;
        Boolean acquired = redisTemplate.opsForValue().setIfAbsent(key, "1", TTL);
        return Boolean.TRUE.equals(acquired);
    }
}
