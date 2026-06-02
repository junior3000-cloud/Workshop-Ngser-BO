export type ParticipantStatus = 'INSCRIT' | 'PRESENT' | 'ABSENT' | 'PARTIEL';

export interface PresenceRecord {
  date: string;
  heure: string;
  type: 'ENTREE' | 'SORTIE' | 'SESSION' | 'PAUSE';
  libelle?: string;
}

export interface Participant {
  id: string;
  nom: string;
  prenom: string;
  email: string;
  entreprise: string;
  badgeId: string;
  status: ParticipantStatus;
  dateInscription: string;
  dernierScan?: string;
  sessionIds?: string[];
  presenceHistory: PresenceRecord[];
  questionnairesRepondus?: string[];
}

export type InvitationStatus = 'EN_ATTENTE' | 'ENVOYEE' | 'CONFIRME' | 'REFUSE';

export interface InvitationRecord {
  participantId: string;
  email: string;
  nom: string;
  prenom: string;
  status: InvitationStatus;
  sentAt?: string;
  confirmedAt?: string;
  reminderJ7Sent: boolean;
  reminderJ1Sent: boolean;
}

export interface QuestionnaireSummary {
  id: string;
  titre: string;
  description: string;
  questionCount: number;
  actif: boolean;
  createdAt: string;
}

export interface DashboardStats {
  totalInscrits: number;
  tauxPresence: number;
  sessionsEnCours: number;
  questionnairesRemplis: number;
}

export interface ArrivalChartPoint {
  heure: string;
  arrivees: number;
}

export interface CheckInEvent {
  id: string;
  participantNom: string;
  participantPrenom: string;
  heure: string;
  badgeId: string;
  lieu: string;
}

export type SessionType = 'CONFERENCE' | 'ATELIER' | 'PAUSE' | 'KEYNOTE';

export interface ProgrammeSession {
  id: string;
  titre: string;
  intervenant: string;
  salle: string;
  debut: string;
  fin: string;
  type: SessionType;
  jour?: string;
  description?: string;
}

export type QuestionType = 'SINGLE' | 'MULTIPLE' | 'TEXT' | 'STARS';

export interface QuestionOption {
  id: string;
  label: string;
}

export interface QuestionnaireQuestion {
  id: string;
  type: QuestionType;
  label: string;
  options?: QuestionOption[];
  ordre: number;
  required?: boolean;
}

export interface Questionnaire {
  id: string;
  titre: string;
  description: string;
  questions: QuestionnaireQuestion[];
}

export type ChartType = 'bar' | 'pie' | 'stars';

export interface SatisfactionChart {
  questionId: string;
  label: string;
  chartType: ChartType;
  data: { label: string; value: number }[];
}

export interface AuditLog {
  id: number;
  utilisateur: string;
  action: string;
  cible: string;
  dateHeure: string;
  ip: string;
}

export interface AnalyticsPayload {
  satisfactionCharts: SatisfactionChart[];
  totalReponses: number;
  tauxCompletion: number;
}
