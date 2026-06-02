package com.ngser.workshop.bo.service.storage;

import com.ngser.workshop.bo.config.AppProperties;
import io.minio.BucketExistsArgs;
import io.minio.MakeBucketArgs;
import io.minio.MinioClient;
import io.minio.PutObjectArgs;
import jakarta.annotation.PostConstruct;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.io.ByteArrayInputStream;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Slf4j
public class MinioStorageService {

    private final MinioClient minioClient;
    private final AppProperties appProperties;

    @PostConstruct
    void ensureBucket() {
        try {
            String bucket = appProperties.getMinio().getBucket();
            boolean exists = minioClient.bucketExists(BucketExistsArgs.builder().bucket(bucket).build());
            if (!exists) {
                minioClient.makeBucket(MakeBucketArgs.builder().bucket(bucket).build());
                log.info("Bucket MinIO créé: {}", bucket);
            }
        } catch (Exception e) {
            log.warn("MinIO indisponible au démarrage: {}", e.getMessage());
        }
    }

    public String uploadQrPdf(byte[] pdfBytes, UUID participantId) {
        return upload("qr-codes/" + participantId + ".pdf", pdfBytes, "application/pdf");
    }

    public String uploadProfilePhoto(byte[] imageBytes, UUID userId, String contentType) {
        return upload("profiles/" + userId + ".jpg", imageBytes, contentType);
    }

    private String upload(String objectName, byte[] data, String contentType) {
        try {
            String bucket = appProperties.getMinio().getBucket();
            minioClient.putObject(PutObjectArgs.builder()
                    .bucket(bucket)
                    .object(objectName)
                    .stream(new ByteArrayInputStream(data), data.length, -1)
                    .contentType(contentType)
                    .build());
            return appProperties.getMinio().getEndpoint() + "/" + bucket + "/" + objectName;
        } catch (Exception e) {
            throw new IllegalStateException("Échec upload MinIO: " + objectName, e);
        }
    }
}
