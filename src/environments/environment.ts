export const environment = {
  production: false,
  apiUrl: 'http://localhost:1802/api',
  /** Utiliser les mocks JSON si l'API est indisponible (atelier / démo). */
  useMockFallback: true,
  sseCheckInsUrl: 'http://localhost:1802/api/live/checkins',
  sseProgrammeUrl: 'http://localhost:1802/api/live/programme',
};
