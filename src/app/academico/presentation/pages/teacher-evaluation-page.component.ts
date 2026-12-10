import { EvaluationIndicatorsComponent } from "./evaluation-indicators.component";
import { DatePipe } from "@angular/common";
import { HttpClient, HttpErrorResponse } from "@angular/common/http";
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  OnInit,
  signal,
} from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";

interface Question {
  numero: number;
  texto: string;
}

interface Questionnaire {
  codigo: string;
  version: number;
  titulo: string;
  instrucciones: string;
  escala: {
    minimo: number;
    maximo: number;
    etiqueta_minimo: string;
    etiqueta_maximo: string;
  };
  preguntas: Question[];
  comentarios: {
    titulo: string;
    opcional: boolean;
  };
  envio_habilitado: boolean;
}

interface CadetEvaluationItem {
  id_asignacion: string;
  codigo_materia: string | null;
  materia: string;
  id_formador: string;
  docente: string;
  id_grupo: string;
  grupo: string;
  apertura_evaluacion: string;
  cierre_evaluacion: string;
  estado: "PENDIENTE" | "DISPONIBLE" | "EVALUADA" | "VENCIDA" | "DESHABILITADA" | "CANCELADA";
}

interface CadetEvaluationsData {
  resumen: {
    total: number;
    pendientes: number;
    disponibles: number;
    evaluadas: number;
    vencidas: number;
  };
  evaluaciones: CadetEvaluationItem[];
}

