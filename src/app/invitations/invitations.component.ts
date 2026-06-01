import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { WorkshopDataService } from '../core/services/workshop-data.service';
import { InvitationStatus } from '../core/models/workshop.models';

@Component({
  selector: 'app-invitations',
  standalone: true,
  imports: [FormsModule, DatePipe],
  templateUrl: './invitations.component.html',
})
export class InvitationsComponent implements OnInit {
  private data = inject(WorkshopDataService);

  readonly invitations = this.data.invitations;
  readonly confirmationStats = this.data.confirmationStats;
  readonly participants = this.data.participants;

  filterStatus = signal<string>('ALL');
  selectedIds = signal<Set<number>>(new Set());
  message = signal<string | null>(null);

  readonly filtered = computed(() => {
    const st = this.filterStatus();
    let list = [...this.invitations()];
    if (st !== 'ALL') list = list.filter((i) => i.status === st);
    return list.sort((a, b) => a.nom.localeCompare(b.nom));
  });

  ngOnInit(): void {
    this.data.loadParticipants().subscribe();
    this.data.loadInvitations().subscribe();
  }

  toggleSelect(id: number): void {
    this.selectedIds.update((set) => {
      const next = new Set(set);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  selectAllPending(): void {
    const ids = this.filtered()
      .filter((i) => i.status === 'EN_ATTENTE')
      .map((i) => i.participantId);
    this.selectedIds.set(new Set(ids));
  }

  sendSelected(): void {
    const ids = [...this.selectedIds()];
    const n = this.data.sendInvitations(ids);
    this.message.set(`${n} invitation(s) envoyée(s) via GatewaySMS (mock) avec QR PDF.`);
    this.selectedIds.set(new Set());
  }

  sendBatchAll(): void {
    const ids = this.invitations()
      .filter((i) => i.status === 'EN_ATTENTE')
      .map((i) => i.participantId);
    const n = this.data.sendInvitations(ids);
    this.message.set(`Envoi batch : ${n} invitation(s).`);
  }

  sendReminder(type: 'J7' | 'J1'): void {
    const n = this.data.sendReminders(type);
    this.message.set(`Rappel ${type} : ${n} email(s) envoyé(s).`);
  }

  downloadPdf(participantId: number): void {
    this.data.generateQrPdfForParticipant(participantId);
  }

  confirm(participantId: number): void {
    this.data.markInvitationConfirmed(participantId);
    this.message.set('Confirmation enregistrée.');
  }

  statusLabel(s: InvitationStatus): string {
    const m: Record<InvitationStatus, string> = {
      EN_ATTENTE: 'En attente',
      ENVOYEE: 'Envoyée',
      CONFIRME: 'Confirmé',
      REFUSE: 'Refusé',
    };
    return m[s];
  }

  statusClass(s: InvitationStatus): string {
    const m: Record<InvitationStatus, string> = {
      EN_ATTENTE: 'bg-slate-100 text-slate-600',
      ENVOYEE: 'bg-blue-50 text-blue-700',
      CONFIRME: 'bg-emerald-50 text-emerald-700',
      REFUSE: 'bg-rose-50 text-rose-700',
    };
    return `inline-flex rounded-lg px-2 py-0.5 text-xs font-medium ${m[s]}`;
  }
}
