package com.pokeletter;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;
import org.springframework.context.ConfigurableApplicationContext;
import org.springframework.core.env.Profiles;

@SpringBootApplication
@ConfigurationPropertiesScan
public class BackendApplication {

	public static void main(String[] args) {
		ConfigurableApplicationContext context = SpringApplication.run(BackendApplication.class, args);
		// 시드는 한 번 실행하고 끝나는 명령이다. 예약 작업 스레드가 남아 있어 직접 닫고 끝낸다 (#160).
		// 시드가 실패하면 run()이 예외를 던져 0이 아닌 코드로 끝난다
		if (context.getEnvironment().acceptsProfiles(Profiles.of("seed"))) {
			System.exit(SpringApplication.exit(context));
		}
	}

}
