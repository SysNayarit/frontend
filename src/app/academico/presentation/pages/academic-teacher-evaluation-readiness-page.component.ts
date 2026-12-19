import { summarizeParticipation } from "./evaluation-indicators.component";
import { AcademicScheduleSelectorComponent } from "../components/academic-schedule-selector.component";
import { EvaluationIndicatorsComponent } from "./evaluation-indicators.component";
import { HttpClient, HttpErrorResponse } from "@angular/common/http";
import { computed,  untracked,  effect, 
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  signal,
} from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { ActivatedRoute, RouterLink } from "@angular/router";
import { AuthService } from "../../../auth/auth.service";

interface EvaluationBatchRow {
  selected: boolean;
  trainer: string;
  type: string;
  role: string;
  start: string;
  end: string;
  open: string;
  close: string;
}
interface ReadinessSubject {
  id_materia_horario: string;
  codigo: string | null;
  nombre: string;
  horas_semanales: string | number;
  actividad_registrada: boolean;
  asignaciones_grupo: number;
  asignaciones_autorizadas_grupo: number;
  estado: string;
  observaciones: string[];
}

interface ReadinessData {
  id_horario: string;
  version: number;
  estado_horario: string;
  resumen: {
    materias: number;
    cadetes_grupo: number;
    formadores_registrados: number;
    materias_pendientes: number;
  };
  materias: ReadinessSubject[];
  persistido: boolean;
  habilitacion_automatica: boolean;
}

interface EvaluationParticipant {
  id_participante: string;
  nombre: string;
  evaluado: boolean;
}

interface AdministrativeAssignment {
  id_horario?: string;
  id_asignacion: string;
  id_materia_horario: string;
  id_formador?: string;
  inicio_actividad?: string;
  fin_actividad?: string;
  materia: string;
  grupo: string;
  docente: string;
  funciones: string;
  estado: string;
  apertura_evaluacion: string;
  cierre_evaluacion: string;
  concluida: boolean;
  autorizable: boolean;
  concluible: boolean;
  cadetes: number | null;
  evaluados: number | null;
  faltantes: number | null;
  participantes: EvaluationParticipant[];
}

interface TeacherRanking {
  posicion: number;
  id_formador: string;
  docente: string;
  evaluaciones: number;
  promedio: number;
}

