package com.ngser.workshop.bo.service.redis;

import lombok.RequiredArgsConstructor;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class RefreshTokenStore {

    private static final String KEY_PREFIX = "refresh:";

    private final StringRedisTemplate redisTemplate;

    public void store(UUID userId, String jti, Duration ttl) {
        redisTemplate.opsForValue().set(KEY_PREFIX + userId + ":" + jti, "1", ttl);
    }

    public boolean exists(UUID userId, String jti) {
        return Boolean.TRUE.equals(redisTemplate.hasKey(KEY_PREFIX + userId + ":" + jti));
    }

    public void revoke(UUID userId, String jti) {
        redisTemplate.delete(KEY_PREFIX + userId + ":" + jti);
    }

    public void revokeAllForUser(UUID userId) {
        var keys = redisTemplate.keys(KEY_PREFIX + userId + ":*");
        if (keys != null && !keys.isEmpty()) {
            redisTemplate.delete(keys);
        }
    }
}
