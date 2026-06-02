import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  ApiAuditLogResponse,
  ApiBadgeScanResponse,
  ApiPageResponse,
  ApiParticipantRequest,
  ApiParticipantResponse,
  ApiQuestionItem,
  ApiQuestionnaireRequest,
  ApiQuestionnaireResponse,
  ApiQuestionRequest,
  ApiSessionRequest,
  ApiSessionResponse,
  ApiUserResponse,
} from './api.types';

@Injectable({ providedIn: 'root' })
export class WorkshopApiService {
  private http = inject(HttpClient);
  private readonly base = environment.apiUrl;

  login(body: { email: string; password: string }): Observable<ApiUserResponse> {
    return this.http.post<ApiUserResponse>(`${this.base}/auth/login`, body);
  }

  me(): Observable<ApiUserResponse> {
    return this.http.get<ApiUserResponse>(`${this.base}/auth/me`);
  }

  refresh(): Observable<ApiUserResponse> {
    return this.http.post<ApiUserResponse>(`${this.base}/auth/refresh`, {});
  }

  logout(): Observable<void> {
    return this.http.post<void>(`${this.base}/auth/logout`, {});
  }

  listParticipants(page = 0, size = 500, search = ''): Observable<ApiPageResponse<ApiParticipantResponse>> {
    let params = new HttpParams().set('page', page).set('size', size);
    if (search.trim()) {
      params = params.set('search', search.trim());
    }
    return this.http.get<ApiPageResponse<ApiParticipantResponse>>(
      `${this.base}/backoffice/participants`,
      { params }
    );
  }

  getParticipant(id: string): Observable<ApiParticipantResponse> {
    return this.http.get<ApiParticipantResponse>(`${this.base}/backoffice/participants/${id}`);
  }

  createParticipant(body: ApiParticipantRequest): Observable<ApiParticipantResponse> {
    return this.http.post<ApiParticipantResponse>(`${this.base}/backoffice/participants`, body);
  }

  updateParticipant(id: string, body: ApiParticipantRequest): Observable<ApiParticipantResponse> {
    return this.http.put<ApiParticipantResponse>(`${this.base}/backoffice/participants/${id}`, body);
  }

  updateInvitationStatus(id: string, invitationStatus: string): Observable<ApiParticipantResponse> {
    return this.http.patch<ApiParticipantResponse>(
      `${this.base}/backoffice/participants/${id}/invitation-status`,
      { invitationStatus }
    );
  }

  generateQr(id: string): Observable<ApiParticipantResponse> {
    return this.http.post<ApiParticipantResponse>(
      `${this.base}/backoffice/participants/${id}/qr-code`,
      {}
    );
  }

  deleteParticipant(id: string): Observable<void> {
    return this.http.delete<void>(`${this.base}/backoffice/participants/${id}`);
  }

  importParticipants(file: File): Observable<ApiParticipantResponse[]> {
    const form = new FormData();
    form.append('file', file);
    return this.http.post<ApiParticipantResponse[]>(
      `${this.base}/backoffice/participants/import`,
      form
    );
  }

  exportParticipants(): Observable<ApiParticipantResponse[]> {
    return this.http.get<ApiParticipantResponse[]>(`${this.base}/backoffice/participants/export`);
  }

  listSessions(): Observable<ApiSessionResponse[]> {
    return this.http.get<ApiSessionResponse[]>(`${this.base}/backoffice/sessions`);
  }

  createSession(body: ApiSessionRequest): Observable<ApiSessionResponse> {
    return this.http.post<ApiSessionResponse>(`${this.base}/backoffice/sessions`, body);
  }

  updateSession(id: string, body: ApiSessionRequest): Observable<ApiSessionResponse> {
    return this.http.put<ApiSessionResponse>(`${this.base}/backoffice/sessions/${id}`, body);
  }

  deleteSession(id: string): Observable<void> {
    return this.http.delete<void>(`${this.base}/backoffice/sessions/${id}`);
  }

  listQuestionnaires(): Observable<ApiQuestionnaireResponse[]> {
    return this.http.get<ApiQuestionnaireResponse[]>(`${this.base}/backoffice/questionnaires`);
  }

  getQuestionnaire(id: string): Observable<ApiQuestionnaireResponse> {
    return this.http.get<ApiQuestionnaireResponse>(`${this.base}/backoffice/questionnaires/${id}`);
  }

  createQuestionnaire(body: ApiQuestionnaireRequest): Observable<ApiQuestionnaireResponse> {
    return this.http.post<ApiQuestionnaireResponse>(`${this.base}/backoffice/questionnaires`, body);
  }

  updateQuestionnaire(id: string, body: ApiQuestionnaireRequest): Observable<ApiQuestionnaireResponse> {
    return this.http.put<ApiQuestionnaireResponse>(
      `${this.base}/backoffice/questionnaires/${id}`,
      body
    );
  }

  addQuestion(questionnaireId: string, body: ApiQuestionRequest): Observable<ApiQuestionItem> {
    return this.http.post<ApiQuestionItem>(
      `${this.base}/backoffice/questionnaires/${questionnaireId}/questions`,
      body
    );
  }

  deleteQuestionnaire(id: string): Observable<void> {
    return this.http.delete<void>(`${this.base}/backoffice/questionnaires/${id}`);
  }

  questionnaireAnalytics(id: string): Observable<Record<string, unknown>> {
    return this.http.get<Record<string, unknown>>(
      `${this.base}/backoffice/questionnaires/${id}/analytics`
    );
  }

  listAuditLogs(page = 0, size = 50): Observable<ApiPageResponse<ApiAuditLogResponse>> {
    const params = new HttpParams().set('page', page).set('size', size);
    return this.http.get<ApiPageResponse<ApiAuditLogResponse>>(
      `${this.base}/backoffice/audit-logs`,
      { params }
    );
  }

  scanBadge(qrToken: string): Observable<ApiBadgeScanResponse> {
    return this.http.post<ApiBadgeScanResponse>(`${this.base}/backoffice/badge/scan`, {
      qrToken,
    });
  }
}
