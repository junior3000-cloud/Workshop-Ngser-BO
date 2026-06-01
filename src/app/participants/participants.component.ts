import { Component, OnInit, inject, computed, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { WorkshopDataService } from '../core/services/workshop-data.service';
import { Participant, ParticipantStatus } from '../core/models/workshop.models';

type SortKey = keyof Pick<Participant, 'nom' | 'entreprise' | 'status' | 'dateInscription'>;
type PreviewRow = Omit<Participant, 'id' | 'presenceHistory' | 'questionnairesRepondus'>;

@Component({
  selector: 'app-participants',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './participants.component.html',
})
export class ParticipantsComponent implements OnInit {
  private data = inject(WorkshopDataService);

  readonly participants = this.data.participants;
  // Pagination
  page = signal(1);
  pageSize = signal(10);
  readonly pageCount = computed(() => Math.max(1, Math.ceil(this.filtered().length / this.pageSize())));
  readonly paged = computed(() => {
    const list = this.filtered();
    const size = this.pageSize();
    const p = Math.min(Math.max(1, this.page()), Math.max(1, Math.ceil(list.length / size)));
    const start = (p - 1) * size;
    return list.slice(start, start + size);
  });
  readonly programme = this.data.programme;
  searchQuery = signal('');
  statusFilter = signal<string>('ALL');
  sessionFilter = signal<string>('ALL');
  sortKey = signal<SortKey>('nom');
  sortAsc = signal(true);
  importMessage = signal<string | null>(null);
  previewRows = signal<PreviewRow[] | null>(null);
  previewFileName = signal('');

  readonly filtered = computed(() => {
    const q = this.searchQuery().toLowerCase().trim();
    const status = this.statusFilter();
    const sessionId = this.sessionFilter();
    let list = [...this.participants()];

    if (q) {
      list = list.filter(
        (p) =>
          p.nom.toLowerCase().includes(q) ||
          p.prenom.toLowerCase().includes(q) ||
          p.email.toLowerCase().includes(q) ||
          p.entreprise.toLowerCase().includes(q) ||
          p.badgeId.toLowerCase().includes(q)
      );
    }
    if (status !== 'ALL') {
      list = list.filter((p) => p.status === status);
    }
    if (sessionId !== 'ALL') {
      const sid = Number(sessionId);
      list = list.filter((p) => p.sessionIds?.includes(sid));
    }

    const key = this.sortKey();
    const dir = this.sortAsc() ? 1 : -1;
    list.sort((a, b) => String(a[key]).localeCompare(String(b[key])) * dir);
    return list;
  });

  ngOnInit(): void {
    this.data.loadParticipants().subscribe();
    this.data.loadProgramme().subscribe();
  }

  setPage(p: number): void {
    const pc = this.pageCount();
    this.page.set(Math.min(Math.max(1, p), pc));
  }

  setPageSize(size: number): void {
    this.pageSize.set(size);
    this.page.set(1);
  }

  onSearch(event: Event): void {
    this.searchQuery.set((event.target as HTMLInputElement).value);
  }

  toggleSort(key: SortKey): void {
    if (this.sortKey() === key) {
      this.sortAsc.update((v) => !v);
    } else {
      this.sortKey.set(key);
      this.sortAsc.set(true);
    }
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result ?? '');
      const rows = this.parseCsv(text);
      this.previewRows.set(rows);
      this.previewFileName.set(file.name);
      input.value = '';
    };
    reader.readAsText(file);
  }

  confirmImport(): void {
    const rows = this.previewRows();
    if (!rows?.length) return;
    const count = this.data.importParticipantsFromRows(rows);
    this.importMessage.set(`${count} participant(s) importé(s) — ${this.previewFileName()}`);
    this.previewRows.set(null);
  }

  cancelPreview(): void {
    this.previewRows.set(null);
  }

  private parseCsv(content: string): PreviewRow[] {
    const lines = content.trim().split(/\r?\n/).filter(Boolean);
    if (lines.length < 2) return [];

    return lines.slice(1).map((line) => {
      const [nom, prenom, email, entreprise, badgeId, status] = line.split(';').map((c) => c.trim());
      return {
        nom: nom || 'Inconnu',
        prenom: prenom || '',
        email: email || '',
        entreprise: entreprise || '',
        badgeId: badgeId || `BDG-${Date.now()}`,
        status: (status as ParticipantStatus) || 'INSCRIT',
        dateInscription: '2026-06-10',
        dernierScan: '—',
        sessionIds: [],
      };
    });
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

  statusClasses(status: ParticipantStatus): string {
    const map: Record<ParticipantStatus, string> = {
      PRESENT: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
      INSCRIT: 'bg-blue-50 text-blue-700 ring-blue-600/20',
      ABSENT: 'bg-rose-50 text-rose-700 ring-rose-600/20',
      PARTIEL: 'bg-amber-50 text-amber-800 ring-amber-600/20',
    };
    return `inline-flex rounded-lg px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${map[status]}`;
  }
}
