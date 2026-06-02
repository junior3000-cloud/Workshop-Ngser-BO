import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { WorkshopDataService } from '../core/services/workshop-data.service';

@Component({
  selector: 'app-questionnaires-list',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './questionnaires-list.component.html',
})
export class QuestionnairesListComponent implements OnInit {
  private data = inject(WorkshopDataService);
  private router = inject(Router);

  readonly summaries = this.data.questionnaireSummaries;
  message = signal<string | null>(null);
  // Pagination
  page = signal(1);
  pageSize = signal(10);
  readonly pageCount = computed(() => Math.max(1, Math.ceil(this.summaries().length / this.pageSize())));
  readonly paged = computed(() => {
    const list = this.summaries();
    const size = this.pageSize();
    const p = Math.min(Math.max(1, this.page()), Math.max(1, Math.ceil(list.length / size)));
    const start = (p - 1) * size;
    return list.slice(start, start + size);
  });

  ngOnInit(): void {
    this.data.loadQuestionnaires().subscribe();
  }

  createNew(): void {
    this.data.createQuestionnaire({
      titre: 'Nouveau questionnaire',
      description: 'Description de l\'enquête',
    });
    this.message.set('Questionnaire créé — ouverture de l\'éditeur...');
    this.data.loadQuestionnaires().subscribe(() => {
      const latest = this.data.questionnaires().at(-1);
      if (latest) {
        this.router.navigate(['/admin/questionnaires', latest.id, 'edit'], {
          queryParams: { new: 'true' },
        });
      }
    });
  }

  setPage(p: number): void {
    const pc = this.pageCount();
    this.page.set(Math.min(Math.max(1, p), pc));
  }

  setPageSize(size: number): void {
    this.pageSize.set(size);
    this.page.set(1);
  }

  delete(id: string): void {
    if (!confirm('Supprimer ce questionnaire ?')) return;
    this.data.deleteQuestionnaire(id);
    this.message.set('Questionnaire supprimé.');
  }

  setActif(id: string): void {
    this.data.setQuestionnaireActif(id);
    this.message.set('Questionnaire activé pour l\'événement.');
  }
}
