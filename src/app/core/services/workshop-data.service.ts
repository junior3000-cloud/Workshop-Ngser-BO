import { Injectable, inject, signal, computed, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Observable, tap, of, catchError, map } from 'rxjs';
import {
  AnalyticsPayload,
  ArrivalChartPoint,
  AuditLog,
  CheckInEvent,
  DashboardStats,
  InvitationRecord,
  InvitationStatus,
  Participant,
  ProgrammeSession,
  Questionnaire,
  QuestionnaireSummary,
} from '../models/workshop.models';
import { downloadCsv, downloadHtmlAsPrintable } from '../utils/export.util';
import { environment } from '../../../environments/environment';
import { WorkshopApiService } from '../api/workshop-api.service';
import {
  buildAnalyticsFromApi,
  buildDashboardStats,
  mapAuditLog,
  mapInvitationFromParticipant,
  mapInvitationStatusToApi,
  mapParticipant,
  mapQuestionnaire,
  mapQuestionnaireSummary,
  mapSession,
  sessionToApiRequest,
} from '../api/api.mappers';
import { ApiParticipantResponse } from '../api/api.types';
import { AuthService } from '../../moduleadmin/auth/_service/auth.service';

@Injectable({ providedIn: 'root' })
export class WorkshopDataService {
  private http = inject(HttpClient);
  private api = inject(WorkshopApiService);
  private auth = inject(AuthService);
  private platformId = inject(PLATFORM_ID);
  private readonly mockBase = '/assets/mock';

  readonly stats = signal<DashboardStats | null>(null);
  readonly participants = signal<Participant[]>([]);
  readonly programme = signal<ProgrammeSession[]>([]);
  readonly questionnaires = signal<Questionnaire[]>([]);
  readonly questionnaireSummaries = signal<QuestionnaireSummary[]>([]);
  readonly analytics = signal<AnalyticsPayload | null>(null);
  readonly auditLogs = signal<AuditLog[]>([]);
  readonly checkIns = signal<CheckInEvent[]>([]);
  readonly arrivalsChart = signal<ArrivalChartPoint[]>([]);
  readonly invitations = signal<InvitationRecord[]>([]);

  readonly confirmationStats = computed(() => {
    const inv = this.invitations();
    return {
      total: inv.length,
      confirme: inv.filter((i) => i.status === 'CONFIRME').length,
      envoyee: inv.filter((i) => i.status === 'ENVOYEE').length,
      enAttente: inv.filter((i) => i.status === 'EN_ATTENTE').length,
    };
  });

  private useApi(): boolean {
    return (
      !environment.useMockFallback &&
      !this.auth.isDemoSession() &&
      isPlatformBrowser(this.platformId)
    );
  }

  loadDashboard(): Observable<DashboardStats> {
    if (!this.useApi()) {
      return this.loadMock<DashboardStats>('dashboard-stats.json', (s) => this.stats.set(s));
    }
    return this.loadParticipants().pipe(
      map((list) => {
        const stats = buildDashboardStats(list);
        this.stats.set(stats);
        return stats;
      })
    );
  }

  loadInitialCheckIns(): Observable<CheckInEvent[]> {
    return this.loadMock<CheckInEvent[]>('checkins.json', (events) => this.checkIns.set(events));
  }

  loadArrivalsChart(): Observable<ArrivalChartPoint[]> {
    return this.loadMock<ArrivalChartPoint[]>('arrivals-chart.json', (p) => this.arrivalsChart.set(p));
  }

  loadParticipants(): Observable<Participant[]> {
    if (!this.useApi()) {
      return this.loadMock<Participant[]>('participants.json', (list) => {
        this.participants.set(list);
        this.syncInvitationsFromParticipants();
        this.refreshStatsFromParticipants();
      });
    }
    return this.api.listParticipants(0, 500).pipe(
      map((page) => page.content.map(mapParticipant)),
      tap((list) => {
        this.participants.set(list);
        this.invitations.set(list.map((p) => this.invitationForParticipant(p)));
        this.refreshStatsFromParticipants();
      }),
      catchError(() =>
        this.loadMock<Participant[]>('participants.json', (list) => {
          this.participants.set(list);
          this.syncInvitationsFromParticipants();
        })
      )
    );
  }

