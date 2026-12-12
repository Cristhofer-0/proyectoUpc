export const environment = {
  production: false,
  /** En desarrollo se resuelve a través del proxy de Angular (proxy.conf.json) hacia http://localhost:8080. */
  apiUrl: '/api',
  /**
   * Backend simulado (`core/mock`): `true` en desarrollo.
   *
   * Mientras Spring Boot no exista, el mock reproduce el contrato y las
   * reglas de negocio del enunciado dentro del navegador, para que la lógica
   * sea verificable y se puedan capturar las evidencias del capítulo 3.
   */
  useMockApi: false,
};
