import { Component, OnInit, inject, signal } from '@angular/core';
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

  ngOnInit(): void {
    this.data.loadQuestionnaires().subscribe();
  }

  createNew(): void {
    const q = this.data.createQuestionnaire({
      titre: 'Nouveau questionnaire',
      description: 'Description de l\'enquête',
    });
    this.router.navigate(['/admin/questionnaires', q.id, 'edit']);
  }

  delete(id: number): void {
    if (!confirm('Supprimer ce questionnaire ?')) return;
    this.data.deleteQuestionnaire(id);
    this.message.set('Questionnaire supprimé.');
  }

  setActif(id: number): void {
    this.data.setQuestionnaireActif(id);
    this.message.set('Questionnaire activé pour l\'événement.');
  }
}