  loadInvitations(): Observable<InvitationRecord[]> {
    if (!this.useApi()) {
      return this.loadMock<InvitationRecord[]>('invitations.json', (rows) => this.invitations.set(rows));
    }
    return this.loadParticipants().pipe(map(() => this.invitations()));
  }

  getParticipantById(id: string): Participant | undefined {
    return this.participants().find((p) => p.id === id);
  }

  updateParticipant(participant: Participant): void {
    if (!this.useApi()) {
      this.participants.update((list) =>
        list.map((p) => (p.id === participant.id ? { ...participant } : p))
      );
      return;
    }
    const inv = this.invitations().find((i) => i.participantId === participant.id);
    const body = {
      firstname: participant.prenom,
      lastname: participant.nom,
      email: participant.email,
      company: participant.entreprise,
      phone: undefined,
      invitationStatus: inv
        ? mapInvitationStatusToApi(inv.status)
        : ('PENDING' as const),
    };
    this.api.updateParticipant(participant.id, body).subscribe({
      next: (dto) => {
        const mapped = mapParticipant(dto);
        this.participants.update((list) =>
          list.map((p) => (p.id === mapped.id ? { ...mapped, sessionIds: participant.sessionIds } : p))
        );
      },
    });
  }

  importParticipantsFromRows(
    rows: Omit<Participant, 'id' | 'presenceHistory' | 'questionnairesRepondus'>[]
  ): number {
    if (!this.useApi()) {
      const maxId = this.participants().length;
      const imported: Participant[] = rows.map((row, i) => ({
        ...row,
        id: `local-${maxId + i + 1}`,
        presenceHistory: [],
        questionnairesRepondus: [],
        sessionIds: row.sessionIds ?? [],
        status: row.status ?? 'INSCRIT',
      }));
      this.participants.update((list) => [...list, ...imported]);
      this.syncInvitationsFromParticipants();
      return imported.length;
    }
    let count = 0;
    for (const row of rows) {
      this.api
        .createParticipant({
          firstname: row.prenom,
          lastname: row.nom,
          email: row.email,
          company: row.entreprise,
          invitationStatus: 'PENDING',
        })
        .subscribe({
          next: (dto) => {
            count++;
            this.participants.update((list) => [...list, mapParticipant(dto)]);
            this.syncInvitationsFromParticipants();
          },
        });
    }
    return rows.length;
  }

  importParticipantsFromFile(file: File): Observable<number> {
    if (!this.useApi()) {
      return of(0);
    }
    return this.api.importParticipants(file).pipe(
      tap((list) => {
        const mapped = list.map(mapParticipant);
        this.participants.update((existing) => [...existing, ...mapped]);
        this.syncInvitationsFromParticipants();
        this.refreshStatsFromParticipants();
      }),
      map((list) => list.length)
    );
  }

  loadProgramme(): Observable<ProgrammeSession[]> {
    if (!this.useApi()) {
      return this.loadMock<ProgrammeSession[]>('programme.json', (s) => this.programme.set(s));
    }
    return this.api.listSessions().pipe(
      map((list) => list.map(mapSession).sort((a, b) => a.debut.localeCompare(b.debut))),
      tap((sessions) => this.programme.set(sessions)),
      catchError(() => this.loadMock<ProgrammeSession[]>('programme.json', (s) => this.programme.set(s)))
    );
  }

  getSessionById(id: string): ProgrammeSession | undefined {
    return this.programme().find((s) => s.id === id);
  }

  createSession(session: Omit<ProgrammeSession, 'id'>): ProgrammeSession {
    if (!this.useApi()) {
      const id = `local-s-${Date.now()}`;
      const created: ProgrammeSession = { ...session, id };
      this.programme.update((list) => [...list, created].sort((a, b) => a.debut.localeCompare(b.debut)));
      return created;
    }
    const placeholder: ProgrammeSession = { ...session, id: 'pending' };
    this.api.createSession(sessionToApiRequest(session)).subscribe({
      next: (dto) => {
        const mapped = mapSession(dto);
        this.programme.update((list) => [...list, mapped].sort((a, b) => a.debut.localeCompare(b.debut)));
      },
    });
    return placeholder;
  }

