# Backend — Spring Boot

API REST del proyecto **proyectoUpc**.

## Requisitos

- Java 17+ (Spring Boot 3.x)
- Maven 3.9+ o Gradle 8+

> En esta máquina aún no están instalados `java`, `mvn` ni `gradle`. Instálalos antes de construir.

## Puesta en marcha

```bash
cd Backend
./mvnw spring-boot:run     # o: ./gradlew bootRun
```

La API queda disponible en `http://localhost:8080`.

## Estructura esperada

```
Backend/
├── pom.xml              (o build.gradle)
├── mvnw / gradlew       wrappers: versionar, no ignorar
└── src/
    ├── main/
    │   ├── java/...     código de la aplicación
    │   └── resources/
    │       └── application.yml    configuración base (versionada)
    └── test/
```

## Configuración y secretos

- `application.yml` se versiona y contiene **sólo** valores por defecto sin secretos.
- La configuración local va en `application-local.yml` o `application-dev.yml`, ambos ignorados por Git.
- Claves y certificados (`*.jks`, `*.p12`) están ignorados.

## Comandos habituales

```bash
./mvnw clean install          # compilar y ejecutar tests
./mvnw spring-boot:run        # levantar en local
./mvnw test                   # sólo tests
./mvnw clean package          # genera target/*.jar
```

## Notas de Git

- `target/` (Maven) y `build/` (Gradle) están ignorados en `Backend/.gitignore`.
- Versiona el wrapper (`mvnw`, `mvnw.cmd`, `.mvn/wrapper/`) para que todos compilen con la misma versión.
