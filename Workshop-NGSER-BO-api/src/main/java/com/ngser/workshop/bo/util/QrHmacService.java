package com.ngser.workshop.bo.util;

import com.ngser.workshop.bo.config.AppProperties;
import com.ngser.workshop.bo.exception.ApiException;
import com.ngser.workshop.bo.exception.ErrorCode;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Base64;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class QrHmacService {

    private static final String HMAC_ALGO = "HmacSHA256";
    private static final String SEPARATOR = "|";

    private final AppProperties appProperties;

    public QrPayload generate(UUID participantId) {
        long expiresAt = Instant.now()
                .plusSeconds(appProperties.getQr().getExpirationDays() * 86_400L)
                .getEpochSecond();
        String payload = participantId + SEPARATOR + expiresAt;
        String signature = sign(payload);
        String token = Base64.getUrlEncoder().withoutPadding()
                .encodeToString((payload + SEPARATOR + signature).getBytes(StandardCharsets.UTF_8));
        return new QrPayload(token, signature, expiresAt);
    }

    public UUID validateAndExtractParticipantId(String qrToken) {
        try {
            String decoded = new String(Base64.getUrlDecoder().decode(qrToken), StandardCharsets.UTF_8);
            String[] parts = decoded.split("\\|");
            if (parts.length != 3) {
                throw invalid();
            }
            UUID participantId = UUID.fromString(parts[0]);
            long expiresAt = Long.parseLong(parts[1]);
            String providedSignature = parts[2];
            String payload = parts[0] + SEPARATOR + parts[1];
            if (!sign(payload).equals(providedSignature)) {
                throw invalid();
            }
            if (Instant.now().getEpochSecond() > expiresAt) {
                throw new ApiException(ErrorCode.QR_EXPIRED, HttpStatus.BAD_REQUEST, "QR code expiré");
            }
            return participantId;
        } catch (ApiException e) {
            throw e;
        } catch (Exception e) {
            throw invalid();
        }
    }

    private String sign(String payload) {
        try {
            Mac mac = Mac.getInstance(HMAC_ALGO);
            mac.init(new SecretKeySpec(
                    appProperties.getQr().getHmacSecret().getBytes(StandardCharsets.UTF_8), HMAC_ALGO));
            byte[] hash = mac.doFinal(payload.getBytes(StandardCharsets.UTF_8));
            return Base64.getUrlEncoder().withoutPadding().encodeToString(hash);
        } catch (Exception e) {
            throw new IllegalStateException("Impossible de signer le QR code", e);
        }
    }

    private ApiException invalid() {
        return new ApiException(ErrorCode.QR_INVALID, HttpStatus.BAD_REQUEST, "QR code invalide ou falsifié");
    }

    public record QrPayload(String token, String signature, long expiresAtEpoch) {
    }
}