  updateSession(session: ProgrammeSession): void {
    if (!this.useApi()) {
      this.programme.update((list) => list.map((s) => (s.id === session.id ? { ...session } : s)));
      return;
    }
    if (!session.id || session.id.startsWith('local-')) {
      this.createSession(session);
      return;
    }
    this.api.updateSession(session.id, sessionToApiRequest(session)).subscribe({
      next: (dto) => {
        const mapped = mapSession(dto);
        this.programme.update((list) => list.map((s) => (s.id === mapped.id ? mapped : s)));
      },
    });
  }

  deleteSession(id: string): void {
    if (!this.useApi()) {
      this.programme.update((list) => list.filter((x) => x.id !== id));
      return;
    }
    this.api.deleteSession(id).subscribe({
      next: () => this.programme.update((list) => list.filter((x) => x.id !== id)),
    });
  }

  loadQuestionnaires(): Observable<Questionnaire[]> {
    if (!this.useApi()) {
      return this.http.get<Questionnaire[]>(`${this.mockBase}/questionnaires-full.json`).pipe(
        catchError(() =>
          this.http
            .get<Questionnaire>(`${this.mockBase}/questionnaire.json`)
            .pipe(map((q) => [q]))
        ),
        tap((list) => this.applyQuestionnaires(list))
      );
    }
    return this.api.listQuestionnaires().pipe(
      map((list) => list.map(mapQuestionnaire)),
      tap((list) => this.applyQuestionnaires(list)),
      catchError(() =>
        this.http.get<Questionnaire[]>(`${this.mockBase}/questionnaires-full.json`).pipe(
          tap((list) => this.applyQuestionnaires(list))
        )
      )
    );
  }

  getQuestionnaireById(id: string): Questionnaire | undefined {
    return this.questionnaires().find((q) => q.id === id);
  }

  createQuestionnaire(data: Pick<Questionnaire, 'titre' | 'description'>): Questionnaire {
    if (!this.useApi()) {
      const id = `local-q-${Date.now()}`;
      const q: Questionnaire = { id, titre: data.titre, description: data.description, questions: [] };
      this.questionnaires.update((list) => [...list, q]);
      this.refreshSummaries();
      return q;
    }
    const placeholder: Questionnaire = {
      id: 'pending',
      titre: data.titre,
      description: data.description,
      questions: [],
    };
    this.api.createQuestionnaire({ title: data.titre, published: false }).subscribe({
      next: (dto) => {
        const mapped = mapQuestionnaire(dto);
        this.questionnaires.update((list) => [...list, mapped]);
        this.refreshSummaries();
      },
    });
    return placeholder;
  }

  saveQuestionnaire(questionnaire: Questionnaire): void {
    if (!this.useApi()) {
      this.questionnaires.update((list) =>
        list.map((q) => (q.id === questionnaire.id ? { ...questionnaire } : q))
      );
      this.refreshSummaries();
      return;
    }
    const published = questionnaire.description?.toLowerCase().includes('publi');
    this.api
      .updateQuestionnaire(questionnaire.id, {
        title: questionnaire.titre,
        published: !!published,
      })
      .subscribe({
        next: (dto) => {
          const mapped = mapQuestionnaire(dto);
          this.questionnaires.update((list) =>
            list.map((q) =>
              q.id === questionnaire.id
                ? { ...mapped, questions: questionnaire.questions }
                : q
            )
          );
          this.refreshSummaries();
        },
      });
  }

  deleteQuestionnaire(id: string): void {
    if (!this.useApi()) {
      this.questionnaires.update((list) => list.filter((q) => q.id !== id));
      this.refreshSummaries();
      return;
    }
    this.api.deleteQuestionnaire(id).subscribe({
      next: () => {
        this.questionnaires.update((list) => list.filter((q) => q.id !== id));
        this.refreshSummaries();
      },
    });
  }

  setQuestionnaireActif(id: string): void {
    this.questionnaireSummaries.update((list) =>
      list.map((s) => ({ ...s, actif: s.id === id }))
    );
  }

