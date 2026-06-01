import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { WorkshopDataService } from '../core/services/workshop-data.service';
import { LiveStreamService } from '../core/services/live-stream.service';
import { ProgrammeNotifyService } from '../core/services/programme-notify.service';
import { ProgrammeSession, SessionType } from '../core/models/workshop.models';

@Component({
  selector: 'app-programme',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './programme.component.html',
})
export class ProgrammeComponent implements OnInit {
  private data = inject(WorkshopDataService);
  private route = inject(ActivatedRoute);
  private live = inject(LiveStreamService);
  private notify = inject(ProgrammeNotifyService);

  readonly sessions = this.data.programme;
  panelOpen = signal(false);
  isCreateMode = signal(false);
  editing = signal<ProgrammeSession | null>(null);
  pushSent = signal(false);

  readonly types: SessionType[] = ['KEYNOTE', 'CONFERENCE', 'ATELIER', 'PAUSE'];

  ngOnInit(): void {
    this.data.loadProgramme().subscribe(() => {
      this.route.paramMap.subscribe((params) => {
        const id = params.get('id');
        if (id) {
          const s = this.data.getSessionById(Number(id));
          if (s) this.openEdit({ ...s });
        }
      });
    });
  }

  sessionsByDay(): { jour: string; items: ProgrammeSession[] }[] {
    const map = new Map<string, ProgrammeSession[]>();
    for (const s of this.sessions()) {
      const jour = s.jour ?? '10 Juin 2026';
      if (!map.has(jour)) map.set(jour, []);
      map.get(jour)!.push(s);
    }
    return Array.from(map.entries()).map(([jour, items]) => ({ jour, items }));
  }

  openCreate(): void {
    this.isCreateMode.set(true);
    this.editing.set({
      id: 0,
      titre: '',
      intervenant: '',
      salle: '',
      debut: '09:00',
      fin: '10:00',
      type: 'CONFERENCE',
      jour: '10 Juin 2026',
      description: '',
    });
    this.panelOpen.set(true);
  }

  openEdit(session: ProgrammeSession): void {
    this.isCreateMode.set(false);
    this.editing.set({ ...session });
    this.panelOpen.set(true);
  }

  closePanel(): void {
    this.panelOpen.set(false);
    this.editing.set(null);
    this.isCreateMode.set(false);
  }

  saveAndNotify(): void {
    const s = this.editing();
    if (!s) return;

    if (this.isCreateMode()) {
      const { id: _id, ...rest } = s;
      this.data.createSession(rest);
    } else {
      this.data.updateSession(s);
    }

    this.live.notifyProgrammeUpdate(s.titre || 'Nouvelle session').subscribe((msg) => {
        this.notify.push(msg);
        this.pushSent.set(true);
        setTimeout(() => this.pushSent.set(false), 4000);
      });
    this.closePanel();
  }

  deleteSession(id: number, event: Event): void {
    event.stopPropagation();
    if (!confirm('Supprimer cette session ?')) return;
    this.data.deleteSession(id);
  }

  typeLabel(type: SessionType): string {
    const labels: Record<SessionType, string> = {
      CONFERENCE: 'Conférence',
      ATELIER: 'Atelier',
      PAUSE: 'Pause',
      KEYNOTE: 'Keynote',
    };
    return labels[type];
  }

  typeBadge(type: SessionType): string {
    const map: Record<SessionType, string> = {
      CONFERENCE: 'bg-violet-50 text-violet-700',
      ATELIER: 'bg-blue-50 text-blue-700',
      PAUSE: 'bg-slate-100 text-slate-600',
      KEYNOTE: 'bg-amber-50 text-amber-800',
    };
    return map[type];
  }
}
