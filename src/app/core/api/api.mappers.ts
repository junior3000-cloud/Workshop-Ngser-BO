import {
  AnalyticsPayload,
  AuditLog,
  CheckInEvent,
  DashboardStats,
  InvitationRecord,
  InvitationStatus,
  Participant,
  ParticipantStatus,
  ProgrammeSession,
  Questionnaire,
  QuestionnaireQuestion,
  QuestionnaireSummary,
  QuestionOption,
  QuestionType,
  SatisfactionChart,
} from '../models/workshop.models';
import {
  ApiAuditLogResponse,
  ApiBadgeScanResponse,
  ApiInvitationStatus,
  ApiParticipantResponse,
  ApiQuestionItem,
  ApiQuestionnaireResponse,
  ApiQuestionType,
  ApiSessionResponse,
  ApiUserResponse,
} from './api.types';
import { UserProfile } from '../../moduleadmin/model';

const INVITATION_MAP: Record<ApiInvitationStatus, InvitationStatus> = {
  PENDING: 'EN_ATTENTE',
  SENT: 'ENVOYEE',
  CONFIRMED: 'CONFIRME',
  DECLINED: 'REFUSE',
};

const QUESTION_TYPE_TO_UI: Record<ApiQuestionType, QuestionType> = {
  SINGLE_CHOICE: 'SINGLE',
  MULTIPLE_CHOICE: 'MULTIPLE',
  TEXT: 'TEXT',
  RATING: 'STARS',
};

const QUESTION_TYPE_TO_API: Record<QuestionType, ApiQuestionType> = {
  SINGLE: 'SINGLE_CHOICE',
  MULTIPLE: 'MULTIPLE_CHOICE',
  TEXT: 'TEXT',
  STARS: 'RATING',
};

export function mapUserProfile(user: ApiUserResponse): UserProfile {
  return {
    id: user.id,
    email: user.email,
    nom: user.lastname,
    prenom: user.firstname,
    roles: [user.role],
  };
}

export function mapParticipant(dto: ApiParticipantResponse): Participant {
  const status: ParticipantStatus =
    dto.attendanceStatus === 'PRESENT'
      ? 'PRESENT'
      : dto.attendanceStatus === 'ABSENT'
        ? 'ABSENT'
        : 'INSCRIT';

  return {
    id: dto.id,
    nom: dto.lastname,
    prenom: dto.firstname,
    email: dto.email,
    entreprise: dto.company ?? '',
    badgeId: `BDG-${dto.id.replace(/-/g, '').slice(0, 8).toUpperCase()}`,
    status,
    dateInscription: dto.createdAt?.slice(0, 10) ?? '',
    dernierScan: dto.confirmedAt ? formatTime(dto.confirmedAt) : undefined,
    sessionIds: [],
    presenceHistory: [],
    questionnairesRepondus: [],
  };
}

export function mapInvitationFromParticipant(dto: ApiParticipantResponse): InvitationRecord {
  return {
    participantId: dto.id,
    email: dto.email,
    nom: dto.lastname,
    prenom: dto.firstname,
    status: INVITATION_MAP[dto.invitationStatus] ?? 'EN_ATTENTE',
    confirmedAt: dto.confirmedAt ?? undefined,
    reminderJ7Sent: false,
    reminderJ1Sent: false,
  };
}

export function mapInvitationStatusToApi(
  status: InvitationStatus
): ApiInvitationStatus {
  const reverse: Record<InvitationStatus, ApiInvitationStatus> = {
    EN_ATTENTE: 'PENDING',
    ENVOYEE: 'SENT',
    CONFIRME: 'CONFIRMED',
    REFUSE: 'DECLINED',
  };
  return reverse[status] ?? 'PENDING';
}

