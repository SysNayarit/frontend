import { HttpClient } from "@angular/common/http";
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  EventEmitter,
  inject,
  Input,
  OnInit,
  Output,
  signal,
} from "@angular/core";
import { firstValueFrom } from "rxjs";
import { fetchAcademicPages } from "./academic-catalog-reader";

interface Program {
  id_programa: string;
  codigo: string;
  nombre: string;
}

interface Cohort {
  id_cohorte: string;
  id_programa: string;
  tipo: string;
  numero: number;
  anio: number | null;
}

interface Group {
  id_grupo: string;
  id_cohorte: string;
  codigo: string;
  especializacion: string | null;
}

interface Schedule {
  id_horario: string;
  id_grupo: string;
  version: number;
  estado: string;
  vigente_desde: string;
  vigente_hasta: string;
}

@Component({
  selector: "app-academic-schedule-selector",
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="space-y-4">
      <div>
        <h2 class="font-bold text-[#611232]">
          Selección académica
        </h2>

        <p class="text-sm text-gray-600">
          Selecciona un programa, generación, grupo y horario registrado.
        </p>
      </div>

      @if (error()) {
        <p role="alert" class="rounded-xl border p-3 text-red-800">
          {{ error() }}
        </p>

        <button
          type="button"
          class="siga-workspace-button"
          [disabled]="busy() || disabled"
          (click)="initialize()">
          Reintentar consulta
        </button>
      }

      <div class="siga-selection-grid">
        <label>
          <span>Programa académico</span>

          <select
            #program
            [value]="programId()"
            [disabled]="busy() || disabled"
            (change)="chooseProgram(program.value)">
            <option value="">Seleccionar programa</option>

            @for (item of programs(); track item.id_programa) {
              <option [value]="item.id_programa">
                {{ item.nombre }}
              </option>
            }
          </select>
        </label>

        <label>
          <span>Generación / cohorte</span>

          <select
            #cohort
            [value]="cohortId()"
            [disabled]="busy() || disabled || !programId()"
            (change)="chooseCohort(cohort.value)">
            <option value="">Seleccionar generación</option>

            @for (item of availableCohorts(); track item.id_cohorte) {
              <option [value]="item.id_cohorte">
                {{ item.tipo === "G" ? "Generación" : item.tipo }}
                {{ item.numero }}
                {{ item.anio ? " · " + item.anio : "" }}
              </option>
            }
          </select>
        </label>

        <label>
          <span>Grupo</span>

          <select
            #group
            [value]="groupId()"
            [disabled]="busy() || disabled || !cohortId()"
            (change)="chooseGroup(group.value)">
            <option value="">Seleccionar grupo</option>

            @for (item of availableGroups(); track item.id_grupo) {
              <option [value]="item.id_grupo">
                {{ item.codigo }}
                {{ item.especializacion ? " · " + item.especializacion : "" }}
              </option>
            }
          </select>
        </label>

        <label>
          <span>Horario y versión</span>

          <select
            #schedule
            [value]="selectedId"
            [disabled]="busy() || disabled || !groupId()"
            (change)="chooseSchedule(schedule.value)">
            <option value="">Seleccionar horario</option>

            @for (item of schedules(); track item.id_horario) {
              <option [value]="item.id_horario">
                {{ item.vigente_desde }} a {{ item.vigente_hasta }}
                · V{{ item.version }} · {{ item.estado }}
              </option>
            }
          </select>
        </label>
      </div>

      @if (busy()) {
        <p role="status" class="text-sm text-gray-600">
          Consultando información institucional...
        </p>
      }

      @if (
        !busy() && !error() &&
        groupId() && schedules().length === 0
      ) {
        <p class="rounded-lg bg-gray-50 p-3 text-sm">
          El grupo seleccionado no tiene horarios registrados.
        </p>
      }
    </section>
  `,
})
export class AcademicScheduleSelectorComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly destroyRef = inject(DestroyRef);

  @Input() selectedId = "";
  @Input() disabled = false;

  @Output() readonly scheduleSelected = new EventEmitter<string>();

  readonly programs = signal<Program[]>([]);
  readonly cohorts = signal<Cohort[]>([]);
  readonly groups = signal<Group[]>([]);
  readonly schedules = signal<Schedule[]>([]);

  readonly programId = signal("");
  readonly cohortId = signal("");
  readonly groupId = signal("");

  readonly busy = signal(false);
  readonly error = signal("");

  readonly availableCohorts = computed(() =>
    this.cohorts().filter(
      item => item.id_programa === this.programId()
    )
  );

  readonly availableGroups = computed(() =>
    this.groups().filter(
      item => item.id_cohorte === this.cohortId()
    )
  );

  ngOnInit(): void {
    void this.initialize();
  }

  async initialize(): Promise<void> {
    if (this.busy()) {
      return;
    }

    this.busy.set(true);
    this.error.set("");

    try {
      const [programs, cohorts, groups] = await Promise.all([
        fetchAcademicPages<Program>(
          this.http, "/api/academico/programas"
        ),
        fetchAcademicPages<Cohort>(
          this.http, "/api/academico/cohortes"
        ),
        fetchAcademicPages<Group>(
          this.http, "/api/academico/grupos"
        ),
      ]);

      if (this.destroyRef.destroyed) {
        return;
      }

      this.programs.set(programs);
      this.cohorts.set(cohorts);
      this.groups.set(groups);

      if (this.selectedId) {
        const detail = await firstValueFrom(
          this.http.get<{ data: { horario: Schedule } }>(
            "/api/academico/horarios/" +
            encodeURIComponent(this.selectedId)
          )
        );

        if (this.destroyRef.destroyed) {
          return;
        }

        const group = groups.find(
          item =>
            item.id_grupo === detail.data.horario.id_grupo
        );

        const cohort = cohorts.find(
          item => item.id_cohorte === group?.id_cohorte
        );

        if (
          group && cohort &&
          programs.some(
            item => item.id_programa === cohort.id_programa
          )
        ) {
          this.programId.set(cohort.id_programa);
          this.cohortId.set(cohort.id_cohorte);
          this.groupId.set(group.id_grupo);

          await this.loadSchedules(group.id_grupo);
        } else {
          this.error.set(
            "El horario recibido no pertenece a los catálogos disponibles."
          );
        }
      } else if (this.groupId()) {
        await this.loadSchedules(this.groupId());
      }
    } catch {
      if (!this.destroyRef.destroyed) {
        this.error.set(
          "No fue posible consultar los catálogos u horarios. Verifica los permisos institucionales."
        );
      }
    } finally {
      if (!this.destroyRef.destroyed) {
        this.busy.set(false);
      }
    }
  }

  chooseProgram(id: string): void {
    if (this.busy() || this.disabled) return;

    if (
      id &&
      !this.programs().some(item => item.id_programa === id)
    ) return;

    this.programId.set(id);
    this.cohortId.set("");
    this.groupId.set("");
    this.schedules.set([]);
    this.error.set("");
    this.scheduleSelected.emit("");
  }

  chooseCohort(id: string): void {
    if (this.busy() || this.disabled) return;

    if (
      id &&
      !this.availableCohorts().some(
        item => item.id_cohorte === id
      )
    ) return;

    this.cohortId.set(id);
    this.groupId.set("");
    this.schedules.set([]);
    this.error.set("");
    this.scheduleSelected.emit("");
  }

  async chooseGroup(id: string): Promise<void> {
    if (this.busy() || this.disabled) return;

    if (
      id &&
      !this.availableGroups().some(
        item => item.id_grupo === id
      )
    ) return;

    this.groupId.set(id);
    this.schedules.set([]);
    this.scheduleSelected.emit("");
    this.error.set("");

    if (!id) return;

    this.busy.set(true);

    try {
      await this.loadSchedules(id);
    } catch {
      if (!this.destroyRef.destroyed) {
        this.error.set(
          "No fue posible recuperar los horarios de este grupo."
        );
      }
    } finally {
      if (!this.destroyRef.destroyed) {
        this.busy.set(false);
      }
    }
  }

  private async loadSchedules(groupId: string): Promise<void> {
    const schedules = await fetchAcademicPages<Schedule>(
      this.http,
      "/api/academico/horarios?id_grupo=" +
      encodeURIComponent(groupId)
    );

    if (
      !this.destroyRef.destroyed &&
      this.groupId() === groupId
    ) {
      this.schedules.set(
        schedules.filter(item => item.id_grupo === groupId)
      );
    }
  }

  chooseSchedule(id: string): void {
    if (this.busy() || this.disabled) return;

    if (
      id &&
      !this.schedules().some(item => item.id_horario === id)
    ) return;

    this.scheduleSelected.emit(id);
  }
}