interface AssignmentOptions {
  cancelacion_autorizada?: boolean;
  id_horario: string;
  asignaciones: AdministrativeAssignment[];
  indicadores_autorizados: boolean;
  ranking: TeacherRanking[];
  id_grupo: string;
  actividades: Array<{
    id_actividad: string;
    id_materia_horario: string;
    codigo: string | null;
    nombre: string;
    tipo: string;
  }>;
  formadores: Array<{
    id_formador: string;
    nombre: string;
  }>;
  formadores_total: number;
}
@Component({
  selector: "app-academic-teacher-evaluation-readiness-page",
  standalone: true,
  imports: [AcademicScheduleSelectorComponent, EvaluationIndicatorsComponent, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="mx-auto max-w-6xl space-y-6 px-4 py-6">
  <!-- SIGA_EVA_CONFIRMACION_R01 -->

  <div aria-live="polite" aria-atomic="true">
    @if (assignmentMessage()) {
      <div
        role="status"
        class="sticky top-0 z-10 mb-4 flex flex-wrap items-start justify-between gap-3 rounded-xl border border-green-300 bg-green-50 p-4 text-green-900">

        <div class="space-y-1">
          <p class="font-bold">
            Registro confirmado
          </p>

          <p class="text-sm">
            {{ assignmentMessage() }}
          </p>
        </div>

        <button
          type="button"
          class="rounded-lg border border-green-300 px-3 py-1 text-sm font-medium"
          (click)="assignmentMessage.set('')">
          Cerrar
        </button>

      </div>
    }
  </div>

      <header class="space-y-3">
        <h1 class="text-2xl font-bold text-[#611232]">
          Evaluación Docente
        </h1>

        <p class="text-sm text-gray-700">
          Crea evaluaciones vinculando materias, docentes y grupos.
          Consulta su seguimiento y resultados en este mismo módulo.
        </p>

        <div class="flex flex-wrap gap-4 text-sm">
          <a routerLink="/academico/organizacion/horarios"
             class="font-semibold text-[#611232] underline">
            Horarios Académicos
          </a>

          <a routerLink="/academico/formadores"
             class="font-semibold text-[#611232] underline">
            Personal formador
          </a>
        </div>
      </header>

<!-- SIGA_EVA_NAV_PERMANENTE_I01 -->
<nav
  aria-label="Evaluación Docente"
  class="mb-5 flex flex-wrap gap-2 rounded-xl border bg-white p-3">

  <button
    type="button"
    class="siga-workspace-button"
    [attr.aria-pressed]="evaluationView() === 'crear'"
    [disabled]="assignmentSaving() || creationFlow() === 'identity'"
    (click)="evaluationView.set('crear')">
    Crear evaluación
  </button>

  <!-- SIGA_EVA_SUBMENU_LISTADO_F07 -->
  <button
    type="button"
    class="siga-workspace-button"
    [attr.aria-pressed]="evaluationView() === 'listado'"
    [disabled]="assignmentSaving() || creationFlow() === 'identity'"
    (click)="evaluationView.set('listado')">
    Evaluaciones creadas
  </button>

  <button
    type="button"
    class="siga-workspace-button"
    [attr.aria-pressed]="evaluationView() === 'seguimiento'"
    [disabled]="!assignmentOptions() || assignmentSaving() || loading() || creationFlow() === 'identity'"
    (click)="evaluationView.set('seguimiento')">
    Seguimiento
  </button>

  <button
    type="button"
    class="siga-workspace-button"
    [attr.aria-pressed]="evaluationView() === 'resultados'"
    [disabled]="assignmentSaving() || reauthLoading() || creationFlow() === 'identity'"
    (click)="evaluationView.set('resultados')">
    Resultados
  </button>

</nav>

@if (evaluationView() === "resultados") {

  @if (institutionalLoading()) {
    <p role="status" class="text-sm text-blue-700">
      Actualizando resultados institucionales...
    </p>
  }

  @if (institutionalError()) {

    <p role="alert" class="text-sm text-red-800">
      {{ institutionalError() }}
    </p>

  } @else if (institutionalReport(); as report) {

    @if (report.indicadores_autorizados === true) {

      <div class="mb-3 flex flex-wrap items-center justify-between gap-3">

        <p class="text-sm text-gray-600">
          Resultados de alcance institucional.
          Los filtros del listado no modifican el ranking general.
        </p>

        <button
          type="button"
          class="siga-workspace-button"
          [disabled]="institutionalLoading() || assignmentSaving()"
          (click)="loadInstitutionalEvaluations()">
          Actualizar resultados
        </button>

      </div>

      <section class="space-y-4 rounded-2xl border bg-white p-5" data-siga-eva-view="resultados">
  <!-- SIGA_EVA_RESULTADOS_R01 -->

  @if (assignmentOptions(); as resultReport) {

    @if (resultReport.indicadores_autorizados) {

      <section class="mb-6 space-y-5 rounded-xl border border-gray-200 bg-white p-4">

        <header>
          <h2 class="text-xl font-bold text-[#611232]">
            Resultados de participación
          </h2>

          <p class="mt-2 text-sm text-gray-600">
            Información correspondiente a las asignaciones
            autorizadas del horario seleccionado.
          </p>
        </header>

        @let participation = resultParticipation(resultReport);

        <app-evaluation-indicators
          title="Participación del horario"
          [items]="[
            {
              label: 'Participaciones esperadas',
              value: participation.total,
              tone: 'neutral'
            },
            {
              label: 'Evaluaciones realizadas',
              value: participation.completed,
              tone: 'success'
            },
            {
              label: 'Evaluaciones faltantes',
              value: participation.pending,
              tone: 'warning'
            }
          ]"
          [total]="participation.total"
          [completed]="participation.completed"
          progressLabel="Avance de participación"
        />

        <p class="text-xs text-gray-600">
          Las participaciones se contabilizan por asignación.
          Un mismo cadete puede evaluar a distintos docentes
          o materias y participar en más de una evaluación.
          Estos totales no representan cadetes únicos.
        </p>

        @if (resultAssignments(resultReport).length === 0) {

          <p class="rounded-lg border bg-gray-50 p-4 text-sm">
            No hay asignaciones autorizadas para presentar
            resultados de participación en este horario.
          </p>

        } @else {

          <div class="space-y-3">

            <h3 class="text-lg font-bold text-[#611232]">
              Participación por docente, materia y grupo
            </h3>

            <div class="overflow-x-auto">

              <table class="w-full border-collapse text-left text-sm">

                <thead class="border-b bg-gray-50">
                  <tr>
                    <th scope="col" class="p-3">Docente</th>
                    <th scope="col" class="p-3">Materia</th>
                    <th scope="col" class="p-3">Grupo</th>
                    <th scope="col" class="p-3 text-right">
                      Elegibles
                    </th>
                    <th scope="col" class="p-3 text-right">
                      Evaluaron
                    </th>
                    <th scope="col" class="p-3 text-right">
                      Faltan
                    </th>
                    <th scope="col" class="p-3">
                      Situación
                    </th>
                  </tr>
                </thead>

                <tbody>

                  @for (
                    row of resultAssignments(resultReport);
                    track row.id_asignacion
                  ) {
                    <tr class="border-b border-gray-200">

                      <td class="p-3 font-semibold">
                        {{ row.docente }}
                      </td>

                      <td class="p-3">
                        {{ row.materia }}
                      </td>

                      <td class="p-3">
                        {{ row.grupo }}
                      </td>

                      <td class="p-3 text-right">
                        {{ row.cadetes ?? "—" }}
                      </td>

                      <td class="p-3 text-right font-semibold text-green-800">
                        {{ row.evaluados ?? "—" }}
                      </td>

                      <td class="p-3 text-right font-semibold text-amber-800">
                        {{ row.faltantes ?? "—" }}
                      </td>

                      <td class="p-3">
                        {{ evaluationPhase(row) }}
                      
  @if (canRequestCancellation(row)) {

    <details class="mt-3 rounded-lg border border-red-200 p-2">

      <summary class="cursor-pointer text-sm font-semibold text-red-800">
        Cancelar evaluación
      </summary>

      <div class="mt-3 space-y-2">

        <label class="block text-sm font-medium">
          Motivo obligatorio

          <textarea
            #cancelReason
            rows="3"
            maxlength="1000"
            class="mt-1 w-full rounded-lg border p-2 text-sm"
            placeholder="Indique el motivo institucional de la cancelación."
            [disabled]="assignmentSaving() || reauthLoading()">
          </textarea>
        </label>

        <p class="text-xs text-gray-600">
          Se requiere permiso específico y confirmación de identidad.
          El servidor verificará que no existan respuestas registradas.
          El historial no será eliminado.
        </p>

        <button
          type="button"
          class="rounded-lg border border-red-300 px-3 py-2 text-sm font-semibold text-red-800"
          [disabled]="
            assignmentSaving() ||
            loading() ||
            optionsLoading() ||
            reauthLoading() ||
            creationFlow() === 'identity'
          "
          (click)="gestionarAsignacion(row, 'cancelar', cancelReason.value)">
          Solicitar cancelación
        </button>

      </div>
    </details>
  }
</td>

                    </tr>
                  }

                </tbody>
              </table>

            </div>
          </div>
        }

      </section>
    }
  }

              <h2 class="text-xl font-bold text-[#611232]" id="siga-evaluation-ranking">Ranking de desempeño docente</h2>
<p class="mb-3 text-sm text-gray-600">
  El ranking refleja las valoraciones recibidas en
  el cuestionario institucional, no el porcentaje
  de participación.
</p>

<p class="mb-3 text-xs text-gray-600">
  La clasificación y los promedios son obtenidos del servidor.
  No se recalculan a partir del concentrado del horario.
  Considera el número de evaluaciones recibidas
  al interpretar la posición de cada docente.
</p>


              <p class="text-sm text-gray-600">
                Evaluaciones válidas, promedio general de 1 a 5.
                Los promedios iguales comparten posición.
              </p>

              <div class="overflow-x-auto">
                <table class="w-full text-left text-sm">
                  <thead class="border-b bg-gray-50">
                    <tr>
                      <th class="p-3">Posición</th>
                      <th class="p-3">Docente</th>
                      <th class="p-3">Evaluaciones</th>
                      <th class="p-3">Promedio</th>
                    </tr>
                  </thead>
                  <tbody>
                    @for (row of report.ranking; track row.id_formador) {
                      <tr class="border-b">
                        <td class="p-3">{{ row.posicion }}</td>
                        <td class="p-3">{{ row.docente }}</td>
                        <td class="p-3">{{ row.evaluaciones }}</td>
                        <td class="p-3 font-semibold">
  <div class="min-w-[7rem] space-y-1">
    <span>{{ row.promedio }} / 5</span>

    <progress
      class="siga-progress"
      [value]="row.promedio"
      [max]="5"
      [attr.aria-label]="'Promedio de ' + row.docente">
    </progress>
  </div>
</td>
                      </tr>
                    } @empty {
                      <tr>
                        <td colspan="4" class="p-4">
                          No existen resultados válidos para calcular el ranking.
                        </td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            </section>

    } @else {

      <p role="alert" class="rounded-lg border bg-gray-50 p-4">
        No cuenta con permisos para consultar los resultados estadísticos.
      </p>

    }
  }
}




      <div class="rounded-xl border bg-white p-4">
        <p class="font-semibold text-[#611232]">
          Proceso de Evaluación Docente
        </p>
        <p class="mt-1 text-sm text-gray-600">
          Selecciona el programa, generación, grupo y horario
          desde los catálogos institucionales.
        </p>

        @if (result()) {
          

@if (evaluationView() === "crear" &&
     creationFlow() === "idle" &&
     !assignmentMessage()) {

  <p class="mt-3 rounded-xl border border-gray-200 bg-gray-50 p-3 text-sm text-gray-700">
    Pendiente de registro. Completa los datos de la evaluación.
  </p>
}

@if (creationFlow() === "identity") {

  <section
    role="status"
    class="mt-3 space-y-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-amber-900">

    <h3 class="font-semibold">
      Confirmación de identidad requerida
    </h3>

    <p class="text-sm">{{ creationNotice() }}</p>

    <button
      type="button"
      class="rounded-lg border border-amber-400 px-4 py-2 font-semibold"
      (click)="cancelIndividualRegistration()">
      Cancelar registro
    </button>

  </section>
}

@if (creationFlow() === "saving" ||
     creationFlow() === "listing") {

  <section
    role="status"
    aria-live="polite"
    class="mt-3 flex items-center gap-3 rounded-xl border border-blue-300 bg-blue-50 p-4 text-blue-900">

    <span
      aria-hidden="true"
      class="h-5 w-5 animate-spin rounded-full border-2 border-blue-600 border-t-transparent">
    </span>

    <p class="font-semibold">
      {{ creationNotice() }}
    </p>
  </section>
}

@if (creationFlow() === "error") {

  <section
    role="alert"
    class="mt-3 rounded-xl border border-red-300 bg-red-50 p-4 text-red-900">

    <h3 class="font-semibold">
      Operación no completada
    </h3>

    <p class="mt-1 text-sm">
      {{ creationNotice() }}
    </p>

  </section>
}






@if (evaluationView() === "seguimiento" || evaluationView() === "resultados") {

  @if (loading() || optionsLoading()) {
    <p role="status" class="text-sm text-gray-600">
      Actualizando información de las evaluaciones...
    </p>
  }

  @if (optionsError()) {
    <p role="alert" class="text-sm text-red-800">
      {{ optionsError() }}
    </p>
  }
}
        }
      </div>

      <section
        class="space-y-4 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm"
      >
        <app-academic-schedule-selector
  [selectedId]="idHorario()"
  [disabled]="
    loading() ||
    optionsLoading() ||
    assignmentSaving() ||
    reauthLoading()
  "
  (scheduleSelected)="selectEvaluationSchedule($event)"
/>

        <button
          type="button"
          data-testid="evaluacion-consultar-preparacion"
[disabled]="
  !idHorario() ||
  loading() ||
  optionsLoading() ||
  assignmentSaving() ||
  reauthLoading()
"
          (click)="consultar()"
          class="rounded-xl bg-[#611232] px-5 py-3 font-semibold text-white disabled:opacity-50"
        >
          {{ loading() ? "Consultando..." : "Consultar preparación" }}
        </button>

        @if (error()) {
          <p role="alert" class="rounded-lg border border-red-300 p-3 text-sm text-red-800">
            {{ error() }}
          </p>
        }
      </section>
<!-- SIGA_EVA_LISTADO_VISIBLE_F06 -->
@if (evaluationView() === "listado") {

  <section
  id="siga-evaluation-created-list"
  class="space-y-4 rounded-2xl border bg-white p-5">

  <header class="flex flex-wrap items-start justify-between gap-3">

    <div>
      <h3 class="text-xl font-bold text-[#611232]">
        Evaluaciones creadas
      </h3>

      <p class="mt-1 text-sm text-gray-600">
        Concentrado institucional de todas las evaluaciones registradas.
        No requiere seleccionar un horario.
      </p>
    </div>

    <button
      type="button"
      class="siga-workspace-button"
      [disabled]="institutionalLoading() || assignmentSaving()"
      (click)="loadInstitutionalEvaluations()">
      Actualizar listado
    </button>

  </header>

  @if (institutionalLoading()) {
    <p role="status" class="text-sm text-blue-700">
      Actualizando concentrado institucional...
    </p>
  }

  @if (institutionalError()) {

    <p role="alert" class="rounded-lg bg-red-50 p-3 text-red-800">
      {{ institutionalError() }}
    </p>

  } @else if (institutionalReport(); as savedReport) {

    <div class="flex flex-wrap items-center justify-between gap-3">

      <p class="text-sm">
        Total de evaluaciones:
        <strong>{{ savedReport.asignaciones.length }}</strong>
      </p>

      <p class="text-xs text-gray-500">
        Actualización automática cada 30 segundos.
      </p>

    </div>

    
<!-- SIGA_EVA_FILTROS_O10_I04 -->

@if (selectedTrainerContext()) {
  <div class="flex flex-wrap items-center justify-between gap-3
              rounded-xl border border-[#611232]/20 bg-[#f7f0f2] p-4">
    <p class="font-semibold text-[#611232]">
      Evaluaciones del formador seleccionado
    </p>
    <a routerLink="/academico/formadores/consulta"
       class="text-sm font-semibold underline">
      Regresar al directorio de docentes
    </a>
  </div>
}

<div class="rounded-xl border bg-gray-50 p-4">

  <div class="grid gap-3 md:grid-cols-2 xl:grid-cols-4">

    @for (field of institutionalFilterFields; track field.key) {

      <label class="block">
        <span class="text-sm font-semibold">
          {{ field.label }}
        </span>

        <select
          #filterSelect
          class="mt-1 w-full rounded-lg border bg-white p-2 text-sm"
          [value]="institutionalFilters()[field.key]"
          (change)="setInstitutionalFilter(field.key, filterSelect.value)">

          <option value="">Todos</option>

          @for (
            option of institutionalFilterOptions(field.key);
            track option
          ) {
            <option [value]="option">{{ option }}</option>
          }

        </select>
      </label>
    }

  </div>

  <div class="mt-3 flex flex-wrap items-center justify-between gap-3">

    <p class="text-sm">
      Mostrando
      <strong>{{ filteredInstitutionalAssignments().length }}</strong>
      de {{ savedReport.asignaciones.length }} evaluaciones.
    </p>

    <button
      type="button"
      class="siga-workspace-button"
      (click)="clearInstitutionalFilters()">
      Limpiar filtros
    </button>

  </div>

</div>
@if (filteredInstitutionalAssignments().length === 0) {

      <p class="rounded-lg border bg-gray-50 p-4 text-gray-600">
        No existen evaluaciones que coincidan con el alcance autorizado y los filtros seleccionados.
      </p>

    } @else {

      <div class="overflow-x-auto rounded-xl border">
        <table class="w-full border-collapse text-left text-sm">

  <thead class="border-b bg-gray-50">

    <tr>
      <th scope="col" class="p-3">Materia</th>
      <th scope="col" class="p-3">Docente</th>
      <th scope="col" class="p-3">Grupo</th>
      <th scope="col" class="p-3">Periodo de evaluación</th>
      <th scope="col" class="p-3">Evaluados</th>
      <th scope="col" class="p-3">Faltantes</th>
      <th scope="col" class="p-3">Avance</th>
      <th scope="col" class="p-3">Estado</th>
      <th scope="col" class="min-w-48 p-3">Acciones</th>
    </tr>

  </thead>

  <tbody>

    @for (
      row of filteredInstitutionalAssignments();
      track row.id_asignacion
    ) {

      <tr
        class="border-b border-gray-200 align-top">

        <td class="p-3">

          <strong>{{ row.materia }}</strong>

          

        </td>

        <td class="p-3">
          {{ row.docente }}
        </td>

        <td class="p-3">
          {{ row.grupo }}
        </td>

        <td class="min-w-48 p-3">

          <p class="text-xs text-gray-600">
            Apertura
          </p>

          <p class="font-medium">
            {{ listingDate(row.apertura_evaluacion) }}
          </p>

          <p class="mt-2 text-xs text-gray-600">
            Cierre
          </p>

          <p class="font-medium">
            {{ listingDate(row.cierre_evaluacion) }}
          </p>

        </td>

        @if (
          listingParticipation(
            row,
            savedReport.indicadores_autorizados
          );
          as participation
        ) {

          <td class="whitespace-nowrap p-3">

            <strong>
              {{ participation.completed }}
              de
              {{ participation.total }}
            </strong>

            @if (participation.total === 0) {

              <p class="mt-1 text-xs text-gray-600">
                Sin cadetes elegibles
              </p>
            }

          </td>

          <td class="p-3">

            <span
              class="inline-flex rounded-full px-3 py-1 font-semibold"
              [style.backgroundColor]="
                participation.pending > 0
                  ? '#fef3c7'
                  : '#dcfce7'
              "
              [style.color]="
                participation.pending > 0
                  ? '#92400e'
                  : '#166534'
              ">

              {{ participation.pending }}

            </span>

          </td>

          <td class="min-w-32 p-3">

            @if (participation.total > 0) {

              <p class="mb-1 font-semibold">
                {{ participation.percentage }}%
              </p>

              <div
                role="progressbar"
                aria-label="Avance de evaluación"
                [attr.aria-valuenow]="participation.percentage"
                aria-valuemin="0"
                aria-valuemax="100"
                class="h-2 overflow-hidden rounded-full bg-gray-200">

                <div
                  class="h-full rounded-full"
                  [style.width.%]="participation.percentage"
                  [style.backgroundColor]="
                    participation.pending === 0
                      ? '#15803d'
                      : '#2563eb'
                  ">
                </div>

              </div>

            } @else {

              <span class="text-xs text-gray-600">
                No aplica
              </span>

            }

          </td>

        } @else {

          <td class="p-3 text-xs text-gray-600">
            No disponible
          </td>

          <td class="p-3 text-gray-500">
            —
          </td>

          <td class="p-3 text-gray-500">
            —
          </td>

        }

        <td class="min-w-48 p-3">

          @if (
            listingStatus(
              row,
              savedReport.indicadores_autorizados
            );
            as status
          ) {

            <span
              class="inline-flex rounded-lg px-3 py-1 text-xs font-semibold"
              [style.color]="status.color"
              [style.backgroundColor]="status.background">

              {{ status.label }}

            </span>

            <p class="mt-2 text-xs text-gray-600">
              {{ status.detail }}
            </p>

          }

        </td>

        <td class="min-w-48 p-3">
          @if (row.id_horario) {
            <details class="rounded-lg border border-gray-200 p-2">
              <summary class="cursor-pointer font-semibold text-[#611232]">
                Acciones
              </summary>

              <div class="mt-3 flex flex-col items-start gap-2">

                <button type="button"
                  class="siga-workspace-button"
                  [disabled]="institutionalLoading() || assignmentSaving()"
                  (click)="abrirAccionListado(row, 'seguimiento')">
                  Ver seguimiento
                </button>

                @if (row.estado === "PROGRAMADA" &&
                     !(typeof row.evaluados === "number" &&
                       row.evaluados > 0)) {
                  <button type="button"
                    class="siga-workspace-button"
                    [disabled]="institutionalLoading() || assignmentSaving()"
                    (click)="abrirAccionListado(row, 'editar')">
                    Editar / Reprogramar
                  </button>
                }

                @if (row.autorizable === true) {
                  <button type="button"
                    class="siga-workspace-button"
                    [disabled]="institutionalLoading() || assignmentSaving()"
                    (click)="abrirAccionListado(row, 'autorizar')">
                    Gestionar autorización
                  </button>
                }

                @if (row.concluible === true) {
                  <button type="button"
                    class="siga-workspace-button"
                    [disabled]="institutionalLoading() || assignmentSaving()"
                    (click)="abrirAccionListado(row, 'concluir')">
                    Gestionar conclusión
                  </button>
                }

                @if (
                  (row.estado === "PROGRAMADA" ||
                   row.estado === "AUTORIZADA") &&
                  row.evaluados === 0
                ) {
                  <button type="button"
                    class="rounded-lg border border-red-300 px-3 py-2 text-sm font-semibold text-red-800"
                    [disabled]="institutionalLoading() || assignmentSaving()"
                    (click)="abrirAccionListado(row, 'cancelar')">
                    Gestionar cancelación
                  </button>
                }

                <button type="button"
                  class="siga-workspace-button"
                  [disabled]="institutionalLoading() || assignmentSaving()"
                  (click)="loadInstitutionalEvaluations()">
                  Actualizar información
                </button>

                <p class="text-xs text-gray-600">
                  Cada operación se valida en Seguimiento.
                  No se eliminan evaluaciones ni respuestas.
                </p>

              </div>
            </details>
          } @else {
            <span class="text-xs text-gray-600">
              Horario no disponible para gestión.
            </span>
          }
        </td>

      </tr>

    } @empty {

      <tr>
        <td colspan="9" class="p-6 text-center">

          <p class="font-semibold text-gray-700">
            No hay evaluaciones registradas.
          </p>

          <p class="mt-1 text-sm text-gray-600">
            Las evaluaciones guardadas aparecerán aquí.
          </p>

        </td>
      </tr>

    }

  </tbody>

</table>
      </div>

    }
  }

</section>

}


      @if (result(); as data) {
        <section class="space-y-5" data-testid="evaluacion-preparacion-resultado">
          <div class="rounded-2xl border border-gray-200 bg-white p-5">
            <p class="text-sm text-gray-600">
              Horario versión {{ data.version }} |
              Estado: <strong>{{ data.estado_horario }}</strong>
            </p>
          </div>

          <app-evaluation-indicators
  title="Preparación del horario"
  [items]="[
    { label: 'Materias', value: data.resumen.materias, tone: 'neutral' },
    { label: 'Cadetes del grupo', value: data.resumen.cadetes_grupo, tone: 'neutral' },
    { label: 'Formadores', value: data.resumen.formadores_registrados, tone: 'info' },
    { label: 'Materias pendientes', value: data.resumen.materias_pendientes, tone: 'warning' }
  ]"
/>

          <details data-siga-eva-identity="true" class="rounded-xl border border-gray-200">
    <summary class="cursor-pointer p-3 font-semibold text-[#611232]">
      Confirmar identidad (crear, editar, autorizar, concluir o cancelar)
    </summary>

    <div class="space-y-3 border-t p-3">
      <label class="block text-sm">
        Contraseña institucional

        <input
          #reauthPassword
          type="password"
          autocomplete="current-password"
          class="mt-1 block w-full rounded-lg border p-2"
        />
      </label>

      <button
        type="button"
        [disabled]="reauthLoading()"
        (click)="reauthenticate(reauthPassword)"
        class="siga-workspace-button">
    @if (creationFlow() === "identity") {
      {{ reauthLoading()
        ? "Confirmando identidad..."
        : "Confirmar identidad y registrar evaluación" }}
    } @else {
        {{ reauthLoading()
          ? "Verificando..."
          : "Confirmar identidad" }}
      
    }
</button>

      @if (reauthMessage()) {
        <p role="status" class="text-sm">
          {{ reauthMessage() }}
        </p>
      }
    </div>
  
@if (pendingAdministration()) {

  <div class="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-3">

    <p class="text-sm text-amber-900">
      Confirma tu identidad para ejecutar la operación
      administrativa seleccionada.
    </p>

    <button
      type="button"
      class="mt-2 rounded-lg border bg-white px-3 py-2 text-sm"
      (click)="cancelPendingAdministration()">
      Cancelar operación
    </button>

  </div>

}
</details>

<section class="space-y-5 rounded-2xl border bg-white p-5" data-siga-eva-view="crear" [attr.inert]="creationFlow() === 'identity' ? '' : null" [style.display]="evaluationView() === 'crear' ? null : 'none'">
  <!-- SIGA_EVA_UNIFICADA_R01 -->

  <header>
    <h2
      id="siga-evaluation-assignments"
      class="text-xl font-bold text-[#611232]">
      Crear evaluación docente
    </h2>

    <p class="mt-2 text-sm text-gray-600">
      Vincula una materia del horario seleccionado con el
      docente o instructor que la imparte.
      El grupo se obtiene automáticamente del horario.
    </p>
  </header>

  

  @if (assignmentError()) {
    <p
  role="alert"
  class="rounded-lg border p-3 text-sm"
  [class.border-amber-300]="creationFlow() === 'invalid'"
  [class.bg-amber-50]="creationFlow() === 'invalid'"
  [class.text-amber-900]="creationFlow() === 'invalid'"
  [class.border-red-200]="creationFlow() !== 'invalid'"
  [class.bg-red-50]="creationFlow() !== 'invalid'"
  [class.text-red-800]="creationFlow() !== 'invalid'">
  {{ assignmentError() }}
</p>
  }

  

  @if (optionsLoading()) {
    <p role="status">
      Consultando materias y formadores...
    </p>
  } @else if (optionsError()) {
    <p role="alert" class="text-sm text-red-800">
      {{ optionsError() }}
    </p>
  } @else if (data.estado_horario !== "VIGENTE") {
    <p class="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm">
      Este horario no está vigente. Puedes consultar
      sus evaluaciones registradas, pero no crear nuevas.
    </p>
  } @else if (assignmentOptions(); as options) {

    @if (options.formadores_total > options.formadores.length) {
      <p role="status" class="rounded-lg bg-amber-50 p-3 text-sm">
        El listado disponible contiene
        {{ options.formadores.length }} de
        {{ options.formadores_total }} formadores.
      </p>
    }

    @if (options.formadores.length === 0 || data.materias.length === 0) {
      <p class="rounded-lg bg-amber-50 p-3 text-sm">
        Se requiere al menos una materia y un formador activo.
      </p>
    } @else {

      <!-- SIGA_EVA_MASIVA_R01 -->
      <div
        class="siga-filter-row"
        role="group"
        aria-label="Modalidad de creación">

        <button
          type="button"
          class="siga-workspace-button"
          [disabled]="assignmentSaving()"
          [attr.aria-pressed]="creationMode() === 'individual'"
          (click)="creationMode.set('individual')">
          Creación individual
        </button>

        <button
          type="button"
          class="siga-workspace-button"
          [disabled]="assignmentSaving()"
          [attr.aria-pressed]="creationMode() === 'massive'"
          (click)="creationMode.set('massive')">
          Creación masiva por grupo
        </button>
      </div>

      @if (creationMode() === "individual") {
      <section class="space-y-3">
        <h3 class="font-bold text-[#611232]">
          1. Materia y docente
        </h3>

        <div class="siga-selection-grid">
          <label>
            <span>Materia del horario</span>

            <select
              #subjectSelect
              [value]="creatorSubject()"
              [disabled]="assignmentSaving()"
              (change)="chooseCreationSubject(subjectSelect.value)">
              <option value="">Seleccionar materia</option>

              @for (subject of data.materias; track subject.id_materia_horario) {
                <option
                  [value]="subject.id_materia_horario"
                  [selected]="creatorSubject() === subject.id_materia_horario">
                  {{ subject.codigo ? subject.codigo + " — " : "" }}
                  {{ subject.nombre }}
                </option>
              }
            </select>
          </label>

          <label>
            <span>Docente o instructor</span>

            <select
              #trainerSelect
              [disabled]="assignmentSaving()">
              <option value="">Seleccionar formador</option>

              @for (trainer of options.formadores; track trainer.id_formador) {
                <option [value]="trainer.id_formador">
                  {{ trainer.nombre }}
                </option>
              }
            </select>
          </label>

          <label>
            <span>Tipo de actividad</span>

            <select
              #typeSelect
              [value]="creatorType()"
              [disabled]="
                !creatorSubject() ||
                assignmentSaving() ||
                !!existingActivityFor(creatorSubject())
              "
              (change)="creatorType.set(typeSelect.value)">
              <option value="">Seleccionar tipo</option>
              <option value="MATERIA">Materia</option>
              <option value="PRACTICA">Práctica</option>
            </select>
          </label>

          <label>
            <span>Función desempeñada</span>

            <select
              #roleSelect
              [disabled]="assignmentSaving()">
              <option value="">Seleccionar función</option>
              <option value="DOCENTE">Docente</option>
              <option value="INSTRUCTOR">Instructor</option>
              <option value="AMBAS">Docente e instructor</option>
            </select>
          </label>
        </div>

        @if (creatorSubject()) {
          <p class="text-sm text-gray-600">
            @if (existingActivityFor(creatorSubject())) {
              Se reutilizará la actividad académica registrada.
            } @else {
              SIGA registrará internamente la actividad académica
              al crear la evaluación.
            }
          </p>
        }
      </section>

      <section class="space-y-3 border-t pt-4">
        <h3 class="font-bold text-[#611232]">
          2. Periodo de impartición
        </h3>

        <p class="text-sm text-gray-600">
          Indica cuándo impartió o impartirá la materia el formador.
          Las fechas deben corresponder al horario seleccionado.
        </p>

        <div class="siga-selection-grid">
          <label>
            <span>Inicio de la materia</span>
            <input
              #startInput
              type="datetime-local"
              class="w-full rounded-lg border p-2"
              [disabled]="assignmentSaving()"
            />
          </label>

          <label>
            <span>Finalización de la materia</span>
            <input
              #endInput
              type="datetime-local"
              class="w-full rounded-lg border p-2"
              [disabled]="assignmentSaving()"
            />
          </label>
        </div>
      </section>

      <section class="space-y-3 border-t pt-4">
        <h3 class="font-bold text-[#611232]">
          3. Periodo de evaluación
        </h3>

        <p class="text-sm text-gray-600">
          Define el plazo para responder el cuestionario.
          La apertura no puede ser anterior a la conclusión
          de la materia.
        </p>

        <div class="siga-selection-grid">
          <label>
            <span>Apertura del cuestionario</span>
            <input
              #openInput
              type="datetime-local"
              class="w-full rounded-lg border p-2"
              [disabled]="assignmentSaving()"
            />
          </label>

          <label>
            <span>Cierre del cuestionario</span>
            <input
              #closeInput
              type="datetime-local"
              class="w-full rounded-lg border p-2"
              [disabled]="assignmentSaving()"
            />
          </label>
        </div>
      </section>

      <section class="space-y-2 rounded-xl border bg-gray-50 p-4">
        <h3 class="font-bold text-[#611232]">
          Cuestionario institucional
        </h3>

        <p class="text-sm">
          21 preguntas. Escala de valoración de 1 a 5.
        </p>

        <p class="text-sm">
          Cadetes incorporados al grupo:
          <strong>{{ data.resumen.cadetes_grupo }}</strong>
        </p>

        <p class="text-xs text-gray-600">
          La elegibilidad definitiva se determina mediante
          las reglas institucionales del servidor.
        </p>
      </section>

      <button
        type="button"
        [disabled]="
          assignmentSaving() ||
          loading() ||
          optionsLoading() ||
          !creatorSubject() ||
          !creatorType()
        "
        (click)="registrarAsignacion(
          creatorSubject(),
          trainerSelect.value,
          roleSelect.value,
          startInput.value,
          endInput.value,
          openInput.value,
          closeInput.value
        )"
        class="rounded-xl bg-[#611232] px-5 py-3 font-semibold text-white disabled:opacity-50">
        {{ assignmentSaving()
          ? "Creando evaluación..."
          : "Crear evaluación" }}
      </button>

      <p class="text-sm text-gray-600">
        La nueva evaluación quedará programada.
        Su autorización y la confirmación de conclusión
        se gestionarán desde Seguimiento.
      </p>

      } @else {

        <section class="space-y-4">

          <header>
            <h3 class="text-lg font-bold text-[#611232]">
              Evaluaciones del grupo
            </h3>

            <p class="mt-1 text-sm text-gray-600">
              Selecciona las materias que deseas evaluar.
              Asigna el docente y la función que desempeñó.
            </p>
          </header>

          <app-evaluation-indicators
            title="Preparación del lote"
            [items]="[
              {
                label: 'Materias del horario',
                value: data.materias.length,
                tone: 'neutral'
              },
              {
                label: 'Seleccionadas',
                value: batchSelectedCount(),
                tone: 'info'
              },
              {
                label: 'Cadetes del grupo',
                value: data.resumen.cadetes_grupo,
                tone: 'neutral'
              }
            ]"
          />

          <fieldset
            class="space-y-4 rounded-xl border bg-gray-50 p-4"
            [disabled]="assignmentSaving()">

            <legend class="px-2 font-semibold text-[#611232]">
              Periodos comunes
            </legend>

            <p class="text-sm text-gray-600">
              Estas fechas se aplicarán a las materias que no
              tengan un periodo particular.
            </p>

            <div class="siga-selection-grid">
              <label>
                <span>Inicio de impartición</span>
                <input
                  #batchStart
                  type="datetime-local"
                  class="w-full rounded-lg border bg-white p-2"
                />
              </label>

              <label>
                <span>Fin de impartición</span>
                <input
                  #batchEnd
                  type="datetime-local"
                  class="w-full rounded-lg border bg-white p-2"
                />
              </label>

              <label>
                <span>Apertura de evaluación</span>
                <input
                  #batchOpen
                  type="datetime-local"
                  class="w-full rounded-lg border bg-white p-2"
                />
              </label>

              <label>
                <span>Cierre de evaluación</span>
                <input
                  #batchClose
                  type="datetime-local"
                  class="w-full rounded-lg border bg-white p-2"
                />
              </label>
            </div>
          </fieldset>

          <div class="space-y-3">
            @for (
              subject of data.materias;
              track subject.id_materia_horario
            ) {

              @if (
                batchRow(subject.id_materia_horario);
                as draft
              ) {

                <article
                  class="space-y-3 rounded-xl border bg-white p-4">

                  <div class="flex flex-wrap items-center justify-between gap-2">
                    <label class="flex items-center gap-3">
                      <input
                        #selected
                        type="checkbox"
                        [checked]="draft.selected"
                        [disabled]="assignmentSaving()"
                        (change)="updateBatchRow(
                          subject.id_materia_horario,
                          { selected: selected.checked }
                        )"
                      />

                      <span class="font-bold text-[#611232]">
                        {{ subject.nombre }}
                      </span>
                    </label>

                    <span class="text-xs text-gray-600">
                      Asignaciones existentes:
                      {{ subject.asignaciones_grupo }}
                    </span>
                  </div>

                  @if (draft.selected) {

                    <fieldset
                      class="space-y-3"
                      [disabled]="assignmentSaving()">

                      <div class="siga-selection-grid">
                        <label>
                          <span>Docente o instructor</span>

                          <select
                            #trainer
                            [value]="draft.trainer"
                            (change)="updateBatchRow(
                              subject.id_materia_horario,
                              { trainer: trainer.value }
                            )">
                            <option value="">
                              Seleccionar formador
                            </option>

                            @for (
                              item of options.formadores;
                              track item.id_formador
                            ) {
                              <option [value]="item.id_formador">
                                {{ item.nombre }}
                              </option>
                            }
                          </select>
                        </label>

                        <label>
                          <span>Función</span>

                          <select
                            #role
                            [value]="draft.role"
                            (change)="updateBatchRow(
                              subject.id_materia_horario,
                              { role: role.value }
                            )">
                            <option value="">
                              Seleccionar función
                            </option>

                            <option value="DOCENTE">
                              Docente
                            </option>

                            <option value="INSTRUCTOR">
                              Instructor
                            </option>

                            <option value="AMBAS">
                              Docente e instructor
                            </option>
                          </select>
                        </label>

                        @if (
                          existingActivityFor(
                            subject.id_materia_horario
                          ); as activity
                        ) {
                          <div class="text-sm">
                            <span class="font-semibold">
                              Tipo de actividad
                            </span>

                            <p>
                              {{ activity.tipo === "PRACTICA"
                                ? "Práctica"
                                : "Materia" }}
                            </p>

                            <p class="text-xs text-gray-600">
                              Registro institucional existente.
                            </p>
                          </div>
                        } @else {
                          <label>
                            <span>Tipo de actividad</span>

                            <select
                              #activityType
                              [value]="draft.type"
                              (change)="updateBatchRow(
                                subject.id_materia_horario,
                                { type: activityType.value }
                              )">
                              <option value="">
                                Seleccionar tipo
                              </option>

                              <option value="MATERIA">
                                Materia
                              </option>

                              <option value="PRACTICA">
                                Práctica
                              </option>
                            </select>
                          </label>
                        }
                      </div>

                      <details class="rounded-lg border p-3">
                        <summary class="cursor-pointer text-sm font-semibold">
                          Ajustar fechas de esta materia
                        </summary>

                        <p class="my-2 text-xs text-gray-600">
                          Los campos vacíos conservarán las
                          fechas comunes del lote.
                        </p>

                        <div class="siga-selection-grid">

                          <label>
                            <span>Inicio particular</span>
                            <input
                              #start
                              type="datetime-local"
                              [value]="draft.start"
                              (input)="updateBatchRow(
                                subject.id_materia_horario,
                                { start: start.value }
                              )"
                              class="w-full rounded-lg border p-2"
                            />
                          </label>

                          <label>
                            <span>Fin particular</span>
                            <input
                              #end
                              type="datetime-local"
                              [value]="draft.end"
                              (input)="updateBatchRow(
                                subject.id_materia_horario,
                                { end: end.value }
                              )"
                              class="w-full rounded-lg border p-2"
                            />
                          </label>

                          <label>
                            <span>Apertura particular</span>
                            <input
                              #open
                              type="datetime-local"
                              [value]="draft.open"
                              (input)="updateBatchRow(
                                subject.id_materia_horario,
                                { open: open.value }
                              )"
                              class="w-full rounded-lg border p-2"
                            />
                          </label>

                          <label>
                            <span>Cierre particular</span>
                            <input
                              #close
                              type="datetime-local"
                              [value]="draft.close"
                              (input)="updateBatchRow(
                                subject.id_materia_horario,
                                { close: close.value }
                              )"
                              class="w-full rounded-lg border p-2"
                            />
                          </label>

                        </div>
                      </details>

                    </fieldset>
                  }

                </article>
              }
            }
          </div>

          <div class="rounded-xl border bg-gray-50 p-4">
            <p class="font-semibold text-[#611232]">
              Confirmación de creación
            </p>

            <p class="mt-2 text-sm">
              Se registrarán las asignaciones seleccionadas
              para el grupo del horario vigente.
            </p>

            <p class="mt-1 text-xs text-gray-600">
              Se reutilizarán los registros compatibles existentes.
              Si alguna asignación incumple los requisitos,
              el lote completo será rechazado.
              La creación no abre automáticamente los cuestionarios.
            </p>

            <button
              type="button"
              [disabled]="
                assignmentSaving() ||
                loading() ||
                optionsLoading() ||
                batchSelectedCount() === 0
              "
              (click)="createEvaluationBatch(
                batchStart.value,
                batchEnd.value,
                batchOpen.value,
                batchClose.value
              )"
              class="mt-4 rounded-xl bg-[#611232] px-5 py-3 font-semibold text-white disabled:opacity-50">
              {{ assignmentSaving()
                ? "Registrando evaluaciones..."
                : "Crear evaluaciones seleccionadas (" +
                  batchSelectedCount() + ")" }}
            </button>

          </div>
        </section>
      }
    }
  }

  
