package com.ngser.workshop.bo;

import com.ngser.workshop.bo.config.AppProperties;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.scheduling.annotation.EnableAsync;

@SpringBootApplication
@EnableConfigurationProperties(AppProperties.class)
@EnableAsync
public class WorkshopNgserBoApplication {

    public static void main(String[] args) {
        SpringApplication.run(WorkshopNgserBoApplication.class, args);
    }
}
