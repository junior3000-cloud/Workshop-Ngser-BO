/** DTO alignés sur Workshop-NGSER-BO-api */

export type ApiUserRole = 'SUPER_ADMIN' | 'ADMIN' | 'HOST' | 'PARTICIPANT';

export interface ApiUserResponse {
  id: string;
  email: string;
  firstname: string;
  lastname: string;
  role: ApiUserRole;
  active: boolean;
  profilePhotoUrl?: string | null;
  createdAt: string;
}

export type ApiInvitationStatus = 'SENT' | 'CONFIRMED' | 'DECLINED' | 'PENDING';
export type ApiAttendanceStatus = 'ABSENT' | 'PRESENT';

export interface ApiParticipantResponse {
  id: string;
  firstname: string;
  lastname: string;
  company?: string | null;
  position?: string | null;
  email: string;
  phone?: string | null;
  invitationStatus: ApiInvitationStatus;
  attendanceStatus: ApiAttendanceStatus;
  qrCodePdfUrl?: string | null;
  confirmedAt?: string | null;
  createdAt: string;
}

export interface ApiParticipantRequest {
  firstname: string;
  lastname: string;
  company?: string;
  position?: string;
  email: string;
  phone?: string;
  invitationStatus?: ApiInvitationStatus;
}

export interface ApiPageResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

export interface ApiSessionResponse {
  id: string;
  title: string;
  description?: string | null;
  speakerName?: string | null;
  speakerCompanyPosition?: string | null;
  roomName?: string | null;
  startTime: string;
  endTime: string;
  updatedAt?: string;
}

export interface ApiSessionRequest {
  title: string;
  description?: string;
  speakerName?: string;
  speakerCompanyPosition?: string;
  roomName?: string;
  startTime: string;
  endTime: string;
}

export type ApiQuestionType = 'SINGLE_CHOICE' | 'MULTIPLE_CHOICE' | 'TEXT' | 'RATING';

export interface ApiQuestionItem {
  id: string;
  label: string;
  type: ApiQuestionType;
  options: string[];
  sortOrder: number;
}

export interface ApiQuestionnaireResponse {
  id: string;
  title: string;
  published: boolean;
  createdById: string;
  createdAt: string;
  questions: ApiQuestionItem[];
}

export interface ApiQuestionnaireRequest {
  title: string;
  published: boolean;
}

export interface ApiQuestionRequest {
  label: string;
  type: ApiQuestionType;
  options?: string[];
  sortOrder: number;
}

export interface ApiAuditLogResponse {
  id: number;
  userId?: string | null;
  userEmail?: string | null;
  actionType: string;
  details: string;
  ipAddress?: string | null;
  timestamp: string;
}

export interface ApiBadgeScanResponse {
  participantId: string;
  firstname: string;
  lastname: string;
  company?: string | null;
  attendanceStatus: ApiAttendanceStatus;
  alreadyPresent: boolean;
}
