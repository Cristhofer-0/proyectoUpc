# ---- Compilacion -------------------------------------------------------
FROM maven:3-eclipse-temurin-17 AS build
WORKDIR /build
COPY pom.xml .
COPY src ./src
RUN ./mvnw -B -DskipTests package

# ---- Ejecucion ----------------------------------------------------------
FROM eclipse-temurin:17-jre
RUN useradd --system --create-home siget
WORKDIR /app
COPY --from=build /build/target/*.jar app.jar
USER siget
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s --start-period=40s --retries=3 \
  CMD ["sh", "-c", "wget -qO- http://localhost:8080/actuator/health || exit 1"]
ENTRYPOINT ["java", "-jar", "app.jar"]
