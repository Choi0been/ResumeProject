FROM eclipse-temurin:21-jdk AS build
WORKDIR /workspace
COPY gradlew build.gradle settings.gradle ./
COPY gradle/ gradle/
COPY src/ src/
RUN sed -i 's/\r$//' gradlew \
    && sh gradlew --no-daemon test installDist \
    && chmod -R a+rX build/install

FROM eclipse-temurin:21-jre
WORKDIR /app
COPY --from=build /workspace/build/install/aljaldak/lib/ ./lib/
USER 10001:10001
EXPOSE 8080
ENTRYPOINT ["java", "-cp", "lib/*", "app.Application"]