export function mapSession(dto: ApiSessionResponse): ProgrammeSession {
  const start = new Date(dto.startTime);
  const end = new Date(dto.endTime);
  return {
    id: dto.id,
    titre: dto.title,
    intervenant: dto.speakerName ?? '',
    salle: dto.roomName ?? '',
    debut: formatTimeOfDay(start),
    fin: formatTimeOfDay(end),
    type: 'CONFERENCE',
    jour: start.toLocaleDateString('fr-FR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }),
    description: dto.description ?? '',
  };
}

export function sessionToApiRequest(
  session: Omit<ProgrammeSession, 'id'> | ProgrammeSession,
  dayIso?: string
): {
  title: string;
  description?: string;
  speakerName?: string;
  speakerCompanyPosition?: string;
  roomName?: string;
  startTime: string;
  endTime: string;
} {
  const baseDate = dayIso ?? new Date().toISOString().slice(0, 10);
  return {
    title: session.titre,
    description: session.description,
    speakerName: session.intervenant,
    roomName: session.salle,
    startTime: `${baseDate}T${session.debut}:00Z`,
    endTime: `${baseDate}T${session.fin}:00Z`,
  };
}

export function mapQuestionnaire(dto: ApiQuestionnaireResponse): Questionnaire {
  return {
    id: dto.id,
    titre: dto.title,
    description: dto.published ? 'Publié' : 'Brouillon',
    questions: dto.questions
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map(mapQuestion),
  };
}

export function mapQuestionnaireSummary(
  dto: ApiQuestionnaireResponse,
  actif: boolean
): QuestionnaireSummary {
  return {
    id: dto.id,
    titre: dto.title,
    description: dto.published ? 'Publié' : 'Brouillon',
    questionCount: dto.questions.length,
    actif,
    createdAt: dto.createdAt?.slice(0, 10) ?? '',
  };
}

export function mapQuestion(q: ApiQuestionItem): QuestionnaireQuestion {
  return {
    id: q.id,
    type: QUESTION_TYPE_TO_UI[q.type] ?? 'TEXT',
    label: q.label,
    ordre: q.sortOrder,
    options: (q.options ?? []).map(
      (label, i): QuestionOption => ({ id: `opt-${q.id}-${i}`, label })
    ),
  };
}

export function questionToApiRequest(q: QuestionnaireQuestion): {
  label: string;
  type: ApiQuestionType;
  options: string[];
  sortOrder: number;
} {
  return {
    label: q.label,
    type: QUESTION_TYPE_TO_API[q.type],
    options: q.options?.map((o) => o.label) ?? [],
    sortOrder: q.ordre,
  };
}

export function mapAuditLog(dto: ApiAuditLogResponse): AuditLog {
  return {
    id: dto.id,
    utilisateur: dto.userEmail ?? '—',
    action: dto.actionType,
    cible: dto.details,
    dateHeure: dto.timestamp,
    ip: dto.ipAddress ?? '—',
  };
}

export function mapBadgeScanToCheckIn(dto: ApiBadgeScanResponse): CheckInEvent {
  const now = new Date();
  return {
    id: `chk-${dto.participantId}-${now.getTime()}`,
    participantNom: dto.lastname,
    participantPrenom: dto.firstname,
    badgeId: `BDG-${dto.participantId.replace(/-/g, '').slice(0, 8).toUpperCase()}`,
    heure: now.toTimeString().slice(0, 8),
    lieu: 'Scan badge',
  };
}

export function buildDashboardStats(participants: Participant[]): DashboardStats {
  const total = participants.length;
  const present = participants.filter((p) => p.status === 'PRESENT').length;
  const taux = total > 0 ? Math.round((present / total) * 1000) / 10 : 0;
  return {
    totalInscrits: total,
    tauxPresence: taux,
    sessionsEnCours: 0,
    questionnairesRemplis: 0,
  };
}

export function buildAnalyticsFromApi(
  stats: Record<string, unknown>,
  questionnaires: Questionnaire[]
): AnalyticsPayload {
  const totalAnswers = Number(stats['totalAnswers'] ?? 0);
  const charts: SatisfactionChart[] = questionnaires.slice(0, 1).flatMap((q) =>
    q.questions.map((question) => ({
      questionId: question.id,
      label: question.label,
      chartType: question.type === 'STARS' ? ('stars' as const) : ('bar' as const),
      data: [{ label: 'Réponses', value: totalAnswers }],
    }))
  );
  return {
    satisfactionCharts: charts.length
      ? charts
      : [
          {
            questionId: 'default',
            label: 'Réponses enregistrées',
            chartType: 'bar',
            data: [{ label: 'Total', value: totalAnswers }],
          },
        ],
    totalReponses: totalAnswers,
    tauxCompletion: totalAnswers > 0 ? 100 : 0,
  };
}

function formatTime(iso: string): string {
  try {
    return new Date(iso).toTimeString().slice(0, 8);
  } catch {
    return iso;
  }
}

function formatTimeOfDay(d: Date): string {
  return d.toISOString().slice(11, 16);
}
