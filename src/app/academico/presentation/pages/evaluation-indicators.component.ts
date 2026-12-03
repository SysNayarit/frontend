import {
  ChangeDetectionStrategy,
  Component,
  Input,
} from "@angular/core";

export interface EvaluationMetric {
  label: string;
  value: number | null;
  tone: "neutral" | "success" | "warning" | "info" | "danger";
}

@Component({
  selector: "app-evaluation-indicators",
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="siga-kpi-grid" role="group" [attr.aria-label]="title">
      @for (item of items; track item.label) {
        <article
          class="siga-kpi-card"
          [attr.data-tone]="item.tone"
        >
          <p class="siga-kpi-label">{{ item.label }}</p>

          <p class="siga-kpi-value">
            {{ item.value === null ? "—" : item.value }}
          </p>
        </article>
      }
    </div>

    @if (progressLabel) {
      <div class="siga-progress-panel">
        <div class="flex flex-wrap justify-between gap-2">
          <span class="font-semibold">{{ progressLabel }}</span>

          <strong>
            {{ percentage === null
              ? "No disponible"
              : percentage + "%" }}
          </strong>
        </div>

        @if (percentage !== null) {
          <progress
            class="siga-progress"
            [value]="percentage"
            [max]="100"
            [attr.aria-label]="progressLabel"
          ></progress>

          <p class="text-xs text-gray-600">
            {{ completed }} de {{ total }}
          </p>
        } @else {
          <p class="text-xs text-gray-600">
            Sin universo suficiente para calcular el porcentaje.
          </p>
        }
      </div>
    }
  `,
})
export class EvaluationIndicatorsComponent {
  @Input() title = "Indicadores";
  @Input() items: readonly EvaluationMetric[] = [];

  @Input() total: number | null = null;
  @Input() completed: number | null = null;
  @Input() progressLabel = "";

  get percentage(): number | null {
    const total = this.total;
    const completed = this.completed;

    if (
      total === null ||
      completed === null ||
      !Number.isFinite(total) ||
      !Number.isFinite(completed) ||
      total <= 0 ||
      completed < 0 ||
      completed > total
    ) {
      return null;
    }

    return Math.round(completed * 100 / total);
  }
}

export interface ParticipationRow {
  cadetes: number | null;
  evaluados: number | null;
  faltantes: number | null;
}

export function summarizeParticipation(
  rows: readonly ParticipationRow[]
): {
  total: number | null;
  completed: number | null;
  pending: number | null;
} {
  let total = 0;
  let completed = 0;
  let pending = 0;

  for (const row of rows) {
    const a = row.cadetes;
    const b = row.evaluados;
    const c = row.faltantes;

    if (
      a === null || b === null || c === null ||
      !Number.isInteger(a) ||
      !Number.isInteger(b) ||
      !Number.isInteger(c) ||
      a < 0 || b < 0 || c < 0 ||
      b + c !== a
    ) {
      return {
        total: null,
        completed: null,
        pending: null,
      };
    }

    total += a;
    completed += b;
    pending += c;
  }

  return { total, completed, pending };
}