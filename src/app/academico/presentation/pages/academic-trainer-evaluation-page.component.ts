import { summarizeParticipation } from "./evaluation-indicators.component";
import { EvaluationIndicatorsComponent } from "./evaluation-indicators.component";
import { HttpClient, HttpErrorResponse } from "@angular/common/http";
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  signal,
} from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";

interface TrainerAssignment {
  id_asignacion: string;
  materia: string;
  codigo: string | null;
  grupo: string;
  funciones: string;
  estado: string;
  concluida: boolean;
  cadetes: number;
  evaluados: number;
  faltantes: number;
}

@Component({
  selector: "app-academic-trainer-evaluation-page",
  standalone: true,
  imports: [EvaluationIndicatorsComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="space-y-5 rounded-2xl bg-white p-6 shadow-sm">
      <header>
        <h1 class="text-2xl font-bold text-[#611232]">
          Mis evaluaciones docentes
        </h1>
        <p class="mt-2 text-sm text-gray-600">
          Participación de cadetes por materia y grupo asignados.
        </p>
      </header>

      <button
        type="button"
        [disabled]="loading()"
        (click)="consultar()"
        class="rounded-lg bg-[#611232] px-4 py-2 text-white"
      >
        Actualizar
      </button>

      @if (loading()) {
        <p role="status">Consultando evaluaciones...</p>
      } @else if (error()) {
        <p role="alert" class="text-red-800">{{ error() }}</p>
      } @else {
        @if (trainerSummary(); as summary) {
  <app-evaluation-indicators
    title="Resumen de mis asignaciones"
    [items]="[
      { label: 'Asignaciones autorizadas', value: assignments().length, tone: 'neutral' },
      { label: 'Participaciones esperadas', value: summary.total, tone: 'neutral' },
      { label: 'Evaluaciones recibidas', value: summary.completed, tone: 'success' },
      { label: 'Evaluaciones faltantes', value: summary.pending, tone: 'warning' }
    ]"
    [total]="summary.total"
    [completed]="summary.completed"
    progressLabel="Participación de mis asignaciones"
  />

  <div class="siga-pending-panel">
    <h2 class="font-bold text-[#611232]">
      Seguimiento de participación
    </h2>

    <div class="siga-filter-row">
      <button
        type="button"
        class="siga-workspace-button"
        [attr.aria-pressed]="trainerFilter() === 'all'"
        (click)="trainerFilter.set('all')">
        Todas
      </button>

      <button
        type="button"
        class="siga-workspace-button"
        [attr.aria-pressed]="trainerFilter() === 'pending'"
        (click)="trainerFilter.set('pending')">
        Con faltantes
      </button>

      <button
        type="button"
        class="siga-workspace-button"
        [attr.aria-pressed]="trainerFilter() === 'completed'"
        (click)="trainerFilter.set('completed')">
        Participación completa
      </button>
    </div>
  </div>
}

@for (row of visibleTrainerAssignments(); track row.id_asignacion) {
          <article class="space-y-3 rounded-xl border p-4">
            <h2 class="font-semibold text-[#611232]">
              {{ row.materia }} | Grupo {{ row.grupo }}
            </h2>

            <p class="text-sm">
              {{ row.funciones }} |
              {{ row.concluida ? "Actividad concluida" : "Actividad pendiente de conclusión" }}
            </p>

            <app-evaluation-indicators
  title="Participación por asignación"
  [items]="[
    { label: 'Habilitados', value: row.cadetes, tone: 'neutral' },
    { label: 'Evaluaron', value: row.evaluados, tone: 'success' },
    { label: 'Faltantes', value: row.faltantes, tone: 'warning' }
  ]"
  [total]="row.cadetes"
  [completed]="row.evaluados"
  progressLabel="Participación"
/>

            
          </article>
        } @empty {
          <p class="rounded-lg bg-gray-50 p-4">
            No existen asignaciones que coincidan con la selección actual.
          </p>
        }
      }
    </section>
  `,
})
export class AcademicTrainerEvaluationPageComponent {
  private readonly http = inject(HttpClient);
  private readonly destroyRef = inject(DestroyRef);

  readonly assignments = signal<TrainerAssignment[]>([]);
  readonly loading = signal(false);
  readonly error = signal("");

  readonly trainerFilter = signal<
    "all" | "pending" | "completed"
  >("all");

  trainerSummary() {
    return summarizeParticipation(this.assignments());
  }

  visibleTrainerAssignments() {
    const rows = this.assignments();

    switch (this.trainerFilter()) {
      case "pending":
        return rows.filter(row => row.faltantes > 0);

      case "completed":
        return rows.filter(
          row => row.cadetes > 0 && row.faltantes === 0
        );

      default:
        return rows;
    }
  }

  constructor() {
    this.consultar();
  }

  consultar(): void {
    if (this.loading()) {
      return;
    }

    this.loading.set(true);
    this.error.set("");
    this.assignments.set([]);

    this.http.get<{ data: { asignaciones: TrainerAssignment[] } }>(
      "/api/academico/evaluacion-docente/mis-grupos"
    ).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: response => {
        const rows = response?.data?.asignaciones;

        const valid = Array.isArray(rows) &&
          rows.every((row: TrainerAssignment) =>
            row !== null &&
            typeof row.id_asignacion === "string" &&
            typeof row.materia === "string" &&
            typeof row.grupo === "string" &&
            typeof row.funciones === "string" &&
            typeof row.estado === "string" &&
            typeof row.concluida === "boolean" &&
            Number.isInteger(row.cadetes) &&
            Number.isInteger(row.evaluados) &&
            Number.isInteger(row.faltantes) &&
            row.cadetes >= 0 &&
            row.evaluados >= 0 &&
            row.faltantes >= 0
          );

        if (!valid) {
          this.assignments.set([]);
          this.error.set(
            "La consulta institucional devolvió información docente inválida."
          );
        } else {
          this.assignments.set(rows);
        }

        this.loading.set(false);
      },
      error: (error: HttpErrorResponse) => {
        this.loading.set(false);
        this.error.set(
          error.status === 403
            ? "No cuentas con acceso autorizado al contexto docente."
            : "No fue posible consultar tus evaluaciones."
        );
      },
    });
  }


}