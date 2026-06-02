import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { WorkshopDataService } from '../core/services/workshop-data.service';
import { Participant, ParticipantStatus } from '../core/models/workshop.models';

@Component({
  selector: 'app-detail-participant',
  standalone: true,
  imports: [FormsModule, RouterLink],
  templateUrl: './detail-participant.component.html',
})
export class DetailParticipantComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private data = inject(WorkshopDataService);

  participant = signal<Participant | null>(null);
  saved = signal(false);
  readonly statuses: ParticipantStatus[] = ['INSCRIT', 'PRESENT', 'ABSENT', 'PARTIEL'];

  ngOnInit(): void {
    this.route.paramMap.subscribe((params) => {
      const id = params.get('id') ?? '';
      this.data.loadParticipants().subscribe(() => {
        const p = this.data.getParticipantById(id);
        this.participant.set(p ? { ...p } : null);
      });
    });
  }

  save(): void {
    const p = this.participant();
    if (!p) return;
    this.data.updateParticipant(p);
    this.saved.set(true);
    setTimeout(() => this.saved.set(false), 2500);
  }

  downloadQr(): void {
    const p = this.participant();
    if (p) this.data.generateQrPdfForParticipant(p.id);
  }

  resetBadge(): void {
    this.participant.update((p) =>
      p
        ? {
            ...p,
            status: 'INSCRIT',
            dernierScan: '—',
            presenceHistory: [],
          }
        : p
    );
    this.save();
  }

  avatarColor(id: string): string {
    const colors = [
      'bg-gradient-to-br from-blue-100 to-sky-100 text-blue-700',
      'bg-gradient-to-br from-emerald-100 to-teal-100 text-emerald-700',
      'bg-gradient-to-br from-violet-100 to-purple-100 text-violet-700',
    ];
    let hash = 0;
    for (let i = 0; i < id.length; i++) {
      hash = id.charCodeAt(i) + ((hash << 5) - hash);
    }
    return colors[Math.abs(hash) % colors.length];
  }

  statusLabel(status: ParticipantStatus): string {
    const map: Record<ParticipantStatus, string> = {
      PRESENT: 'Confirmé',
      INSCRIT: 'En attente',
      ABSENT: 'Annulé',
      PARTIEL: 'Partiel',
    };
    return map[status];
  }
}
