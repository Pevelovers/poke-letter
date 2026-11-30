# 운영용 백엔드 이미지 (Spring Boot). 실행 구성은 deploy/compose.yaml
# 빌드: docker build -t pokeletter-app backend/
# 운영 서버(Oracle A1)는 arm64다. 서버에서 직접 빌드하면 arm64로 만들어진다

# ---- 빌드 ----
FROM eclipse-temurin:25-jdk AS build
WORKDIR /workspace

# 의존성 층을 소스와 나눠 캐시한다
COPY gradlew settings.gradle.kts build.gradle.kts ./
COPY gradle gradle
RUN ./gradlew --no-daemon --console=plain dependencies > /dev/null

COPY src src
# 테스트는 CI에서 돈다 (Testcontainers는 이미지 빌드 안에서 쓸 수 없다)
RUN ./gradlew --no-daemon --console=plain bootJar \
	&& cp build/libs/*.jar app.jar

# ---- 실행 ----
FROM eclipse-temurin:25-jre
WORKDIR /app

RUN groupadd --system app && useradd --system --gid app app
COPY --from=build /workspace/app.jar app.jar
USER app

# 컨테이너 메모리 한도의 절반을 힙 최대값으로 쓴다. MySQL과 같은 VM이므로 compose에서 한도를 준다
ENV JAVA_TOOL_OPTIONS="-XX:MaxRAMPercentage=50"
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar"]