@Component({
  selector: "app-teacher-evaluation-page",
  standalone: true,
  imports: [EvaluationIndicatorsComponent, DatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="space-y-6" data-testid="teacher-evaluation-page">
      <header class="rounded-2xl bg-white p-6 shadow-sm">
        <h2 class="text-3xl font-bold text-[#611232]">
          Evaluación Docente
        </h2>
      </header>

      <section
        class="space-y-4 rounded-2xl border bg-white p-5"
        aria-label="Mis evaluaciones docentes"
        data-testid="cadet-teacher-evaluation-list"
      >
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 class="text-xl font-bold text-[#611232]">
              Mis materias y profesores por evaluar
            </h3>
            <p class="mt-1 text-sm text-gray-600">
              Consulta tus evaluaciones asignadas y su estado.
            </p>
          </div>

          <button
            type="button"
            [disabled]="evaluationsLoading()"
            (click)="cargarMisEvaluaciones()"
            class="rounded-lg border border-[#611232] px-4 py-2 text-sm font-semibold text-[#611232] disabled:opacity-50"
          >
            Actualizar estado
          </button>
        </div>

        @if (evaluationsLoading()) {
          <p role="status">Consultando tus evaluaciones...</p>
        } @else if (evaluationsError()) {
          <p role="alert" class="text-sm text-amber-800">
            {{ evaluationsError() }}
          </p>
        } @else if (evaluations(); as data) {
          <app-evaluation-indicators
  title="Mis evaluaciones"
  [items]="[
    { label: 'Total registrado', value: data.resumen.total, tone: 'neutral' },
    { label: 'Pendientes', value: data.resumen.pendientes, tone: 'warning' },
    { label: 'Disponibles', value: data.resumen.disponibles, tone: 'info' },
    { label: 'Realizadas', value: data.resumen.evaluadas, tone: 'success' },
    { label: 'Vencidas', value: data.resumen.vencidas, tone: 'danger' }
  ]"
  [total]="data.resumen.total"
  [completed]="data.resumen.evaluadas"
  progressLabel="Realizadas del total registrado"
/>
<section class="siga-pending-panel">
  <h2 class="font-bold text-[#611232]">
    Mis actividades pendientes
  </h2>

  <div class="siga-filter-row">
    <button
      type="button"
      class="siga-workspace-button"
      [attr.aria-pressed]="cadetFilter() === 'all'"
      (click)="cadetFilter.set('all')">
      Todas
    </button>

    <button
      type="button"
      class="siga-workspace-button"
      [attr.aria-pressed]="cadetFilter() === 'DISPONIBLE'"
      (click)="cadetFilter.set('DISPONIBLE')">
      Disponibles
    </button>

    <button
      type="button"
      class="siga-workspace-button"
      [attr.aria-pressed]="cadetFilter() === 'PENDIENTE'"
      (click)="cadetFilter.set('PENDIENTE')">
      Pendientes
    </button>

    <button
      type="button"
      class="siga-workspace-button"
      [attr.aria-pressed]="cadetFilter() === 'EVALUADA'"
      (click)="cadetFilter.set('EVALUADA')">
      Realizadas
    </button>

    <button
      type="button"
      class="siga-workspace-button"
      [attr.aria-pressed]="cadetFilter() === 'VENCIDA'"
      (click)="cadetFilter.set('VENCIDA')">
      Vencidas
    </button>
  </div>

  <p class="text-xs text-gray-600">
    Selecciona una evaluación disponible para responder
    el cuestionario institucional.
  </p>
</section>

          @if (data.evaluaciones.length === 0) {
            <p role="status" class="rounded-lg bg-gray-50 p-4 text-sm">
              Por ahora no se encontraron evaluaciones docentes autorizadas
              para tu incorporación académica.
            </p>
          } @else {
            <div class="overflow-x-auto">
              <table class="w-full min-w-[780px] border-collapse text-left text-sm">
                <thead class="border-b bg-gray-50">
                  <tr>
                    <th class="p-3">Materia</th>
                    <th class="p-3">Profesor</th>
                    <th class="p-3">Grupo</th>
                    <th class="p-3">Apertura</th>
                    <th class="p-3">Cierre</th>
                    <th class="p-3">Estado</th>
                  </tr>
                </thead>
                <tbody>
                  @for (item of visibleCadetEvaluations(data.evaluaciones); track item.id_asignacion) {
                    <tr class="border-b">
                      <td class="p-3">
                        <strong>{{ item.materia }}</strong>
                        <span class="block text-xs text-gray-600">
                          {{ item.codigo_materia }}
                        </span>
                      </td>
                      <td class="p-3">{{ item.docente }}</td>
                      <td class="p-3">{{ item.grupo }}</td>
                      <td class="p-3">
                        {{ item.apertura_evaluacion | date:"dd/MM/yyyy HH:mm" }}
                      </td>
                      <td class="p-3">
                        {{ item.cierre_evaluacion | date:"dd/MM/yyyy HH:mm" }}
                      </td>
                      <td class="p-3">
                        <span
                          [class.text-green-800]="item.estado === 'EVALUADA'"
                          [class.text-amber-800]="item.estado === 'PENDIENTE'"
                          [class.text-red-800]="item.estado === 'VENCIDA'"
                          [class.text-blue-800]="item.estado === 'DISPONIBLE'"
                          class="font-semibold"
                        >
                          {{ estadoEvaluacion(item.estado) }}
                        </span>
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        }

        <p class="text-xs text-gray-600">
          Las evaluaciones solo pueden enviarse cuando estén
          disponibles y dentro del periodo institucional autorizado.
          El servidor verifica los requisitos antes de registrar
          cada respuesta.
        </p>
      </section>

      <section class="rounded-2xl border bg-white p-5" data-testid="teacher-evaluation-selection">
        <h3 class="font-semibold text-[#611232]">Materia y docente a evaluar</h3>
        <label for="teacher-evaluation-assignment" class="mt-3 block text-sm">
          Selecciona una evaluación disponible
        </label>
        <select
          id="teacher-evaluation-assignment"
          data-testid="teacher-evaluation-assignment"
          [value]="selectedAssignmentId() ?? ''"
          [disabled]="sending() || evaluationsLoading()"
          (change)="selectEvaluation($event)"
          class="mt-2 w-full rounded-lg border p-3"
        >
          <option value="">Seleccionar materia y docente</option>
          @for (item of evaluations()?.evaluaciones ?? []; track item.id_asignacion) {
            @if (item.estado === "DISPONIBLE") {
              <option [value]="item.id_asignacion">
                {{ item.materia }} — {{ item.docente }} — {{ item.grupo }}
              </option>
            }
          }
        </select>

        @if (selectedEvaluation(); as item) {
          <p class="mt-3 text-sm" role="status">
            Evaluación seleccionada: {{ item.materia }} / {{ item.docente }}.
          </p>
        }

        @if (sendError()) {
          <p class="mt-3 text-sm text-red-700" role="alert">
            {{ sendError() }}
          </p>
        }

        @if (sendSuccess()) {
          <p class="mt-3 text-sm text-green-700" role="status">
            {{ sendSuccess() }}
          </p>
        }
      </section>
      @if (loading()) {
        <p role="status">Cargando cuestionario...</p>
      } @else if (error()) {
        <p role="alert" class="text-red-700">{{ error() }}</p>
      } @else if (questionnaire(); as form) {
        <section class="rounded-2xl border bg-white p-5">
          <h2 class="font-semibold text-[#611232]">
            Instrucciones
          </h2>
          <p class="mt-2 text-sm">{{ form.instrucciones }}</p>
          <p class="mt-2 text-xs text-gray-500">
            Versión {{ form.version }}
          </p>

          @if (!selectedEvaluation()) {
            <p
              role="status"
              data-testid="teacher-evaluation-not-eligible"
              class="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm"
            >
              El envío permanecerá deshabilitado hasta comprobar
              una asignación docente real y un periodo autorizado.
            </p>
          }
        </section>

        @for (question of form.preguntas; track question.numero) {
          <fieldset class="rounded-2xl border bg-white p-5">
            <legend class="px-1 font-semibold text-[#611232]">
              {{ question.numero }}. {{ question.texto }}
            </legend>

            <div class="mt-4 flex flex-wrap gap-3">
              @for (value of scaleValues; track value) {
                <label class="flex items-center gap-2 rounded-lg border px-3 py-2">
                  <input
                    type="radio"
                    [name]="'pregunta-' + question.numero"
                    [value]="value"
                    [checked]="answers()[question.numero] === value"
                    [disabled]="!selectedEvaluation() || sending()"
                    (change)="setAnswer(question.numero, value)"
                  />
                  {{ value }}
                </label>
              }
            </div>

            <div class="mt-2 flex justify-between text-xs text-gray-500">
              <span>1 (Malo)</span>
              <span>5 (Excelente)</span>
            </div>
          </fieldset>
        }

        <section class="rounded-2xl border bg-white p-5">
          <label
            for="teacher-evaluation-comments"
            class="block font-semibold text-[#611232]"
          >
            Comentarios Generales (Opcional)
          </label>

          <textarea
            id="teacher-evaluation-comments"
            rows="5"
            maxlength="2000"
            [value]="comments()"
            [disabled]="!selectedEvaluation() || sending()"
            (input)="setComments($event)"
            class="mt-3 w-full rounded-lg border p-3"
          ></textarea>

          <p data-testid="teacher-evaluation-answer-count" role="status" class="mt-3 text-sm">
            Preguntas respondidas:
            {{ answeredCount() }} de {{ form.preguntas.length }}
          </p>

          <button
            type="button"
            [disabled]="!canSubmit()"
            [attr.aria-disabled]="!canSubmit()"
            (click)="submitEvaluation()"
            data-testid="teacher-evaluation-submit"
            class="mt-4 rounded-lg bg-[#611232] px-5 py-3 font-semibold text-white disabled:opacity-40"
          >
            Finalizar y Enviar Evaluación
          </button>
        </section>
      }
    </section>
  `,
})
export class TeacherEvaluationPageComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly destroyRef = inject(DestroyRef);

  readonly questionnaire = signal<Questionnaire | null>(null);
  readonly evaluations = signal<CadetEvaluationsData | null>(null);
  readonly evaluationsLoading = signal(false);
  readonly evaluationsError = signal("");
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly answers = signal<Record<number, number>>({});
  readonly comments = signal("");
  readonly scaleValues = [1, 2, 3, 4, 5];
  readonly selectedAssignmentId = signal<string | null>(null);
  readonly sending = signal(false);
  readonly sendError = signal("");
  readonly sendSuccess = signal("");

  readonly selectedEvaluation = computed(() =>
    this.evaluations()?.evaluaciones.find(
      item =>
        item.id_asignacion === this.selectedAssignmentId() &&
        item.estado === "DISPONIBLE"
    ) ?? null
  );

  readonly canSubmit = computed(() => {
    const selected = this.selectedEvaluation();
    const form = this.questionnaire();
    const answers = this.answers();

    return selected !== null &&
      form !== null &&
      form.preguntas.length === 21 &&
      !this.sending() &&
      !this.evaluationsLoading() &&
      Array.from({ length: 21 }, (_, i) => i + 1)
        .every(number =>
          Number.isInteger(answers[number]) &&
          answers[number] >= 1 &&
          answers[number] <= 5
        );
  });

  readonly answeredCount = computed(
    () => Object.keys(this.answers()).length
  );

  ngOnInit(): void {
    this.cargarMisEvaluaciones();

    this.http.get<{ data: Questionnaire }>(
      "/api/academico/evaluacion-docente/cuestionario"
    ).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: response => {
        const form = response.data;

        if (
          !form ||
          form.codigo !== "EVALUACION_DOCENTE" ||
          form.preguntas?.length !== 21 ||
          form.escala?.minimo !== 1 ||
          form.escala?.maximo !== 5
        ) {
          this.error.set("Cuestionario institucional inválido.");
        } else {
          this.questionnaire.set(form);
        }

        this.loading.set(false);
      },
      error: () => {
        this.error.set("No se pudo consultar el cuestionario.");
        this.loading.set(false);
      },
    });
  }

  cargarMisEvaluaciones(): void {
    if (this.evaluationsLoading()) {
      return;
    }

    this.evaluationsLoading.set(true);
    this.evaluationsError.set("");
    this.evaluations.set(null);

    this.http.get<{ data: CadetEvaluationsData }>(
      "/api/academico/evaluacion-docente/mis-evaluaciones"
    )
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: response => {
          const data = response?.data;

          if (
            !data ||
            !Array.isArray(data.evaluaciones) ||
            !data.resumen ||
            !Number.isInteger(data.resumen.total)
          ) {
            this.evaluationsError.set(
              "La consulta institucional devolvió información inválida."
            );
          } else {
            this.evaluations.set(data);
          }

          this.evaluationsLoading.set(false);
        },
        error: (error: HttpErrorResponse) => {
          this.evaluationsLoading.set(false);

          if (error.status === 503) {
            this.evaluationsError.set(
              "La consulta de evaluaciones todavía no está habilitada institucionalmente."
            );
          } else if (error.status === 403) {
            this.evaluationsError.set(
              "No tienes permiso para consultar evaluaciones de cadetes."
            );
          } else if (error.status === 401) {
            this.evaluationsError.set(
              "Tu sesión no está disponible. Inicia sesión nuevamente."
            );
          } else {
            this.evaluationsError.set(
              "No fue posible consultar tus evaluaciones docentes."
            );
          }
        },
      });
  }

  estadoEvaluacion(
    estado: CadetEvaluationItem["estado"]
  ): string {
    const nombres: Record<CadetEvaluationItem["estado"], string> = {
      PENDIENTE: "Pendiente",
      DISPONIBLE: "Disponible",
      EVALUADA: "Evaluada",
      VENCIDA: "Vencida",
      DESHABILITADA: "Deshabilitada",
      CANCELADA: "Cancelada",
    };

    return nombres[estado] ?? "Estado no identificado";
  }

  selectEvaluation(event: Event): void {
    if (this.sending()) {
      return;
    }

    const id = (event.target as HTMLSelectElement).value;

    const item = this.evaluations()?.evaluaciones.find(
      evaluation =>
        evaluation.id_asignacion === id &&
        evaluation.estado === "DISPONIBLE"
    );

    this.selectedAssignmentId.set(item?.id_asignacion ?? null);
    this.answers.set({});
    this.comments.set("");
    this.sendError.set("");
    this.sendSuccess.set("");
  }

  submitEvaluation(): void {
    const item = this.selectedEvaluation();

    if (!item || !this.canSubmit()) {
      return;
    }

    const respuestas = Array.from(
      { length: 21 },
      (_, index) => this.answers()[index + 1]
    );

    this.sending.set(true);
    this.sendError.set("");
    this.sendSuccess.set("");

    this.http.post<{
      data: {
        id_evaluacion: string;
        estado: string;
      };
    }>(
      `/api/academico/evaluacion-docente/asignaciones/${encodeURIComponent(item.id_asignacion)}/responder`,
      {
        respuestas,
        comentarios: this.comments().trim() || null,
      }
    )
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: response => {
          this.sending.set(false);

          if (
            !response?.data?.id_evaluacion ||
            response.data.estado !== "EVALUADA"
          ) {
            this.sendError.set(
              "El servidor no confirmó el registro. Consulta el estado antes de intentar nuevamente."
            );
            this.cargarMisEvaluaciones();
            return;
          }

          this.selectedAssignmentId.set(null);
          this.answers.set({});
          this.comments.set("");
          this.sendSuccess.set("Evaluación registrada correctamente.");
          this.cargarMisEvaluaciones();
        },
        error: (error: HttpErrorResponse) => {
          this.sending.set(false);

          const messages: Record<number, string> = {
            401: "Tu sesión expiró.",
            403: "No tienes autorización para esta evaluación.",
            404: "La asignación docente no está disponible.",
            409: "Ya existe una evaluación válida para esta materia y periodo.",
            422: "Las respuestas o condiciones institucionales no son válidas.",
            429: "Demasiados intentos. Intenta más tarde.",
            503: "El registro institucional aún no está habilitado.",
          };

          this.sendError.set(
            messages[error.status] ??
            "No fue posible enviar la evaluación. Comprueba su estado antes de reintentar."
          );

          if ([404, 409, 422].includes(error.status)) {
            this.cargarMisEvaluaciones();
          }
        },
      });
  }
  readonly cadetFilter = signal<
    "all" | CadetEvaluationItem["estado"]
  >("all");

  visibleCadetEvaluations(
    rows: readonly CadetEvaluationItem[]
  ): readonly CadetEvaluationItem[] {
    const filter = this.cadetFilter();

    return filter === "all"
      ? rows
      : rows.filter(row => row.estado === filter);
  }

  setAnswer(questionNumber: number, value: number): void {
    if (
      !Number.isInteger(questionNumber) ||
      questionNumber < 1 ||
      questionNumber > 21 ||
      !Number.isInteger(value) ||
      value < 1 ||
      value > 5
    ) {
      return;
    }

    this.answers.update(current => ({
      ...current,
      [questionNumber]: value,
    }));
  }

  setComments(event: Event): void {
    this.comments.set(
      (event.target as HTMLTextAreaElement).value
    );
  }
}