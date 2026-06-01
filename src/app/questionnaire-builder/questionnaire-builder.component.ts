import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { WorkshopDataService } from '../core/services/workshop-data.service';
import {
  Questionnaire,
  QuestionnaireQuestion,
  QuestionType,
} from '../core/models/workshop.models';

const TYPE_LABELS: Record<QuestionType, string> = {
  SINGLE: 'Choix unique',
  MULTIPLE: 'Choix multiples',
  TEXT: 'Texte libre',
  STARS: 'Évaluation étoiles',
};

@Component({
  selector: 'app-questionnaire-builder',
  standalone: true,
  imports: [FormsModule, RouterLink],
  templateUrl: './questionnaire-builder.component.html',
})
export class QuestionnaireBuilderComponent implements OnInit {
  private data = inject(WorkshopDataService);
  private route = inject(ActivatedRoute);

  questionnaire = signal<Questionnaire | null>(null);
  selectedId = signal<string | null>(null);
  dragIndex = signal<number | null>(null);
  saved = signal(false);
  readonly typeLabels = TYPE_LABELS;
  readonly types: QuestionType[] = ['SINGLE', 'MULTIPLE', 'TEXT', 'STARS'];

  ngOnInit(): void {
    this.route.paramMap.subscribe((params) => {
      const id = Number(params.get('id'));
      this.data.loadQuestionnaires().subscribe(() => {
        const q = this.data.getQuestionnaireById(id);
        if (q) {
          this.questionnaire.set({ ...q, questions: [...q.questions] });
          if (q.questions[0]) this.selectedId.set(q.questions[0].id);
        }
      });
    });
  }

  selectedQuestion(): QuestionnaireQuestion | null {
    const q = this.questionnaire();
    const id = this.selectedId();
    return q?.questions.find((x) => x.id === id) ?? null;
  }

  selectQuestion(id: string): void {
    this.selectedId.set(id);
  }

  addQuestion(type: QuestionType): void {
    this.questionnaire.update((q) => {
      if (!q) return q;
      const id = `q${Date.now()}`;
      const question: QuestionnaireQuestion = {
        id,
        type,
        label: 'Nouvelle question',
        ordre: q.questions.length,
        required: false,
        options: type === 'SINGLE' || type === 'MULTIPLE' ? [{ id: 'o1', label: 'Option 1' }] : undefined,
      };
      this.selectedId.set(id);
      return { ...q, questions: [...q.questions, question] };
    });
  }

  onDragStart(index: number): void {
    this.dragIndex.set(index);
  }

  onDragOver(event: DragEvent): void {
    event.preventDefault();
  }

  onDrop(targetIndex: number): void {
    const from = this.dragIndex();
    if (from === null || from === targetIndex) return;
    this.questionnaire.update((q) => {
      if (!q) return q;
      const questions = [...q.questions];
      const [moved] = questions.splice(from, 1);
      questions.splice(targetIndex, 0, moved);
      return { ...q, questions: questions.map((x, i) => ({ ...x, ordre: i })) };
    });
    this.dragIndex.set(null);
  }

  save(): void {
    const q = this.questionnaire();
    if (!q) return;
    this.data.saveQuestionnaire(q);
    this.saved.set(true);
    setTimeout(() => this.saved.set(false), 2500);
  }
}