  loadAnalytics(): Observable<AnalyticsPayload> {
    if (!this.useApi()) {
      return this.loadMock<AnalyticsPayload>('analytics.json', (a) => this.analytics.set(a));
    }
    const questionnaires = this.questionnaires();
    const firstId = questionnaires[0]?.id;
    if (!firstId) {
      return this.loadMock<AnalyticsPayload>('analytics.json', (a) => this.analytics.set(a));
    }
    return this.api.questionnaireAnalytics(firstId).pipe(
      map((stats) => buildAnalyticsFromApi(stats, questionnaires)),
      tap((a) => this.analytics.set(a)),
      catchError(() => this.loadMock<AnalyticsPayload>('analytics.json', (a) => this.analytics.set(a)))
    );
  }

  loadAuditLogs(): Observable<AuditLog[]> {
    if (!this.useApi()) {
      return this.loadMock<AuditLog[]>('audit-logs.json', (logs) => this.auditLogs.set(logs));
    }
    return this.api.listAuditLogs().pipe(
      map((page) => page.content.map(mapAuditLog)),
      tap((logs) => this.auditLogs.set(logs)),
      catchError(() => this.loadMock<AuditLog[]>('audit-logs.json', (logs) => this.auditLogs.set(logs)))
    );
  }

  sendInvitations(participantIds: string[]): number {
    if (!this.useApi()) {
      let count = 0;
      const now = new Date().toISOString();
      this.invitations.update((list) =>
        list.map((inv) => {
          if (!participantIds.includes(inv.participantId)) return inv;
          if (inv.status !== 'EN_ATTENTE') return inv;
          count++;
          return { ...inv, status: 'ENVOYEE' as InvitationStatus, sentAt: now };
        })
      );
      return count;
    }
    let count = 0;
    for (const id of participantIds) {
      this.api.updateInvitationStatus(id, 'SENT').subscribe({
        next: (dto) => {
          count++;
          this.patchParticipantInvitation(dto);
        },
      });
    }
    return participantIds.length;
  }

  sendReminders(type: 'J7' | 'J1'): number {
    let count = 0;
    this.invitations.update((list) =>
      list.map((inv) => {
        if (inv.status === 'EN_ATTENTE') return inv;
        if (type === 'J7' && !inv.reminderJ7Sent) {
          count++;
          return { ...inv, reminderJ7Sent: true };
        }
        if (type === 'J1' && !inv.reminderJ1Sent) {
          count++;
          return { ...inv, reminderJ1Sent: true };
        }
        return inv;
      })
    );
    return count;
  }

  markInvitationConfirmed(participantId: string): void {
    if (!this.useApi()) {
      this.invitations.update((list) =>
        list.map((inv) =>
          inv.participantId === participantId
            ? {
                ...inv,
                status: 'CONFIRME' as InvitationStatus,
                confirmedAt: new Date().toISOString(),
              }
            : inv
        )
      );
      return;
    }
    this.api.updateInvitationStatus(participantId, 'CONFIRMED').subscribe({
      next: (dto) => this.patchParticipantInvitation(dto),
    });
  }

  generateQrPdfForParticipant(participantId: string): void {
    const p = this.getParticipantById(participantId);
    if (!p) return;
    if (!this.useApi()) {
      const body = `<p><strong>${p.prenom} ${p.nom}</strong> — ${p.entreprise}</p>
<p>Badge: ${p.badgeId}</p><p>QR HMAC-SHA256 (mock atelier)</p>
<div style="width:120px;height:120px;border:2px dashed #94a3b8;margin:1rem 0"></div>`;
      downloadHtmlAsPrintable(
        `invitation-${p.badgeId}.html`,
        `Invitation Workshop — ${p.prenom} ${p.nom}`,
        body
      );
      return;
    }
    this.api.generateQr(participantId).subscribe({
      next: (dto) => {
        if (dto.qrCodePdfUrl && isPlatformBrowser(this.platformId)) {
          window.open(dto.qrCodePdfUrl, '_blank');
        }
      },
    });
  }

  pushCheckIn(event: CheckInEvent): void {
    this.checkIns.update((list) => [event, ...list].slice(0, 50));
  }

  incrementStatsOnCheckIn(): void {
    const current = this.stats();
    if (!current) return;
    this.stats.set({
      ...current,
      tauxPresence: Math.min(100, +(current.tauxPresence + 0.1).toFixed(1)),
    });
  }