</section>
        </section>
      }
          @if (assignmentOptions(); as report) {
        @if (
          report.id_horario === idHorario().trim() &&
          result()?.id_horario === report.id_horario
        ) {
          <section class="space-y-4 rounded-2xl border bg-white p-5" data-siga-eva-view="seguimiento" [style.display]="evaluationView() === 'seguimiento' ? null : 'none'">
            <h2 class="text-xl font-bold text-[#611232]" id="siga-evaluation-administration">
              Seguimiento de evaluaciones
            </h2>
@if (pendingAdministration()) {

  <p role="status"
    class="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
    Pendiente de confirmar identidad.
  </p>

} @else if (assignmentSaving()) {

  <p role="status"
    class="rounded-lg border border-blue-200 bg-blue-50 p-3 text-sm text-blue-900">
    Procesando y verificando operación institucional.
  </p>

}

<p class="mt-2 text-sm text-gray-600">
  Autoriza antes de la apertura de la evaluación.
  Confirma la conclusión después de terminar la impartición.
  Una vez cumplidos estos requisitos, los cadetes elegibles
  podrán responder durante el periodo establecido.
</p>

<p class="text-xs text-gray-600">
  La situación mostrada es informativa.
  Los permisos, fechas y requisitos definitivos
  son comprobados por el servidor.
</p>

            @if (administrationMessage()) {
              <p role="status" class="text-green-800">
                {{ administrationMessage() }}
              </p>
            }

            @if (administrationError()) {
              <p role="alert" class="text-red-800">
                {{ administrationError() }}
              </p>
            }

            @if (summarizeAssignments(report); as summary) {
  <app-evaluation-indicators
    title="Estado de las asignaciones"
    [items]="[
      { label: 'Asignaciones', value: summary.total, tone: 'neutral' },
      { label: 'Programadas', value: summary.programmed, tone: 'warning' },
      { label: 'Autorizadas', value: summary.authorized, tone: 'info' },
      { label: 'Conclusiones confirmadas', value: summary.completed, tone: 'success' }
    ]"
  />

  @if (report.indicadores_autorizados) {
    <app-evaluation-indicators
      title="Participaciones en asignaciones autorizadas"
      [items]="[
        { label: 'Participaciones esperadas', value: summary.participation.total, tone: 'neutral' },
        { label: 'Evaluaciones realizadas', value: summary.participation.completed, tone: 'success' },
        { label: 'Evaluaciones faltantes', value: summary.participation.pending, tone: 'warning' }
      ]"
      [total]="summary.participation.total"
      [completed]="summary.participation.completed"
      progressLabel="Participación del horario"
    />

    <p class="text-xs text-gray-600">
      Cada participación corresponde a una asignación.
      No representa un conteo de personas únicas.
    </p>
  }

  <section class="siga-pending-panel">
    <h3 class="font-bold text-[#611232]">
      Centro de pendientes del horario
    </h3>

    <div class="siga-filter-row">
      <button
        type="button"
        class="siga-workspace-button"
        [attr.aria-pressed]="managementFilter() === 'all'"
        (click)="managementFilter.set('all')">
        Todas ({{ summary.total }})
      </button>

      <button
        type="button"
        class="siga-workspace-button"
        [attr.aria-pressed]="managementFilter() === 'authorize'"
        (click)="managementFilter.set('authorize')">
        Por autorizar ({{ summary.toAuthorize }})
      </button>

      <button
        type="button"
        class="siga-workspace-button"
        [attr.aria-pressed]="managementFilter() === 'complete'"
        (click)="managementFilter.set('complete')">
        Por concluir ({{ summary.toComplete }})
      </button>

      @if (report.indicadores_autorizados) {
        <button
          type="button"
          class="siga-workspace-button"
          [attr.aria-pressed]="managementFilter() === 'pending'"
          (click)="managementFilter.set('pending')">
          Con evaluaciones faltantes ({{ summary.withPending }})
        </button>
      }
    </div>

    <p class="text-xs text-gray-600">
      Los pendientes de autorización y conclusión corresponden
      a operaciones actualmente habilitadas por el servidor.
    </p>
  </section>
}

