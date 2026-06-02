export const environment = {
  production: false,
  /** Proxy dev (proxy.conf.json) → Spring Boot :8080 */
  apiUrl: '/api/v1',
  /** true = JSON /assets/mock ; false = API Spring (repli mock si erreur réseau) */
  useMockFallback: false,
  sseProgrammeUrl: '/api/v1/backoffice/sessions/events',
};