  exportPresencesCsv(): void {
    const rows = this.participants().map((p) => [
      p.prenom,
      p.nom,
      p.email,
      p.entreprise,
      p.status,
      p.dernierScan ?? '—',
      p.badgeId,
    ]);
    downloadCsv(
      'presences-workshop.csv',
      ['Prénom', 'Nom', 'Email', 'Entreprise', 'Statut', 'Dernier scan', 'Badge'],
      rows
    );
  }

  exportSatisfactionExcel(): void {
    const a = this.analytics();
    if (!a) return;
    const rows: string[][] = [];
    for (const chart of a.satisfactionCharts) {
      for (const d of chart.data) {
        rows.push([chart.label, d.label, String(d.value)]);
      }
    }
    downloadCsv('satisfaction-workshop.csv', ['Question', 'Réponse', 'Valeur'], rows);
  }

  exportSatisfactionPdf(): void {
    const a = this.analytics();
    if (!a) return;
    let tables = `<p>Réponses: ${a.totalReponses} — Complétion: ${a.tauxCompletion}%</p>`;
    for (const chart of a.satisfactionCharts) {
      tables += `<h2>${chart.label}</h2><table><tr><th>Libellé</th><th>Valeur</th></tr>`;
      for (const d of chart.data) {
        tables += `<tr><td>${d.label}</td><td>${d.value}</td></tr>`;
      }
      tables += '</table>';
    }
    downloadHtmlAsPrintable('rapport-satisfaction-workshop.html', 'Rapport satisfaction', tables);
  }

  private applyQuestionnaires(list: Questionnaire[]): void {
    this.questionnaires.set(list);
    this.refreshSummaries();
    const first = list[0];
    if (first && !this.questionnaireSummaries().some((s) => s.actif)) {
      this.setQuestionnaireActif(first.id);
    }
  }

  private refreshSummaries(): void {
    this.questionnaireSummaries.set(
      this.questionnaires().map((q) => {
        const prev = this.questionnaireSummaries().find((s) => s.id === q.id);
        return mapQuestionnaireSummary(
          {
            id: q.id,
            title: q.titre,
            published: q.description?.toLowerCase().includes('publi') ?? false,
            createdById: '',
            createdAt: prev?.createdAt ?? new Date().toISOString(),
            questions: q.questions.map((qq, i) => ({
              id: qq.id,
              label: qq.label,
              type: 'TEXT' as const,
              options: qq.options?.map((o) => o.label) ?? [],
              sortOrder: qq.ordre ?? i,
            })),
          },
          prev?.actif ?? false
        );
      })
    );
  }

  private invitationForParticipant(p: Participant): InvitationRecord {
    const inv = this.invitations().find((i) => i.participantId === p.id);
    if (inv) return inv;
    return {
      participantId: p.id,
      email: p.email,
      nom: p.nom,
      prenom: p.prenom,
      status: 'EN_ATTENTE',
      reminderJ7Sent: false,
      reminderJ1Sent: false,
    };
  }

  private patchParticipantInvitation(dto: ApiParticipantResponse): void {
    const mapped = mapParticipant(dto);
    this.participants.update((list) => list.map((p) => (p.id === mapped.id ? mapped : p)));
    this.invitations.update((list) => {
      const inv = mapInvitationFromParticipant(dto);
      const exists = list.some((i) => i.participantId === inv.participantId);
      return exists
        ? list.map((i) => (i.participantId === inv.participantId ? inv : i))
        : [...list, inv];
    });
  }

  private syncInvitationsFromParticipants(): void {
    const existing = new Map(this.invitations().map((i) => [i.participantId, i]));
    const merged: InvitationRecord[] = this.participants().map((p) => {
      const found = existing.get(p.id);
      if (found) return found;
      return {
        participantId: p.id,
        email: p.email,
        nom: p.nom,
        prenom: p.prenom,
        status: 'EN_ATTENTE' as InvitationStatus,
        reminderJ7Sent: false,
        reminderJ1Sent: false,
      };
    });
    this.invitations.set(merged);
  }

  private refreshStatsFromParticipants(): void {
    this.stats.set(buildDashboardStats(this.participants()));
  }

  private loadMock<T>(file: string, apply: (data: T) => void): Observable<T> {
    return this.http.get<T>(`${this.mockBase}/${file}`).pipe(tap(apply));
  }
}
