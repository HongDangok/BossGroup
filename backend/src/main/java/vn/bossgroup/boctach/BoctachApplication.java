package vn.bossgroup.boctach;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;

@SpringBootApplication
@ConfigurationPropertiesScan
public class BoctachApplication {

    public static void main(String[] args) {
        SpringApplication.run(BoctachApplication.class, args);
    }
}