<section class="space-y-3 rounded-xl border bg-white p-4">

  <label class="block">
    <span class="block font-semibold text-[#611232]">
      Buscar evaluaciones
    </span>

    <input
      #evaluationSearchInput
      type="search"
      [value]="evaluationSearch()"
      (input)="evaluationSearch.set(evaluationSearchInput.value)"
      placeholder="Docente, materia o grupo"
      class="mt-2 w-full rounded-lg border border-gray-300 p-3 text-sm"
    />
  </label>

  <div class="flex flex-wrap items-center justify-between gap-2">
    <p class="text-sm text-gray-600" aria-live="polite">
      Mostrando
      <strong>{{ visibleAssignments(report).length }}</strong>
      de
      <strong>{{ report.asignaciones.length }}</strong>
      asignaciones del horario.
    </p>

    @if (evaluationSearch() || managementFilter() !== "all") {
      <button
        type="button"
        class="siga-workspace-button"
        (click)="clearEvaluationFilters()">
        Limpiar filtros
      </button>
    }
  </div>

  @if (report.indicadores_autorizados) {

    <div class="space-y-2 border-t pt-3">
      <p class="text-sm font-semibold text-[#611232]">
        Mostrar cadetes
      </p>

      <div
        class="siga-filter-row"
        role="group"
        aria-label="Filtrar participación de cadetes">

        <button
          type="button"
          class="siga-workspace-button"
          [attr.aria-pressed]="participantFilter() === 'all'"
          (click)="participantFilter.set('all')">
          Todos
        </button>

        <button
          type="button"
          class="siga-workspace-button"
          [attr.aria-pressed]="participantFilter() === 'evaluated'"
          (click)="participantFilter.set('evaluated')">
          Ya evaluaron
        </button>

        <button
          type="button"
          class="siga-workspace-button"
          [attr.aria-pressed]="participantFilter() === 'pending'"
          (click)="participantFilter.set('pending')">
          Faltan por evaluar
        </button>

      </div>

      <p class="text-xs text-gray-600">
        Este filtro modifica únicamente la lista de cadetes.
        Los indicadores mantienen sus valores totales.
      </p>
    </div>
  }

</section>

