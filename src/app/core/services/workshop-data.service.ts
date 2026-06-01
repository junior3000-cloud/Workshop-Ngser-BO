import { Injectable, inject, signal, computed } from '@angular/core';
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

@Injectable({ providedIn: 'root' })
export class WorkshopDataService {
  private http = inject(HttpClient);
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

  loadDashboard(): Observable<DashboardStats> {
    return this.loadMock<DashboardStats>('dashboard-stats.json', (s) => this.stats.set(s));
  }

  loadInitialCheckIns(): Observable<CheckInEvent[]> {
    return this.loadMock<CheckInEvent[]>('checkins.json', (events) => this.checkIns.set(events));
  }

  loadArrivalsChart(): Observable<ArrivalChartPoint[]> {
    return this.loadMock<ArrivalChartPoint[]>('arrivals-chart.json', (p) => this.arrivalsChart.set(p));
  }

  loadParticipants(): Observable<Participant[]> {
    return this.loadMock<Participant[]>('participants.json', (list) => {
      const enriched = list.map((p) => ({
        ...p,
        sessionIds: p.sessionIds ?? this.inferSessionIds(p),
      }));
      this.participants.set(enriched);
      this.syncInvitationsFromParticipants();
    });
  }

  loadInvitations(): Observable<InvitationRecord[]> {
    return this.loadMock<InvitationRecord[]>('invitations.json', (rows) => {
      this.invitations.set(rows);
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

  private inferSessionIds(p: Participant): number[] {
    const ids: number[] = [];
    const hist = p.presenceHistory.map((h) => h.libelle ?? '').join(' ');
    if (hist.includes('Cybersécurité') || hist.includes('Session A')) ids.push(3);
    if (hist.includes('IA') || hist.includes('événementiel')) ids.push(2);
    if (p.status === 'PRESENT' || p.status === 'PARTIEL') ids.push(1);
    return [...new Set(ids)];
  }

  getParticipantById(id: number): Participant | undefined {
    return this.participants().find((p) => p.id === id);
  }

  updateParticipant(participant: Participant): void {
    this.participants.update((list) =>
      list.map((p) => (p.id === participant.id ? { ...participant } : p))
    );
    this.appendAuditLog({
      utilisateur: 'admin.ngser@workshop.ci',
      action: 'MODIFICATION',
      cible: `Participant #${participant.id}`,
    });
  }

  importParticipantsFromRows(
    rows: Omit<Participant, 'id' | 'presenceHistory' | 'questionnairesRepondus'>[]
  ): number {
    const maxId = Math.max(0, ...this.participants().map((p) => p.id));
    const imported: Participant[] = rows.map((row, i) => ({
      ...row,
      id: maxId + i + 1,
      presenceHistory: [],
      questionnairesRepondus: [],
      sessionIds: row.sessionIds ?? [],
      status: row.status ?? 'INSCRIT',
    }));
    this.participants.update((list) => [...list, ...imported]);
    this.syncInvitationsFromParticipants();
    this.appendAuditLog({
      utilisateur: 'admin.ngser@workshop.ci',
      action: 'IMPORT CSV',
      cible: `${imported.length} participant(s)`,
    });
    return imported.length;
  }

  loadProgramme(): Observable<ProgrammeSession[]> {
    return this.loadMock<ProgrammeSession[]>('programme.json', (s) => this.programme.set(s));
  }

  getSessionById(id: number): ProgrammeSession | undefined {
    return this.programme().find((s) => s.id === id);
  }

  createSession(session: Omit<ProgrammeSession, 'id'>): ProgrammeSession {
    const id = Math.max(0, ...this.programme().map((s) => s.id)) + 1;
    const created: ProgrammeSession = { ...session, id };
    this.programme.update((list) => [...list, created].sort((a, b) => a.debut.localeCompare(b.debut)));
    this.appendAuditLog({ action: 'CREATION', cible: `Session #${id} — ${session.titre}` });
    return created;
  }

  updateSession(session: ProgrammeSession): void {
    this.programme.update((list) => list.map((s) => (s.id === session.id ? { ...session } : s)));
    this.appendAuditLog({ action: 'MISE_A_JOUR', cible: `Session #${session.id}` });
  }

  deleteSession(id: number): void {
    const s = this.getSessionById(id);
    this.programme.update((list) => list.filter((x) => x.id !== id));
    this.appendAuditLog({ action: 'SUPPRESSION', cible: s ? `Session #${id} — ${s.titre}` : `Session #${id}` });
  }

  loadQuestionnaires(): Observable<Questionnaire[]> {
    return this.http.get<Questionnaire[]>(`${this.mockBase}/questionnaires-full.json`).pipe(
      catchError(() =>
        this.http.get<Questionnaire>(`${this.mockBase}/questionnaire.json`).pipe(map((q) => [q]))
      ),
      tap((list) => {
        this.questionnaires.set(list);
        this.refreshSummaries();
        const first = list[0];
        if (first && !this.questionnaireSummaries().some((s) => s.actif)) {
          this.setQuestionnaireActif(first.id);
        }
      })
    );
  }

  getQuestionnaireById(id: number): Questionnaire | undefined {
    return this.questionnaires().find((q) => q.id === id);
  }

  createQuestionnaire(data: Pick<Questionnaire, 'titre' | 'description'>): Questionnaire {
    const id = Math.max(0, ...this.questionnaires().map((q) => q.id)) + 1;
    const q: Questionnaire = { id, ...data, questions: [] };
    this.questionnaires.update((list) => [...list, q]);
    this.refreshSummaries();
    this.appendAuditLog({ action: 'CREATION', cible: `Questionnaire #${id}` });
    return q;
  }

  saveQuestionnaire(questionnaire: Questionnaire): void {
    this.questionnaires.update((list) =>
      list.map((q) => (q.id === questionnaire.id ? { ...questionnaire } : q))
    );
    this.refreshSummaries();
    this.appendAuditLog({ action: 'SAUVEGARDE', cible: `Questionnaire #${questionnaire.id}` });
  }

  deleteQuestionnaire(id: number): void {
    this.questionnaires.update((list) => list.filter((q) => q.id !== id));
    this.refreshSummaries();
    this.appendAuditLog({ action: 'SUPPRESSION', cible: `Questionnaire #${id}` });
  }

  setQuestionnaireActif(id: number): void {
    this.questionnaireSummaries.update((list) =>
      list.map((s) => ({ ...s, actif: s.id === id }))
    );
    this.appendAuditLog({ action: 'ACTIVATION', cible: `Questionnaire #${id}` });
  }

  private refreshSummaries(): void {
    this.questionnaireSummaries.set(
      this.questionnaires().map((q) => {
        const prev = this.questionnaireSummaries().find((s) => s.id === q.id);
        return {
          id: q.id,
          titre: q.titre,
          description: q.description,
          questionCount: q.questions.length,
          actif: prev?.actif ?? false,
          createdAt: prev?.createdAt ?? new Date().toISOString().slice(0, 10),
        };
      })
    );
  }

  loadAnalytics(): Observable<AnalyticsPayload> {
    return this.loadMock<AnalyticsPayload>('analytics.json', (a) => this.analytics.set(a));
  }

  loadAuditLogs(): Observable<AuditLog[]> {
    return this.loadMock<AuditLog[]>('audit-logs.json', (logs) => this.auditLogs.set(logs));
  }

  sendInvitations(participantIds: number[]): number {
    const now = new Date().toISOString();
    let count = 0;
    this.invitations.update((list) =>
      list.map((inv) => {
        if (!participantIds.includes(inv.participantId)) return inv;
        if (inv.status !== 'EN_ATTENTE') return inv;
        count++;
        return { ...inv, status: 'ENVOYEE' as InvitationStatus, sentAt: now };
      })
    );
    this.appendAuditLog({
      action: 'ENVOI EMAIL',
      cible: `GatewaySMS — ${count} invitation(s) + QR PDF`,
    });
    return count;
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
    this.appendAuditLog({ action: `RAPPEL ${type}`, cible: `${count} email(s) GatewaySMS` });
    return count;
  }

  markInvitationConfirmed(participantId: number): void {
    this.invitations.update((list) =>
      list.map((inv) =>
        inv.participantId === participantId
          ? { ...inv, status: 'CONFIRME' as InvitationStatus, confirmedAt: new Date().toISOString() }
          : inv
      )
    );
  }

  generateQrPdfForParticipant(participantId: number): void {
    const p = this.getParticipantById(participantId);
    if (!p) return;
    const body = `<p><strong>${p.prenom} ${p.nom}</strong> — ${p.entreprise}</p>
<p>Badge: ${p.badgeId}</p><p>QR HMAC-SHA256 (mock atelier)</p>
<div style="width:120px;height:120px;border:2px dashed #94a3b8;margin:1rem 0"></div>`;
    downloadHtmlAsPrintable(
      `invitation-${p.badgeId}.html`,
      `Invitation Workshop — ${p.prenom} ${p.nom}`,
      body
    );
    this.appendAuditLog({ action: 'GENERATION PDF', cible: `QR invitation — ${p.badgeId}` });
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
    downloadCsv('presences-10-juin-2026.csv', ['Prénom', 'Nom', 'Email', 'Entreprise', 'Statut', 'Dernier scan', 'Badge'], rows);
    this.recordExport('EXCEL');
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
    downloadCsv('satisfaction-workshop-2026.csv', ['Question', 'Réponse', 'Valeur'], rows);
    this.recordExport('EXCEL');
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
    downloadHtmlAsPrintable('rapport-satisfaction-workshop.html', 'Rapport satisfaction — 10 Juin 2026', tables);
    this.recordExport('PDF');
  }

  recordExport(format: 'PDF' | 'EXCEL'): void {
    this.appendAuditLog({
      utilisateur: 'admin.ngser@workshop.ci',
      action: 'EXPORT',
      cible: `Rapport — format ${format}`,
    });
  }

  private appendAuditLog(partial: Omit<AuditLog, 'id' | 'dateHeure' | 'ip' | 'utilisateur'> & { utilisateur?: string }): void {
    const nextId = Math.max(0, ...this.auditLogs().map((l) => l.id)) + 1;
    const entry: AuditLog = {
      id: nextId,
      dateHeure: new Date().toISOString(),
      ip: '192.168.1.10',
      utilisateur: partial.utilisateur ?? 'admin.ngser@workshop.ci',
      action: partial.action,
      cible: partial.cible,
    };
    this.auditLogs.update((logs) => [entry, ...logs]);
  }

  private loadMock<T>(file: string, apply: (data: T) => void): Observable<T> {
    return this.http.get<T>(`${this.mockBase}/${file}`).pipe(tap(apply));
  }

  /** Appel API Spring Boot (si disponible) — sinon no-op. */
  persistToApi(path: string, body: unknown): Observable<unknown> {
    if (environment.useMockFallback) {
      return of(body);
    }
    return this.http.post(`${environment.apiUrl}${path}`, body).pipe(catchError(() => of(body)));
  }
}
