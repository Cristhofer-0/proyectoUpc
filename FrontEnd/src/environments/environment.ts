export const environment = {
  production: true,
  /** URL base de la API REST de Spring Boot. Same-origin: el proxy inverso sirve frontend y API. */
  apiUrl: '/api',
  /**
   * Backend simulado (`core/mock`): `false` en producción.
   *
   * Con `false` no se registra el interceptor del mock, de modo que la
   * aplicación consume la API real de Spring Boot sin cambiar una sola línea
   * de las features.
   */
  useMockApi: false,
};