@for (row of visibleAssignments(report); track row.id_asignacion) {
              <article class="space-y-3 rounded-xl border p-4">
                <h3 class="font-semibold text-[#611232]">
                  {{ row.materia }} | {{ row.grupo }}
                </h3>

                <p>{{ row.docente }} — {{ row.funciones }}</p>

                @if (puedePrepararEdicion(row)) {
                  <button type="button"
                    class="siga-workspace-button"
                    [disabled]="assignmentSaving() || reauthLoading()"
                    (click)="alternarEdicion(row)">
                    {{ editingAssignmentId() === row.id_asignacion
                       ? "Cerrar edición" : "Editar evaluación" }}
                  </button>
                }

                @if (editingAssignmentId() === row.id_asignacion && puedePrepararEdicion(row)) {
                  <section class="space-y-3 rounded-xl border border-[#611232] bg-gray-50 p-4">
                    <h4 class="font-bold text-[#611232]">
                      Editar evaluación programada
                    </h4>
                    <p class="text-sm text-gray-700">
                      {{ row.materia }} — {{ row.grupo }}.
                      Los cambios requieren autorización institucional.
                    </p>

                    <div class="grid gap-3 md:grid-cols-2">
                      <label class="text-sm">
                        Docente o instructor
                        <select #editTrainer
                          class="mt-1 w-full rounded-lg border p-2"
                          [disabled]="assignmentSaving()">
                          @for (t of assignmentOptions()?.formadores ?? []; track t.id_formador) {
                            <option [value]="t.id_formador"
                              [selected]="t.id_formador === row.id_formador">
                              {{ t.nombre }}
                            </option>
                          }
                        </select>
                      </label>

                      <label class="text-sm">
                        Función desempeñada
                        <select #editRole
                          class="mt-1 w-full rounded-lg border p-2"
                          [disabled]="assignmentSaving()">
                          <option value="DOCENTE"
                            [selected]="row.funciones === 'DOCENTE'">Docente</option>
                          <option value="INSTRUCTOR"
                            [selected]="row.funciones === 'INSTRUCTOR'">Instructor</option>
                          <option value="AMBAS"
                            [selected]="row.funciones === 'AMBAS'">Ambas</option>
                        </select>
                      </label>

                      <label class="text-sm">
                        Inicio de actividad
                        <input #editStart type="datetime-local"
                          class="mt-1 w-full rounded-lg border p-2"
                          [value]="fechaLocalEdicion(row.inicio_actividad)"
                          [disabled]="assignmentSaving()" />
                      </label>

                      <label class="text-sm">
                        Fin de actividad
                        <input #editEnd type="datetime-local"
                          class="mt-1 w-full rounded-lg border p-2"
                          [value]="fechaLocalEdicion(row.fin_actividad)"
                          [disabled]="assignmentSaving()" />
                      </label>

                      <label class="text-sm">
                        Apertura de evaluación
                        <input #editOpen type="datetime-local"
                          class="mt-1 w-full rounded-lg border p-2"
                          [value]="fechaLocalEdicion(row.apertura_evaluacion)"
                          [disabled]="assignmentSaving()" />
                      </label>

                      <label class="text-sm">
                        Cierre de evaluación
                        <input #editClose type="datetime-local"
                          class="mt-1 w-full rounded-lg border p-2"
                          [value]="fechaLocalEdicion(row.cierre_evaluacion)"
                          [disabled]="assignmentSaving()" />
                      </label>
                    </div>

                    <label class="block text-sm">
                      Motivo institucional
                      <textarea #editReason rows="2"
                        minlength="3" maxlength="1000"
                        class="mt-1 w-full rounded-lg border p-2"
                        [disabled]="assignmentSaving()"
                        placeholder="Motivo documentado del cambio"></textarea>
                    </label>

                    <button type="button"
                      class="rounded-lg bg-[#611232] px-4 py-2 font-semibold text-white disabled:opacity-50"
                      [disabled]="assignmentSaving() || reauthLoading()"
                      (click)="solicitarEdicion(
                        row, editTrainer.value, editRole.value,
                        editStart.value, editEnd.value,
                        editOpen.value, editClose.value,
                        editReason.value
                      )">
                      Revisar cambios y confirmar identidad
                    </button>
                  </section>
                }

                <p class="text-sm">
                  Estado: {{ evaluationPhase(row) }} |
                  Conclusión:
                  {{ row.concluida ? "Confirmada" : "Pendiente" }}
                </p>

                @if (
                  row.estado === "PROGRAMADA" &&
                  evaluationPhase(row) ===
                    "Programada · plazo de autorización vencido"
                ) {
                  <p
                    class="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900"
                    role="status"
                    data-testid="evaluation-expired-authorization">
                    El plazo de autorización ya venció. Esta asignación
                    no puede autorizarse con las fechas actuales.
                    Solicita la revisión administrativa y, cuando
                    corresponda, su cancelación institucional.
                    Después podrá registrarse una nueva asignación
                    con fechas válidas y las autorizaciones requeridas.
                    No se modifica el registro histórico.
                  </p>
                }

                <p class="text-sm">
                  Apertura: {{ formatEvaluationDate(row.apertura_evaluacion) }}
                  |
                  Cierre: {{ formatEvaluationDate(row.cierre_evaluacion) }}
                </p>

                @if (report.indicadores_autorizados) {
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

                  <details class="rounded-lg border p-3">
                    <summary class="cursor-pointer font-semibold">
                      Participación de cadetes
                    </summary>

                    @for (
                      cadet of visibleEvaluationParticipants(row.participantes);
                      track cadet.id_participante
                    ) {
                      <div class="flex justify-between gap-3 border-b py-2 text-sm">
                        <span>{{ cadet.nombre }}</span>
                        <span>
                          {{ cadet.evaluado ? "Evaluó" : "Pendiente" }}
                        </span>
                      </div>
                    } @empty {
                      <p class="mt-2 text-sm">Sin cadetes habilitados.</p>
                    }
                  </details>
                }

                <div class="flex flex-wrap gap-3">
                  @if (row.autorizable) {
                    <button
                      type="button"
                      [disabled]="assignmentSaving() || loading()"
                      (click)="gestionarAsignacion(row, 'autorizar')"
                      class="rounded-lg bg-[#611232] px-4 py-2 text-white"
                    >
                      Autorizar evaluación
                    </button>
                  }

                  @if (row.concluible) {
                    <input
                      #reference
                      maxlength="120"
                      aria-label="Referencia documental"
                      placeholder="Referencia documental"
                      class="rounded-lg border p-2"
                    />

                    <button
                      type="button"
                      [disabled]="assignmentSaving() || loading()"
                      (click)="gestionarAsignacion(
                        row, 'concluir', reference.value
                      )"
                      class="rounded-lg bg-[#611232] px-4 py-2 text-white"
                    >
                      Confirmar conclusión
                    </button>
                  }
                </div>
              </article>
            } @empty {
              <p class="rounded-lg bg-gray-50 p-4">
                No existen asignaciones que coincidan con la selección actual.
              </p>
            }
          </section>

          @if (report.indicadores_autorizados) {
            
          }
        }
      }
    </main>
  `,
})
export class AcademicTeacherEvaluationReadinessPageComponent {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);

  readonly idHorario = signal(
    this.route.snapshot.queryParamMap.get("id_horario") ?? "",
  );
  readonly loading = signal(false);
  readonly error = signal("");
  readonly result = signal<ReadinessData | null>(null);
  readonly reauthLoading = signal(false);
  readonly reauthMessage = signal("");
  readonly assignmentOptions = signal<AssignmentOptions | null>(null);
  readonly optionsLoading = signal(false);
  readonly optionsError = signal("");
  readonly assignmentSaving = signal(false);
  readonly assignmentError = signal("");
  readonly assignmentMessage = signal("");

  constructor() {
    this.startParticipationRefresh();
    effect(() => {

      const view = this.evaluationView();
      const saving = this.assignmentSaving();
      const reauth = this.reauthLoading();
      const identity = this.creationFlow() === "identity";

      if (
        (view === "listado" || view === "resultados") &&
        !saving &&
        !reauth &&
        !identity
      ) {
        untracked(() => {
          this.loadInstitutionalEvaluations();
        });
      }
    });


    if (this.idHorario().trim()) {
      this.consultar();
    }
  }

  selectEvaluationSchedule(id: string): void {

    if (this.creationFlow() === "identity") return;
    if (
      this.loading() ||
      this.optionsLoading() ||
      this.assignmentSaving() ||
      this.reauthLoading()
    ) return;

    this.managementFilter.set("all");
    this.creatorSubject.set("");
    this.creatorType.set("");
    this.batchDrafts.set({});
    if (this.evaluationView() !== "listado") {
      this.evaluationView.set("crear");
    }
    this.clearEvaluationFilters();
    this.assignmentMessage.set("");
    this.creationFlow.set("idle");
    this.creationNotice.set("");
    this.pendingIndividualEvaluation = null;
    this.idHorario.set(id);
    this.result.set(null);
    this.assignmentOptions.set(null);

    this.error.set("");
    this.optionsError.set("");
    this.assignmentError.set("");
    this.administrationError.set("");
    this.administrationMessage.set("");

    if (id) {
      this.consultar();
    }
  }

  consultar(): void {
    if (this.optionsLoading()) return;


    if (
      this.creationFlow() === "identity" ||
      this.creationFlow() === "saving" ||
      this.creationFlow() === "listing"
    ) return;
    const id = this.idHorario().trim();

    if (
      !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(id)
    ) {
      this.error.set("Selecciona un horario académico registrado.");
      this.result.set(null);
      return;
    }

    if (this.loading()) {
      return;
    }

    this.loading.set(true);
    this.error.set("");
    this.result.set(null);
    this.assignmentOptions.set(null);
    this.optionsError.set("");

    this.http
      .get<{ data: ReadinessData }>(
        "/api/academico/evaluacion-docente/preparacion",
        { params: { id_horario: id } },
      )
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          this.result.set(response.data);
          this.loading.set(false);
          this.loadAssignmentOptions(id);
        },
        error: (response: HttpErrorResponse) => {
          const message = response.error?.message;

          this.error.set(
            typeof message === "string"
              ? message
              : "No fue posible consultar la preparación del horario.",
          );

          this.loading.set(false);
        },
      });
  }

  // SIGA_EVA_PARTICIPACION_R04_I05

  // SIGA_EVA_INSTITUCIONAL_O10_I03

  readonly institutionalReport = signal<
    Pick<
      AssignmentOptions,
      "asignaciones" | "indicadores_autorizados" | "ranking"
    > | null
  >(null);

  readonly institutionalLoading = signal(false);
  readonly institutionalError = signal("");

  readonly institutionalFilterFields = [
    { key: "materia", label: "Materia" },
    { key: "docente", label: "Docente o instructor" },
    { key: "grupo", label: "Grupo" },
    { key: "estado", label: "Estado de registro" },
  ] as const;

  // EVA-FINAL-02: selección por identidad, no por coincidencia de nombre.
  readonly selectedTrainerContext = signal(
    this.route.snapshot.queryParamMap.get("id_formador") ?? "",
  );

  readonly institutionalFilters = signal({
    materia: "",
    docente: "",
    grupo: "",
    estado: "",
  });

  private institutionalFilterValue(
    row: AssignmentOptions["asignaciones"][number],
    key: "materia" | "docente" | "grupo" | "estado",
  ): string {
    return String(row[key] ?? "").trim();
  }

  institutionalFilterOptions(
    key: "materia" | "docente" | "grupo" | "estado",
  ): string[] {

    const rows = this.institutionalReport()?.asignaciones ?? [];

    return Array.from(
      new Set(
        rows
          .map(row => this.institutionalFilterValue(row, key))
          .filter(value => value !== "")
      )
    ).sort((a, b) => a.localeCompare(b, "es-MX"));
  }

  setInstitutionalFilter(
    key: "materia" | "docente" | "grupo" | "estado",
    value: string,
  ): void {

    this.institutionalFilters.update(
      current => ({ ...current, [key]: value })
    );
  }

  clearInstitutionalFilters(): void {

    this.selectedTrainerContext.set("");
    this.institutionalFilters.set({
      materia: "",
      docente: "",
      grupo: "",
      estado: "",
    });
  }

  // SIGA-C1 | GEST-EVA-ACC-01
  // Seleccion exacta del registro del concentrado.
  readonly listingTargetId = signal("");

  abrirAccionListado(
    row: AdministrativeAssignment,
    accion: "seguimiento" | "editar" |
      "autorizar" | "concluir" | "cancelar"
  ): void {
    if (
      !row.id_horario ||
      this.institutionalLoading() ||
      this.assignmentSaving() ||
      this.loading() ||
      this.optionsLoading() ||
      this.reauthLoading() ||
      this.pendingAdministration() ||
      this.creationFlow() !== "idle"
    ) return;

    const horario = row.id_horario;
    const idAsignacion = row.id_asignacion;

    this.selectEvaluationSchedule(horario);

    if (this.idHorario() !== horario) return;

    this.evaluationView.set("seguimiento");
    this.listingTargetId.set(idAsignacion);
    this.editingAssignmentId.set(
      accion === "editar" ? idAsignacion : ""
    );

    this.administrationError.set("");
    this.administrationMessage.set(
      accion === "editar"
        ? "Revisa la edición y confirma tu identidad."
        : accion === "autorizar"
          ? "Utiliza Autorizar si el servidor habilita la operación."
          : accion === "concluir"
            ? "Utiliza Concluir con referencia documental válida."
            : accion === "cancelar"
              ? "Utiliza Cancelar y registra el motivo institucional."
              : "Consulta el avance de esta evaluación."
    );
  }

  readonly filteredInstitutionalAssignments = computed(() => {

    const rows = this.institutionalReport()?.asignaciones ?? [];
    const filters = this.institutionalFilters();

    return rows.filter(row =>
      (!this.selectedTrainerContext() ||
        row.id_formador === this.selectedTrainerContext()) &&
      this.institutionalFilterFields.every(field =>
        !filters[field.key] ||
        this.institutionalFilterValue(row, field.key) ===
          filters[field.key]
      )
    );
  });

  loadInstitutionalEvaluations(): void {

    if (
      this.institutionalLoading() ||
      this.assignmentSaving() ||
      this.reauthLoading() ||
      this.pendingAdministration() ||
      this.creationFlow() === "identity"
    ) return;

    this.institutionalLoading.set(true);
    this.institutionalError.set("");

    this.http.get<{
      data: Pick<
        AssignmentOptions,
        "asignaciones" | "indicadores_autorizados" | "ranking"
      >
    }>(
      "/api/academico/evaluacion-docente/concentrado"
    )
    .pipe(takeUntilDestroyed(this.destroyRef))
    .subscribe({
      next: response => {

        const report = response?.data;

        if (
          !report ||
          !Array.isArray(report.asignaciones) ||
          typeof report.indicadores_autorizados !== "boolean" ||
          !Array.isArray(report.ranking)
        ) {
          this.institutionalReport.set(null);
          this.institutionalError.set(
            "La respuesta institucional no es válida."
          );
        } else {
          this.institutionalReport.set(report);
        }

        this.institutionalLoading.set(false);
      },

      error: (error: HttpErrorResponse) => {

        this.institutionalReport.set(null);
        this.institutionalLoading.set(false);

        this.institutionalError.set(
          error.status === 403
            ? "No cuenta con permiso para consultar el concentrado."
            : "No fue posible consultar las evaluaciones institucionales."
        );
      }
    });
  }

  private startParticipationRefresh(): void {

    if (typeof window === "undefined") return;

    const timer = window.setInterval(() => {

      if (document.visibilityState !== "visible") return;

      const view = this.evaluationView();

      if (
        view !== "listado" &&
        view !== "resultados"
      ) return;

      if (
        this.loading() ||
        this.optionsLoading() ||
        this.assignmentSaving() ||
        this.reauthLoading() ||
        this.pendingAdministration() ||
        this.creationFlow() === "identity" ||
        this.institutionalError()
      ) return;

      this.loadInstitutionalEvaluations();

    }, 30000);

    this.destroyRef.onDestroy(() => {
      window.clearInterval(timer);
    });
  }

  private loadAssignmentOptions(idHorario: string,
    expectedId?: string,
    expectedAdministration?: {
      id: string;
      action: "autorizar" | "concluir" | "cancelar";
    }): void {
    this.optionsLoading.set(true);
    this.optionsError.set("");

    this.http.get<{ data: AssignmentOptions }>(
      "/api/academico/evaluacion-docente/asignaciones/opciones",
      { params: { id_horario: idHorario } },
    )
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          if (this.idHorario().trim() === idHorario) {
            if (
              !response?.data ||
              response.data.id_horario !== idHorario ||
              !Array.isArray(response.data.asignaciones)
            ) {

              this.optionsLoading.set(false);
              this.optionsError.set(
                "La respuesta del listado no es válida."
              );
              if (expectedAdministration) {
                this.assignmentSaving.set(false);
                this.administrationMessage.set("");
                this.administrationError.set(
                  "No fue posible verificar el estado institucional. Actualiza antes de repetir la operación."
                );
              }


              if (expectedId) {
                this.failIndividualRegistration(
                  "Registro aceptado, pero listado no confirmado. " +
                  "No repitas el registro. ID: " + expectedId
                );
              }

              return;
            }

            this.assignmentOptions.set(response.data);

            if (expectedAdministration) {

              const updated = response.data.asignaciones.find(
                row => row.id_asignacion === expectedAdministration.id
              );

              const verified = !!updated && (
                expectedAdministration.action === "autorizar"
                  ? updated.estado === "AUTORIZADA"
                  : expectedAdministration.action === "cancelar"
                    ? updated.estado === "CANCELADA"
                    : updated.concluida === true
              );

              this.assignmentSaving.set(false);
              this.administrationMessage.set("");
              this.administrationError.set("");

              if (verified) {

                this.administrationMessage.set(
                  expectedAdministration.action === "autorizar"
                    ? "Evaluación autorizada y verificada en el listado institucional."
                    : expectedAdministration.action === "cancelar"
                      ? "Evaluación cancelada y verificada. Su historial se conserva."
                      : "Conclusión académica confirmada y verificada en el listado institucional."
                );

              } else {

                this.administrationError.set(
                  "No se confirmó el estado esperado. No repitas la operación sin actualizar el listado."
                );

              }
            }

            if (expectedId) {

              const saved = response.data.asignaciones.find(
                row => row.id_asignacion === expectedId
              );

              this.assignmentSaving.set(false);

              if (!saved) {

                this.failIndividualRegistration(
                  "El servidor confirmó el registro, pero no aparece " +
                  "en el listado. No lo registres nuevamente. ID: " +
                  expectedId
                );

              } else {

                this.creationFlow.set("idle");
                this.creationNotice.set("");

                this.assignmentMessage.set(
                  "Evaluación guardada correctamente y localizada " +
                  "en el listado. Estado: " + saved.estado + "."
                );
              }
            }
            this.optionsLoading.set(false);
          }
        },
        error: (error: HttpErrorResponse) => {
          if (expectedAdministration) {
            this.assignmentSaving.set(false);
            this.administrationMessage.set("");
            this.administrationError.set(
              "No se pudo actualizar el estado institucional. No repitas la operación sin consultar el listado."
            );
          }


          if (expectedId) {
            this.failIndividualRegistration(
              "Evaluación registrada, pero no fue posible " +
              "actualizar el listado. No repitas el registro. ID: " +
              expectedId
            );
          }
          if (this.idHorario().trim() === idHorario) {
            this.optionsLoading.set(false);
            this.optionsError.set(
              error.status === 403
                ? "No cuenta con permisos para consultar las opciones."
                : "No fue posible consultar actividades y formadores.",
            );
          }
        },
      });
  }

  private toApiTimestamp(value: string): string | null {
    if (!value) {
      return null;
    }

    const date = new Date(value);

    if (!Number.isFinite(date.getTime())) {
      return null;
    }

    return date.toISOString().slice(0, 19) + "+00:00";
  }

  // SIGA_EVA_SEGUIMIENTO_R01
  evaluationPhase(row: {
    estado: string;
    concluida?: unknown;
    autorizable?: unknown;
    concluible?: unknown;
    inicio_actividad?: unknown;
    fin_actividad?: unknown;
    apertura_evaluacion?: unknown;
    cierre_evaluacion?: unknown;
  }): string {

    const timestamp = (value: unknown): number => {
      return typeof value === "string"
        ? Date.parse(value)
        : Number.NaN;
    };

    const now = Date.now();

    const start = timestamp(row.inicio_actividad);
    const end = timestamp(row.fin_actividad);
    const open = timestamp(row.apertura_evaluacion);
    const close = timestamp(row.cierre_evaluacion);

    if (row.estado === "PROGRAMADA") {

      if (Number.isFinite(open) && now >= open) {
        return "Programada · plazo de autorización vencido";
      }

      return row.autorizable === true
        ? "Programada · pendiente de autorización"
        : "Programada · revisar requisitos de autorización";
    }

    if (row.estado !== "AUTORIZADA") {
      return row.estado;
    }

    if (
      !Number.isFinite(start) ||
      !Number.isFinite(end) ||
      !Number.isFinite(open) ||
      !Number.isFinite(close)
    ) {
      return "Autorizada · consultar fechas";
    }

    if (row.concluida !== true) {

      if (now >= close) {
        return "Periodo vencido sin conclusión confirmada";
      }

      if (now < start) {
        return "Autorizada · impartición pendiente";
      }

      if (now < end) {
        return "Autorizada · materia en curso";
      }

      return row.concluible === true
        ? "Materia finalizada · confirmar conclusión"
        : "Materia finalizada · conclusión pendiente";
    }

    if (now < open) {
      return "Conclusión confirmada · espera de apertura";
    }

    if (now >= close) {
      return "Periodo de evaluación cerrado";
    }

    return "En periodo de aplicación";
  }
  // SIGA_EVA_REGISTRO_INTEGRAL_O08
  readonly creationFlow = signal<
    "idle" | "invalid" | "identity" |
    "saving" | "listing" | "error"
  >("idle");

  readonly creationNotice = signal("");

  private pendingIndividualEvaluation: (() => void) | null = null;

  cancelIndividualRegistration(): void {
    this.pendingIndividualEvaluation = null;
    this.creationFlow.set("idle");
    this.creationNotice.set("");

    const panel = document.querySelector<HTMLDetailsElement>(
      'details[data-siga-eva-identity="true"]'
    );

    const password = panel?.querySelector<HTMLInputElement>(
      'input[type="password"]'
    );

    if (password) password.value = "";
  }

  private completePendingIndividualRegistration(): void {
    const action = this.pendingIndividualEvaluation;

    this.pendingIndividualEvaluation = null;

    if (
      action &&
      this.creationFlow() === "identity" &&
      this.evaluationView() === "crear"
    ) {
      action();
    }
  }

  private openEvaluationIdentity(): boolean {
    const panel = document.querySelector<HTMLDetailsElement>(
      'details[data-siga-eva-identity="true"]'
    );

    if (!panel) return false;

    panel.open = true;

    panel.scrollIntoView({
      behavior: "smooth",
      block: "center"
    });

    panel.querySelector<HTMLInputElement>(
      'input[type="password"]'
    )?.focus({ preventScroll: true });

    return true;
  }

  private failIndividualRegistration(message: string): void {
    this.pendingIndividualEvaluation = null;
    this.assignmentSaving.set(false);
    this.creationFlow.set("error");
    this.creationNotice.set(message);
  }

  // SIGA_EVA_CONCENTRADO_O08_R02

  listingParticipation(
    row: {
      estado: string;
      cadetes?: unknown;
      evaluados?: unknown;
      faltantes?: unknown;
    },
    permitted: unknown
  ): {
    total: number;
    completed: number;
    pending: number;
    percentage: number;
  } | null {

    if (permitted !== true) return null;

    const readCount = (value: unknown): number | null => {

      if (
        typeof value !== "number" &&
        (
          typeof value !== "string" ||
          !/^\d+$/.test(value.trim())
        )
      ) {
        return null;
      }

      const count = Number(value);

      return Number.isSafeInteger(count) && count >= 0
        ? count
        : null;
    };

    const total = readCount(row.cadetes);
    const completed = readCount(row.evaluados);
    const pending = readCount(row.faltantes);

    if (
      total === null ||
      completed === null ||
      pending === null ||
      completed + pending !== total
    ) {
      return null;
    }

    return {
      total,
      completed,
      pending,
      percentage: total > 0
        ? Math.round(completed * 100 / total)
        : 0
    };
  }

  listingDate(value: unknown): string {

    if (typeof value !== "string") {
      return "No disponible";
    }

    const date = new Date(value);

    if (!Number.isFinite(date.getTime())) {
      return "No disponible";
    }

    return date.toLocaleString("es-MX", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false
    });
  }

  listingStatus(
    row: {
      estado: string;
      concluida?: unknown;
      autorizable?: unknown;
      concluible?: unknown;
      inicio_actividad?: unknown;
      fin_actividad?: unknown;
      apertura_evaluacion?: unknown;
      cierre_evaluacion?: unknown;
      cadetes?: unknown;
      evaluados?: unknown;
      faltantes?: unknown;
    },
    permitted: unknown
  ): {
    label: string;
    detail: string;
    color: string;
    background: string;
  } {

    const pending = {
      color: "#92400e",
      background: "#fef3c7"
    };

    const active = {
      color: "#1d4ed8",
      background: "#dbeafe"
    };

    const success = {
      color: "#166534",
      background: "#dcfce7"
    };

    const expired = {
      color: "#991b1b",
      background: "#fee2e2"
    };

    const neutral = {
      color: "#475569",
      background: "#e2e8f0"
    };

    const participation =
      this.listingParticipation(row, permitted);

    const open =
      typeof row.apertura_evaluacion === "string"
        ? Date.parse(row.apertura_evaluacion)
        : Number.NaN;

    const close =
      typeof row.cierre_evaluacion === "string"
        ? Date.parse(row.cierre_evaluacion)
        : Number.NaN;

    const now = Date.now();

    // La cancelacion institucional tiene prioridad.
    if (row.estado === "CANCELADA") {
      return {
        label: "Cancelada",
        detail: "Asignación cancelada institucionalmente.",
        ...neutral
      };
    }

    // No confundir autorizacion con aplicacion completa.
    if (
      row.estado === "AUTORIZADA" &&
      participation !== null &&
      participation.total > 0 &&
      participation.pending === 0
    ) {
      return {
        label: "Aplicada",
        detail: "Todos los cadetes elegibles respondieron.",
        ...success
      };
    }

    if (!Number.isFinite(close)) {
      return {
        label: "Revisar fechas",
        detail: "No se dispone de una fecha de cierre válida.",
        ...pending
      };
    }

    // Evaluaciones cuyo periodo ha finalizado.
    if (now >= close) {

      if (participation === null) {
        return {
          label: "Cerrada",
          detail: "Participación no disponible.",
          ...neutral
        };
      }

      if (participation.total === 0) {
        return {
          label: "Cerrada",
          detail: "Sin cadetes elegibles.",
          ...neutral
        };
      }

      if (participation.completed === 0) {
        return {
          label: "Caducada",
          detail: "Terminó el periodo sin respuestas.",
          ...expired
        };
      }

      return {
        label: "Cerrada incompleta",
        detail: participation.pending +
          " cadetes quedaron sin evaluar.",
        ...expired
      };
    }

    // Periodo vigente y requisitos de aplicacion cumplidos.
    if (
      row.estado === "AUTORIZADA" &&
      row.concluida === true &&
      Number.isFinite(open) &&
      now >= open &&
      now < close
    ) {
      return {
        label: "En aplicación",
        detail: participation?.total === 0
          ? "Sin cadetes elegibles."
          : "Periodo de evaluación abierto.",
        ...active
      };
    }

    if (row.estado === "PROGRAMADA") {

      return {
        label: "Pendiente",
        detail: Number.isFinite(open) && now >= open
          ? "Plazo de autorización vencido."
          : "Pendiente de autorización.",
        ...pending
      };
    }

    if (row.estado === "AUTORIZADA") {

      return {
        label: "Pendiente",
        detail: this.evaluationPhase(row),
        ...pending
      };
    }

    return {
      label: row.estado,
      detail: "Consultar situación institucional.",
      ...neutral
    };
  }

  readonly evaluationView = signal<
    "crear" | "listado" | "seguimiento" | "resultados"
  >(
    this.route.snapshot.queryParamMap.get("vista") === "seguimiento" &&
    /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(this.idHorario())
      ? "seguimiento"
      : "listado"
  );
  readonly creationMode = signal<
    "individual" | "massive"
  >("individual");

  readonly batchDrafts = signal<
    Record<string, EvaluationBatchRow>
  >({});

  batchRow(subjectId: string): EvaluationBatchRow {
    return this.batchDrafts()[subjectId] ?? {
      selected: false,
      trainer: "",
      type: "",
      role: "",
      start: "",
      end: "",
      open: "",
      close: "",
    };
  }

  updateBatchRow(
    subjectId: string,
    changes: Partial<EvaluationBatchRow>
  ): void {

    if (this.assignmentSaving()) return;

    this.batchDrafts.update(rows => ({
      ...rows,
      [subjectId]: {
        ...this.batchRow(subjectId),
        ...changes,
      },
    }));
  }

  batchSelectedCount(): number {
    return Object.values(this.batchDrafts())
      .filter(row => row.selected)
      .length;
  }

  createEvaluationBatch(
    commonStart: string,
    commonEnd: string,
    commonOpen: string,
    commonClose: string
  ): void {

    if (
      this.assignmentSaving() ||
      this.loading() ||
      this.optionsLoading()
    ) return;

    this.assignmentMessage.set("");
    this.assignmentError.set("");

    const current = this.result();
    const options = this.assignmentOptions();

    if (
      !current ||
      !options ||
      current.estado_horario !== "VIGENTE" ||
      current.id_horario !== this.idHorario().trim() ||
      options.id_horario !== current.id_horario
    ) {
      this.assignmentError.set(
        "Selecciona un horario vigente."
      );
      return;
    }

    const selected = current.materias.filter(
      item =>
        this.batchRow(item.id_materia_horario).selected
    );

    if (selected.length === 0 || selected.length > 100) {
      this.assignmentError.set(
        "Selecciona entre 1 y 100 materias."
      );
      return;
    }

    const payload = [];

    for (const subject of selected) {

      const id = subject.id_materia_horario;
      const draft = this.batchRow(id);
      const existing = this.existingActivityFor(id);

      const type = existing?.tipo ?? draft.type;

      if (
        !options.formadores.some(
          trainer => trainer.id_formador === draft.trainer
        ) ||
        !["DOCENTE", "INSTRUCTOR", "AMBAS"]
          .includes(draft.role) ||
        !["MATERIA", "PRACTICA"].includes(type)
      ) {
        this.assignmentError.set(
          subject.nombre +
          ": selecciona formador, función y tipo de actividad."
        );
        return;
      }

      const start = this.toApiTimestamp(
        draft.start || commonStart
      );

      const end = this.toApiTimestamp(
        draft.end || commonEnd
      );

      const open = this.toApiTimestamp(
        draft.open || commonOpen
      );

      const close = this.toApiTimestamp(
        draft.close || commonClose
      );

      if (
        start === null ||
        end === null ||
        open === null ||
        close === null ||
        end < start ||
        open < end ||
        close <= open ||
        new Date(open).getTime() <= Date.now()
      ) {
        this.assignmentError.set(
          subject.nombre +
          ": comprueba los periodos de impartición y evaluación. La apertura debe ser futura."
        );
        return;
      }

      payload.push({
        ...(existing
          ? { id_actividad: existing.id_actividad }
          : { tipo: type }),
        id_materia_horario: id,
        id_formador: draft.trainer,
        funciones: draft.role,
        inicio_actividad: start,
        fin_actividad: end,
        apertura_evaluacion: open,
        cierre_evaluacion: close,
      });
    }

    if (!window.confirm(
      "Registrar " + payload.length +
      " evaluaciones para el grupo del horario seleccionado?"
    )) return;

    this.assignmentSaving.set(true);

    this.http.post<{
      data: {
        total: number;
        asignaciones: Array<{
          id_asignacion: string;
          estado: string;
        }>;
      };
    }>(
      "/api/academico/evaluacion-docente/asignaciones",
      {
        id_horario: current.id_horario,
        asignaciones: payload,
      }
    )
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: response => {
          this.assignmentSaving.set(false);

          if (
            !Array.isArray(response?.data?.asignaciones) ||
            response.data.total !== payload.length ||
            response.data.asignaciones.length !== payload.length ||
            response.data.asignaciones.some(
              item => !item.id_asignacion || !item.estado
            )
          ) {
            this.assignmentError.set(
              "El servidor no confirmó todo el lote. Consulta Seguimiento antes de repetirlo."
            );
            return;
          }

          const programmed =
            response.data.asignaciones.filter(
              item => item.estado === "PROGRAMADA"
            ).length;

          this.assignmentMessage.set(
            "Evaluaciones guardadas correctamente: " +
            response.data.total +
            ". En estado programado: " +
            programmed +
            ". Consulta Seguimiento."
          );

          this.batchDrafts.set({});

          if (
            this.idHorario().trim() === current.id_horario
          ) {
            this.consultar();
          }
        },

        error: (error: HttpErrorResponse) => {

          this.assignmentSaving.set(false);

          if (error.status === 423) {

            this.requestEvaluationIdentity(error);

          } else if (error.status === 403) {
            this.assignmentError.set(
              "Operación no autorizada. Confirma tu identidad y verifica tus permisos."
            );
            return;
          }

          const errors = error.error?.errors;

          const details =
            errors && typeof errors === "object"
              ? Object.values(errors)
                  .flat()
                  .filter(
                    item => typeof item === "string"
                  )
                  .join(" ")
              : "";

          this.assignmentError.set(
            error.status === 422
              ? "Lote rechazado. " +
                (details ||
                  "Comprueba las condiciones académicas.")
              : "No se confirmó el lote. Consulta Seguimiento antes de repetir la operación."
          );
        },
      });
  }
  readonly creatorSubject = signal("");
  readonly creatorType = signal("");

  existingActivityFor(subjectId: string) {
    return this.assignmentOptions()?.actividades.find(
      item => item.id_materia_horario === subjectId
    );
  }

  chooseCreationSubject(subjectId: string): void {
    this.creatorSubject.set(subjectId);
    this.creatorType.set(
      this.existingActivityFor(subjectId)?.tipo ?? ""
    );
    this.assignmentError.set("");
  }

  // SIGA_EVA_REAUTENTICACION_F05
  // SIGA_EVA_REAUTENTICACION_F05
  private requestEvaluationIdentity(error: HttpErrorResponse): void {
    this.assignmentError.set(
      "Confirma tu identidad antes de continuar. " +
      "Los datos capturados se conservan. HTTP " +
      error.status + "."
    );

    this.openEvaluationIdentity();
  }

  registrarAsignacion(
    subjectId: string,
    trainerId: string,
    functionRole: string,
    startValue: string,
    endValue: string,
    openValue: string,
    closeValue: string,
  ): void {

    if (
      this.assignmentSaving() ||
      this.loading() ||
      this.optionsLoading()
    ) return;

    if (
      this.creationFlow() === "identity" ||
      this.reauthLoading()
    ) return;

    this.creationFlow.set("invalid");
    this.creationNotice.set("");
    this.assignmentMessage.set("");
    this.assignmentError.set("");

    const options = this.assignmentOptions();
    const current = this.result();

    if (
      !options ||
      !current ||
      current.estado_horario !== "VIGENTE" ||
      current.id_horario !== this.idHorario().trim() ||
      options.id_horario !== current.id_horario
    ) {
      this.assignmentError.set(
        "Selecciona un horario vigente y consulta sus materias."
      );
      return;
    }

    const subject = current.materias.find(
      item => item.id_materia_horario === subjectId
    );

    const trainer = options.formadores.find(
      item => item.id_formador === trainerId
    );

    const existing = this.existingActivityFor(subjectId);

    const type = existing?.tipo ?? this.creatorType();

    if (
      !subject ||
      !trainer ||
      !["MATERIA", "PRACTICA"].includes(type) ||
      !["DOCENTE", "INSTRUCTOR", "AMBAS"].includes(functionRole)
    ) {
      this.assignmentError.set(
        "Selecciona materia, formador, tipo y función."
      );
      return;
    }

    const start = this.toApiTimestamp(startValue);
    const end = this.toApiTimestamp(endValue);
    const open = this.toApiTimestamp(openValue);
    const close = this.toApiTimestamp(closeValue);

    // SIGA_EVA_FECHAS_R01
    // Validar cada fecha y comparar instantes cronologicos.

    if (start === null || !Number.isFinite(Date.parse(start))) {
      this.assignmentError.set(
        "Captura una fecha y hora de inicio de actividad válidas."
      );
      return;
    }

    if (end === null || !Number.isFinite(Date.parse(end))) {
      this.assignmentError.set(
        "Captura una fecha y hora de conclusión de actividad válidas."
      );
      return;
    }

    if (open === null || !Number.isFinite(Date.parse(open))) {
      this.assignmentError.set(
        "Captura una fecha y hora de apertura de evaluación válidas."
      );
      return;
    }

    if (close === null || !Number.isFinite(Date.parse(close))) {
      this.assignmentError.set(
        "Captura una fecha y hora de cierre de evaluación válidas."
      );
      return;
    }

    const startTime = Date.parse(start);
    const endTime = Date.parse(end);
    const openTime = Date.parse(open);
    const closeTime = Date.parse(close);

    if (endTime < startTime) {
      this.assignmentError.set(
        "La conclusión de la actividad no puede ser anterior a su inicio."
      );
      return;
    }

    if (openTime < endTime) {
      this.assignmentError.set(
        "La apertura de la evaluación no puede ser anterior a la conclusión de la actividad."
      );
      return;
    }

    if (closeTime <= openTime) {
      this.assignmentError.set(
        "El cierre de la evaluación debe ser posterior a su apertura."
      );
      return;
    }

    if (openTime <= Date.now()) {
      this.assignmentError.set(
        "La apertura de la evaluación debe ser posterior a la fecha y hora actuales para permitir su autorización previa."
      );
      return;
    }

    if (!window.confirm(
      "Crear evaluación de " + subject.nombre +
      " con " + trainer.nombre +
      " para el grupo del horario seleccionado?"
    )) {
      return;
    }

    const scheduleId = current.id_horario;

    const payload = {
      ...(existing
        ? { id_actividad: existing.id_actividad }
        : { tipo: type }),
      id_materia_horario: subjectId,
      id_grupo: options.id_grupo,
      id_formador: trainerId,
      funciones: functionRole,
      inicio_actividad: start,
      fin_actividad: end,
      apertura_evaluacion: open,
      cierre_evaluacion: close
    };

    this.creationFlow.set("identity");

    this.creationNotice.set(
      "Datos validados. Evaluación: " +
      subject.nombre + " — " + trainer.nombre +
      ". Inicio: " + startValue +
      ". Fin: " + endValue +
      ". Apertura: " + openValue +
      ". Cierre: " + closeValue +
      ". Confirma tu identidad para registrar."
    );

    this.pendingIndividualEvaluation = () => {

      if (
        this.idHorario().trim() !== scheduleId ||
        this.result()?.estado_horario !== "VIGENTE"
      ) {
        this.failIndividualRegistration(
          "El horario cambió. Revisa los datos antes de registrar."
        );
        return;
      }

      if (Date.parse(open) <= Date.now()) {
        this.failIndividualRegistration(
          "La apertura ya no es futura. Corrige la fecha."
        );
        return;
      }

      this.assignmentSaving.set(true);
      this.creationFlow.set("saving");
      this.creationNotice.set(
        "Identidad confirmada. Registrando evaluación..."
      );

      this.http.post<{
        data: {
          id_asignacion: string;
          estado: string;
        };
      }>(
        "/api/academico/evaluacion-docente/asignaciones",
        payload
      )
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({

        next: response => {

          const saved = response?.data;

          if (!saved?.id_asignacion || !saved.estado) {
            this.failIndividualRegistration(
              "El servidor no confirmó el registro. " +
              "Consulta Evaluaciones creadas antes de repetir."
            );

            this.evaluationView.set("listado");
            this.loadAssignmentOptions(scheduleId);
            return;
          }

          this.creationFlow.set("listing");
          this.creationNotice.set(
            "Registro aceptado por el servidor. " +
            "Comprobando su presencia en el listado..."
          );

          this.creatorSubject.set("");
          this.creatorType.set("");

          this.evaluationView.set("listado");

          this.loadAssignmentOptions(
            scheduleId,
            saved.id_asignacion
          );
        },

        error: (error: HttpErrorResponse) => {

          const message = error.error?.message;

          if (error.status === 423) {

            this.failIndividualRegistration(
              "La confirmación de identidad no está vigente. " +
              "Vuelve a iniciar el registro."
            );

          } else if (error.status === 422) {

            const fields = error.error?.errors;

            const details = fields &&
              typeof fields === "object"
              ? Object.values(fields)
                  .flat()
                  .filter(item => typeof item === "string")
                  .join(" ")
              : "";

            this.failIndividualRegistration(
              details ||
              (typeof message === "string"
                ? message
                : "Revisa los datos académicos capturados.")
            );

          } else if (error.status === 403) {

            this.failIndividualRegistration(
              "Operación no autorizada. Revisa tus permisos."
            );

          } else if (
            error.status === 401 ||
            error.status === 419
          ) {

            this.failIndividualRegistration(
              "La sesión no es válida. Inicia sesión nuevamente."
            );

          } else {

            this.failIndividualRegistration(
              "Registro no confirmado. HTTP " +
              error.status +
              ". Consulta el listado antes de repetir."
            );

            this.evaluationView.set("listado");
            this.loadAssignmentOptions(scheduleId);
          }
        }
      });
    };

    if (!this.openEvaluationIdentity()) {

      this.failIndividualRegistration(
        "No se encontró el panel de confirmación de identidad."
      );
    }
  }


  reauthenticate(input: HTMLInputElement): void {
    if (this.reauthLoading()) {
      return;
    }

    const password = input.value;
    input.value = "";

    if (!password) {
      this.reauthMessage.set("Introduce tu contraseña institucional.");
      return;
    }

    this.reauthLoading.set(true);
    this.reauthMessage.set("");

    this.auth.reauthenticate(password)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.reauthLoading.set(false);
          this.reauthMessage.set(
            "Reautenticación confirmada por el servidor.",
          );

          const pending = this.pendingAdministration();

          if (pending) {
            this.pendingAdministration.set(null);
            pending();
          } else {
            this.completePendingIndividualRegistration();
          }
        },
        error: () => {
          this.reauthLoading.set(false);
          this.reauthMessage.set(
            "No se pudo completar la reautenticación.",
          );
        },
      });
  }


  // SIGA-C1 | GEST-EVA-10-R01
  readonly editingAssignmentId = signal("");

  puedePrepararEdicion(row: AdministrativeAssignment): boolean {
    const report = this.assignmentOptions();
    return row.estado === "PROGRAMADA" &&
      !!report &&
      report.id_horario === this.idHorario().trim() &&
      typeof row.id_formador === "string" &&
      report.formadores.some(t => t.id_formador === row.id_formador) &&
      typeof row.inicio_actividad === "string" &&
      typeof row.fin_actividad === "string" &&
      !(typeof row.evaluados === "number" && row.evaluados > 0);
  }

  alternarEdicion(row: AdministrativeAssignment): void {
    if (this.assignmentSaving() || this.pendingAdministration()) return;
    this.editingAssignmentId.set(
      this.editingAssignmentId() === row.id_asignacion
        ? "" : row.id_asignacion
    );
    this.administrationError.set("");
    this.administrationMessage.set("");
  }

  fechaLocalEdicion(value: string | undefined): string {
    if (!value) return "";
    const date = new Date(value);
    if (!Number.isFinite(date.getTime())) return "";
    const pad = (n: number) => String(n).padStart(2, "0");
    return [
      date.getFullYear(),
      pad(date.getMonth() + 1),
      pad(date.getDate())
    ].join("-") + "T" + [
      pad(date.getHours()),
      pad(date.getMinutes())
    ].join(":");
  }

  solicitarEdicion(
    row: AdministrativeAssignment,
    trainerId: string,
    functionRole: string,
    startValue: string,
    endValue: string,
    openValue: string,
    closeValue: string,
    reasonValue: string
  ): void {
    if (
      this.assignmentSaving() ||
      this.reauthLoading() ||
      this.pendingAdministration() ||
      this.editingAssignmentId() !== row.id_asignacion ||
      this.evaluationView() !== "seguimiento" ||
      !this.puedePrepararEdicion(row)
    ) return;

    this.administrationError.set("");
    this.administrationMessage.set("");

    const options = this.assignmentOptions();
    const current = options?.asignaciones.find(
      item => item.id_asignacion === row.id_asignacion
    );

    if (!options || !current ||
        current.id_formador !== row.id_formador) {
      this.administrationError.set(
        "El registro cambió. Actualiza el seguimiento."
      );
      return;
    }

    if (!options.formadores.some(t => t.id_formador === trainerId) ||
        !["DOCENTE", "INSTRUCTOR", "AMBAS"].includes(functionRole)) {
      this.administrationError.set(
        "Selecciona un docente y una función válidos."
      );
      return;
    }

    const start = this.toApiTimestamp(startValue);
    const end = this.toApiTimestamp(endValue);
    const open = this.toApiTimestamp(openValue);
    const close = this.toApiTimestamp(closeValue);
    const reason = reasonValue.trim();

    if (
      !start || !end || !open || !close ||
      Date.parse(end) < Date.parse(start) ||
      Date.parse(open) < Date.parse(end) ||
      Date.parse(close) <= Date.parse(open) ||
      Date.parse(open) <= Date.now()
    ) {
      this.administrationError.set(
        "Las fechas son inválidas o la apertura no es futura."
      );
      return;
    }

    if (reason.length < 3 || reason.length > 1000) {
      this.administrationError.set(
        "Captura un motivo institucional de 3 a 1000 caracteres."
      );
      return;
    }

    if (!window.confirm(
      "¿Modificar la evaluación de " + row.materia +
      " para el grupo " + row.grupo + "?"
    )) return;

    const scheduleId = options.id_horario;
    const assignmentId = row.id_asignacion;
    const payload = {
      id_formador: trainerId,
      funciones: functionRole,
      inicio_actividad: start,
      fin_actividad: end,
      apertura_evaluacion: open,
      cierre_evaluacion: close,
      motivo: reason
    };

    this.assignmentSaving.set(true);
    this.administrationMessage.set(
      "Confirma tu identidad antes de guardar."
    );
    this.reauthMessage.set("");

    this.pendingAdministration.set(() => {
      const latest = this.assignmentOptions();
      const selected = latest?.asignaciones.find(
        item => item.id_asignacion === assignmentId
      );

      if (
        this.evaluationView() !== "seguimiento" ||
        this.idHorario().trim() !== scheduleId ||
        latest?.id_horario !== scheduleId ||
        this.editingAssignmentId() !== assignmentId ||
        !selected ||
        selected.estado !== "PROGRAMADA" ||
        selected.id_formador !== row.id_formador
      ) {
        this.assignmentSaving.set(false);
        this.administrationMessage.set("");
        this.administrationError.set(
          "El contexto cambió. Actualiza antes de editar."
        );
        return;
      }

      this.administrationMessage.set(
        "Guardando modificación institucional..."
      );

      this.http.patch<{
        data: { id_asignacion: string; estado: string };
      }>(
        "/api/academico/evaluacion-docente/asignaciones/" +
          assignmentId + "/editar",
        payload
      ).pipe(takeUntilDestroyed(this.destroyRef))
       .subscribe({
         next: response => {
           if (
             response?.data?.id_asignacion !== assignmentId ||
             response.data.estado !== "PROGRAMADA"
           ) {
             this.assignmentSaving.set(false);
             this.administrationMessage.set("");
             this.administrationError.set(
               "Respuesta inesperada. No repitas la edición sin revisar."
             );
             return;
           }

           this.http.get<{ data: AssignmentOptions }>(
             "/api/academico/evaluacion-docente/asignaciones/opciones",
             { params: { id_horario: scheduleId } }
           ).pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe({
              next: checked => {
                const updated = checked?.data?.asignaciones?.find(
                  item => item.id_asignacion === assignmentId
                );

                const verified = !!updated &&
                  updated.estado === "PROGRAMADA" &&
                  updated.id_formador === payload.id_formador &&
                  updated.funciones === payload.funciones &&
                  Date.parse(updated.inicio_actividad ?? "") === Date.parse(start) &&
                  Date.parse(updated.fin_actividad ?? "") === Date.parse(end) &&
                  Date.parse(updated.apertura_evaluacion) === Date.parse(open) &&
                  Date.parse(updated.cierre_evaluacion) === Date.parse(close);

                this.assignmentSaving.set(false);
                this.administrationMessage.set("");

                if (
                  checked?.data?.id_horario === scheduleId &&
                  Array.isArray(checked.data.asignaciones)
                ) {
                  this.assignmentOptions.set(checked.data);
                }

                if (verified) {
                  this.editingAssignmentId.set("");
                  this.administrationMessage.set(
                    "Evaluación editada y verificada."
                  );
                  this.loadInstitutionalEvaluations();
                } else {
                  this.administrationError.set(
                    "Edición no verificada. Consulta el listado antes de repetir."
                  );
                }
              },
              error: () => {
                this.assignmentSaving.set(false);
                this.administrationMessage.set("");
                this.administrationError.set(
                  "No se pudo verificar el guardado. No repitas sin revisar."
                );
              }
            });
         },
         error: (error: HttpErrorResponse) => {
           this.assignmentSaving.set(false);
           this.administrationMessage.set("");
           const errors = error.error?.errors;
           const details = errors && typeof errors === "object"
             ? Object.values(errors).flat()
                 .filter(item => typeof item === "string")
                 .join(" ")
             : "";

           this.administrationError.set(
             error.status === 503
               ? "La edición institucional aún no está instalada."
               : error.status === 423
                 ? "La confirmación de identidad venció."
                 : error.status === 403
                   ? "No tienes permiso para editar esta evaluación."
                   : error.status === 422
                     ? details || "El servidor rechazó la modificación."
                     : "Edición no confirmada. HTTP " + error.status +
                       ". Revisa el seguimiento antes de repetir."
           );
         }
       });
    });

    if (!this.openEvaluationIdentity()) {
      this.pendingAdministration.set(null);
      this.assignmentSaving.set(false);
      this.administrationMessage.set("");
      this.administrationError.set(
        "No se encontró el panel de confirmación de identidad."
      );
    }
  }
  readonly administrationError = signal("");
  readonly administrationMessage = signal("");

  formatEvaluationDate(value: string): string {
    const date = new Date(value);

    return Number.isFinite(date.getTime())
      ? new Intl.DateTimeFormat("es-MX", {
          dateStyle: "short",
          timeStyle: "short",
        }).format(date)
      : value;
  }

  // SIGA_EVA_ADMINISTRACION_R04_I02

  readonly pendingAdministration =
    signal<(() => void) | null>(null);

  cancelPendingAdministration(): void {
    if (!this.pendingAdministration()) return;

    this.pendingAdministration.set(null);
    this.assignmentSaving.set(false);
    this.administrationMessage.set("");
    this.administrationError.set("");
    this.reauthMessage.set("");
  }

  // SIGA_EVA_CANCELACION_O11_I03

  canRequestCancellation(row: AdministrativeAssignment): boolean {

    // No mostrar ni permitir la solicitud sin permiso
    // efectivo confirmado por el servidor.

    if (
      this.assignmentOptions()?.cancelacion_autorizada !== true ||
      this.optionsError() ||
      this.optionsLoading()
    ) {
      return false;
    }

    if (
      row.estado !== "PROGRAMADA" &&
      row.estado !== "AUTORIZADA"
    ) {
      return false;
    }

    // Si existe un conteo conocido de respuestas,
    // no ofrecer la cancelación de una evaluación respondida.
    // Los valores no autorizados o desconocidos no se
    // convierten en cero. La decisión definitiva es del servidor.

    return !(
      typeof row.evaluados === "number" &&
      row.evaluados > 0
    );
  }

  gestionarAsignacion(
    row: AdministrativeAssignment,
    action: "autorizar" | "concluir" | "cancelar",
    reference = "",
  ): void {

    if (
      this.assignmentSaving() ||
      this.loading() ||
      this.optionsLoading() ||
      this.reauthLoading() ||
      this.creationFlow() === "identity"
    ) return;

    this.administrationError.set("");
    this.administrationMessage.set("");

    const report = this.assignmentOptions();

    if (
      !report ||
      report.id_horario !== this.idHorario().trim() ||
      this.result()?.id_horario !== report.id_horario
    ) {
      this.administrationError.set(
        "Consulta nuevamente el horario."
      );
      return;
    }

    const current = report.asignaciones.find(
      item => item.id_asignacion === row.id_asignacion
    );

    if (
      !current ||
      (action === "autorizar" && !current.autorizable) ||
      (action === "concluir" && !current.concluible) ||
      (action === "cancelar" && !this.canRequestCancellation(current))
    ) {
      this.administrationError.set(
        "La operación no está disponible."
      );
      return;
    }

    const document = reference.trim();

    if (
      action === "cancelar" &&
      (document.length < 3 || document.length > 1000)
    ) {
      this.administrationError.set(
        "Introduce un motivo institucional de entre 3 y 1000 caracteres."
      );
      return;
    }

    if (
      action === "concluir" &&
      (document.length < 3 || document.length > 120)
    ) {
      this.administrationError.set(
        "Introduce la referencia documental real de la conclusión."
      );
      return;
    }

    if (!window.confirm(
      action === "autorizar"
        ? "¿Autorizar esta evaluación institucional?"
        : action === "cancelar"
          ? "¿Cancelar esta evaluación? La asignación conservará su historial y no admitirá nuevas respuestas."
          : "¿Confirmar la conclusión académica documentada?"
    )) return;

    const scheduleId = report.id_horario;
    const assignmentId = current.id_asignacion;

    this.assignmentSaving.set(true);

    this.administrationMessage.set(
      "Confirma tu identidad para continuar."
    );

    this.reauthMessage.set("");

    this.pendingAdministration.set(() => {

      const latest = this.assignmentOptions();

      const selected = latest?.asignaciones.find(
        item => item.id_asignacion === assignmentId
      );

      if (
        this.idHorario().trim() !== scheduleId ||
        latest?.id_horario !== scheduleId ||
        this.result()?.id_horario !== scheduleId ||
        (action === "cancelar"
          ? this.evaluationView() !== "resultados" &&
            this.evaluationView() !== "seguimiento"
          : this.evaluationView() !== "seguimiento") ||
        !selected ||
        (action === "autorizar" && !selected.autorizable) ||
        (action === "concluir" && !selected.concluible) ||
        (action === "cancelar" && !this.canRequestCancellation(selected))
      ) {
        this.assignmentSaving.set(false);
        this.administrationMessage.set("");
        this.administrationError.set(
          "Cambió el contexto o la disponibilidad de la operación."
        );
        return;
      }

      this.administrationMessage.set(
        "Procesando operación institucional..."
      );

      this.http.post<{
        data: {
          id_asignacion: string;
          estado?: string;
          conclusion_academica?: string;
        };
      }>(
        "/api/academico/evaluacion-docente/asignaciones/" +
        assignmentId + "/" + action,
        action === "concluir"
          ? { referencia_documental: document }
          : action === "cancelar"
            ? { motivo: document }
            : {}
      )
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: response => {

          const saved = response?.data;

          const confirmed =
            saved?.id_asignacion === assignmentId &&
            (
              action === "autorizar"
                ? saved.estado === "AUTORIZADA"
                : action === "cancelar"
                  ? saved.estado === "CANCELADA"
                  : saved.conclusion_academica === "CONFIRMADA"
            );

          this.administrationMessage.set(
            confirmed
              ? "Operación registrada. Verificando estado institucional..."
              : "Verificando el resultado en el listado institucional..."
          );

          this.loadAssignmentOptions(
            scheduleId,
            undefined,
            { id: assignmentId, action }
          );
        },

        error: (error: HttpErrorResponse) => {

          this.assignmentSaving.set(false);
          this.administrationMessage.set("");

          if (error.status === 423) {
            this.administrationError.set(
              "La confirmación de identidad no está vigente."
            );
          } else if (error.status === 403) {
            this.administrationError.set(
              "No cuentas con autorización institucional para esta operación."
            );
          } else {
            this.administrationError.set(
              typeof error.error?.message === "string"
                ? error.error.message
                : "No se confirmó la operación. Actualiza el listado antes de repetirla."
            );
          }
        }
      });

    });

    this.openEvaluationIdentity();
  }



  // SIGA_EVA_CONCENTRADO_R01
  resultAssignments(report: AssignmentOptions) {
    return report.asignaciones
      .filter(row => row.estado === "AUTORIZADA")
      .sort((a, b) =>
        a.docente.localeCompare(b.docente, "es") ||
        a.materia.localeCompare(b.materia, "es") ||
        a.grupo.localeCompare(b.grupo, "es")
      );
  }

  resultParticipation(report: AssignmentOptions) {
    return summarizeParticipation(
      this.resultAssignments(report)
    );
  }
  readonly evaluationSearch = signal("");

  private normalizeEvaluationSearch(
    value: string
  ): string {

    return value
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .trim();
  }

  clearEvaluationFilters(): void {
    this.listingTargetId.set("");
    this.evaluationSearch.set("");
    this.managementFilter.set("all");
    this.participantFilter.set("all");
  }
  readonly participantFilter = signal<
    "all" | "evaluated" | "pending"
  >("all");

  visibleEvaluationParticipants<T extends {
    evaluado: boolean;
  }>(
    rows: readonly T[] | null | undefined
  ): readonly T[] {

    const report = this.assignmentOptions();

    if (!report?.indicadores_autorizados) {
      return [];
    }

    const participants = rows ?? [];

    switch (this.participantFilter()) {
      case "evaluated":
        return participants.filter(
          row => row.evaluado === true
        );

      case "pending":
        return participants.filter(
          row => row.evaluado === false
        );

      default:
        return participants;
    }
  }
  readonly managementFilter = signal<
    "all" | "authorize" | "complete" | "pending"
  >("all");

  summarizeAssignments(report: AssignmentOptions) {
    const rows = report.asignaciones;
    const authorized = rows.filter(
      row => row.estado === "AUTORIZADA"
    );

    return {
      total: rows.length,
      programmed: rows.filter(
        row => row.estado === "PROGRAMADA"
      ).length,
      authorized: authorized.length,
      completed: rows.filter(row => row.concluida).length,
      toAuthorize: rows.filter(row => row.autorizable).length,
      toComplete: rows.filter(row => row.concluible).length,
      withPending: authorized.filter(
        row => (row.faltantes ?? 0) > 0
      ).length,
      participation: summarizeParticipation(authorized),
    };
  }

  visibleAssignments(report: AssignmentOptions) {
    const query = this.normalizeEvaluationSearch(
      this.evaluationSearch()
    );

    const terms = query.split(/\s+/).filter(Boolean);

    const target = this.listingTargetId();

    const rows = report.asignaciones.filter(row => {
      if (target && row.id_asignacion !== target) return false;
      if (terms.length === 0) return true;

      const searchable = this.normalizeEvaluationSearch(
        [
          row.materia,
          row.docente,
          row.grupo,
        ]
          .filter(value => typeof value === "string")
          .join(" ")
      );

      return terms.every(
        term => searchable.includes(term)
      );
    });

    switch (this.managementFilter()) {
      case "authorize":
        return rows.filter(row => row.autorizable);

      case "complete":
        return rows.filter(row => row.concluible);

      case "pending":
        return report.indicadores_autorizados
          ? rows.filter(
              row =>
                row.estado === "AUTORIZADA" &&
                (row.faltantes ?? 0) > 0
            )
          : rows;

      default:
        return rows;
    }
  }


}
