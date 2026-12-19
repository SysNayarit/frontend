import {
  ChangeDetectionStrategy,
  Component,
  inject,
  signal,
} from "@angular/core";
import { RouterLink } from "@angular/router";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import {
  Subject,
  EMPTY,
  catchError,
  firstValueFrom,
  switchMap,
  timer,
} from "rxjs";

import { AUTHENTICATION_CONTRACT } from "../../../../auth/application/public-api/access-contracts";

import { type ConsultaMaterias, type MateriaInstitucional, MATERIAS_CONTRACT as MateriasService } from "../../../application/materias/materias.contract";

@Component({
  selector: "app-materias-page",
  standalone: true,
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="mx-auto max-w-7xl space-y-5 p-4">

      <header class="space-y-3">
        <a
          routerLink="/academico/organizacion"
          class="text-sm font-semibold text-[#611232]"
        >
          Organización académica
        </a>

        <h1 class="text-2xl font-bold text-[#611232]">
          Materias
        </h1>

        <div class="flex flex-wrap gap-2">
          @if (canCreate()) {
            <a
              routerLink="/academico/organizacion/horarios"
              class="rounded-lg bg-[#611232] px-4 py-3 text-white"
              data-testid="siga-materias-nuevo"
            >
              Nuevo mediante horario
            </a>
          }

          @if (canEdit()) {
            <a
              routerLink="/academico/importaciones/materias"
              class="rounded-lg border px-4 py-3"
              data-testid="siga-materias-excel"
            >
              Validar materias Excel
            </a>
          }
        </div>
      </header>

      <section class="rounded-xl border bg-white p-4 shadow-sm">
        <div class="grid gap-3 md:grid-cols-2">

          <label class="space-y-1">
            <span class="text-sm font-semibold">Buscar materia</span>
            <input
              #search
              class="block w-full rounded-lg border p-3"
              placeholder="Nombre, clave, grupo o programa"
              maxlength="100"
              data-testid="siga-materias-busqueda"
              [value]="query()"
              (input)="buscar(search.value)"
            />
          </label>

          <label class="space-y-1">
            <span class="text-sm font-semibold">Estado del horario</span>
            <select
              #status
              class="block w-full rounded-lg border p-3"
              data-testid="siga-materias-estado"
              [value]="estado()"
              (change)="filtrar(status.value)"
            >
              <option value="">Todos</option>
              <option value="BORRADOR">Borrador</option>
              <option value="VIGENTE">Vigente</option>
            </select>
          </label>

        </div>

        <div class="mt-4 flex items-center justify-between">
          <p class="text-sm">
            {{ total() }} registros institucionales
          </p>

          <button
            type="button"
            (click)="recargar()"
            class="rounded-lg border px-3 py-2"
            data-testid="siga-materias-actualizar"
          >
            Actualizar
          </button>
        </div>
      </section>

      @if (error()) {
        <p role="alert" class="rounded-lg bg-red-50 p-3 text-red-800">
          {{ error() }}
        </p>
      }

      @if (message()) {
        <p role="status" class="rounded-lg bg-green-50 p-3 text-green-800">
          {{ message() }}
        </p>
      }

      @if (loading()) {
        <p role="status">Consultando materias institucionales...</p>
      }

      <section class="overflow-x-auto rounded-xl border bg-white">
        <table class="w-full text-left text-sm"
               data-testid="siga-materias-directorio">
          <thead class="bg-gray-50">
            <tr>
              <th class="p-3">Clave</th>
              <th class="p-3">Materia</th>
              <th class="p-3">Programa y generación</th>
              <th class="p-3">Grupo</th>
              <th class="p-3">Horas semanales</th>
              <th class="p-3">Horario</th>
              <th class="p-3">Acciones</th>
            </tr>
          </thead>

          <tbody>
            @for (materia of rows(); track materia.id_materia_horario) {
              <tr class="border-t">

                <td class="p-3">
                  {{ materia.codigo_materia || "Sin clave oficial" }}
                </td>

                <td class="p-3 font-semibold">
                  {{ materia.nombre_materia }}
                </td>

                <td class="p-3">
                  {{ materia.nombre_programa }} /
                  {{ materia.tipo_generacion }}{{ materia.numero_generacion }}
                  - {{ materia.anio_generacion }}
                </td>

                <td class="p-3">{{ materia.codigo_grupo }}</td>
                <td class="p-3">{{ materia.horas_semanales }}</td>

                <td class="p-3">
                  <div>Versión {{ materia.version }}</div>
                  <div>{{ materia.estado }}</div>
                  <div class="text-xs">
                    {{ materia.vigente_desde }} —
                    {{ materia.vigente_hasta }}
                  </div>
                </td>

                <td class="space-y-2 p-3">
                  @if (canEdit() && materia.estado === "BORRADOR") {
                    <button
                      type="button"
                      [disabled]="saving()"
                      (click)="editar(materia)"
                      class="block rounded border px-3 py-2"
                      data-testid="siga-materias-editar"
                    >
                      Editar clave
                    </button>
                  }

                  <a
                    routerLink="/academico/organizacion/horarios"
                    [queryParams]="{
                      pcu: 'editar',
                      id_grupo: materia.id_grupo,
                      id_cohorte: materia.id_cohorte
                    }"
                    class="block font-medium text-[#611232]"
                  >
                    Horarios del grupo
                  </a>

                  @if (canEvaluate()) {
                    <a
                      routerLink="/academico/evaluacion-docente/preparacion"
                      [queryParams]="{
                        id_horario: materia.id_horario
                      }"
                      class="block font-medium text-[#611232]"
                    >
                      Evaluaciones del horario
                    </a>
                  }
                </td>
              </tr>
            } @empty {
              @if (!loading() && !error()) {
                <tr>
                  <td colspan="7" class="p-5 text-center">
                    No se encontraron materias.
                  </td>
                </tr>
              }
            }
          </tbody>
        </table>
      </section>

      <div class="flex items-center justify-between">
        <button
          type="button"
          (click)="cambiarPagina(page() - 1)"
          [disabled]="page() <= 1 || loading()"
          class="rounded-lg border px-4 py-2 disabled:opacity-40"
        >
          Anterior
        </button>

        <span>Página {{ page() }} de {{ lastPage() }}</span>

        <button
          type="button"
          (click)="cambiarPagina(page() + 1)"
          [disabled]="page() >= lastPage() || loading()"
          class="rounded-lg border px-4 py-2 disabled:opacity-40"
        >
          Siguiente
        </button>
      </div>

      @if (selected(); as materia) {
        <section
          class="space-y-4 rounded-xl border bg-white p-5"
          data-testid="siga-materias-editor"
        >
          <h2 class="font-bold text-[#611232]">
            Editar clave institucional
          </h2>

          <p>
            {{ materia.nombre_materia }} —
            Grupo {{ materia.codigo_grupo }},
            versión {{ materia.version }}.
          </p>

          <label class="block">
            Clave oficial
            <input
              #code
              class="block w-full rounded-lg border p-3"
              maxlength="40"
              [value]="materia.codigo_materia || ''"
              [disabled]="saving()"
              autocomplete="off"
            />
          </label>

          <label class="block">
            Contraseña institucional para reautenticación
            <input
              #password
              type="password"
              autocomplete="current-password"
              class="block w-full rounded-lg border p-3"
              [disabled]="saving()"
            />
          </label>

          <div class="flex flex-wrap gap-2">
            <button
              type="button"
              (click)="guardar(materia, code.value, password)"
              [disabled]="saving()"
              class="rounded-lg bg-[#611232] px-4 py-3 text-white"
              data-testid="siga-materias-confirmar"
            >
              {{ saving() ? "Guardando..." : "Confirmar corrección" }}
            </button>

            <button
              type="button"
              [disabled]="saving()"
              (click)="cancelar()"
              class="rounded-lg border px-4 py-3"
            >
              Cancelar
            </button>
          </div>

          <p class="text-xs text-gray-600">
            Solo se permite corregir claves de horarios en borrador.
            Las versiones vigentes y su historial se conservan.
          </p>
        </section>
      }

    </main>
  `,
})
export class MateriasPageComponent {
  private readonly service = inject(MateriasService);
  private readonly context = inject(AUTHENTICATION_CONTRACT);

  private readonly solicitudes = new Subject<ConsultaMaterias>();

  readonly rows = signal<MateriaInstitucional[]>([]);
  readonly total = signal(0);
  readonly page = signal(1);
  readonly lastPage = signal(1);
  readonly query = signal("");
  readonly estado = signal("");
  readonly loading = signal(false);

  readonly selected = signal<MateriaInstitucional | null>(null);
  readonly saving = signal(false);
  readonly message = signal("");
  readonly error = signal("");

  constructor() {
    this.solicitudes.pipe(
      switchMap((consulta) => {
        this.loading.set(true);
        this.error.set("");
        this.rows.set([]);

        return timer(200).pipe(
          switchMap(() => this.service.listar(consulta)),
          catchError((error: unknown) => {
            this.loading.set(false);
            this.total.set(0);
            this.lastPage.set(1);
            this.error.set(
              this.httpMessage(error, "No se pudieron consultar las materias.")
            );
            return EMPTY;
          }),
        );
      }),
      takeUntilDestroyed(),
    ).subscribe((response) => {
      this.rows.set(response.data);
      this.total.set(response.meta.total);
      this.page.set(response.meta.current_page);
      this.lastPage.set(response.meta.last_page);
      this.loading.set(false);
    });

    this.recargar();
  }

  canCreate(): boolean {
    return this.context.hasPermission("academico.horarios.registrar");
  }

  canEdit(): boolean {
    return this.context.hasPermission("academico.organizacion.registrar");
  }

  canEvaluate(): boolean {
    return this.context.hasPermission("academico.organizacion.ver") &&
      this.context.hasPermission("academico.formadores.ver");
  }

  buscar(value: string): void {
    this.query.set(value);
    this.page.set(1);
    this.recargar();
  }

  filtrar(value: string): void {
    this.estado.set(value);
    this.page.set(1);
    this.recargar();
  }

  cambiarPagina(page: number): void {
    if (page < 1 || page > this.lastPage()) return;

    this.page.set(page);
    this.recargar();
  }

  recargar(): void {
    this.solicitudes.next({
      q: this.query(),
      estado: this.estado(),
      page: this.page(),
    });
  }

  editar(materia: MateriaInstitucional): void {
    if (!this.canEdit() || materia.estado !== "BORRADOR") return;

    this.error.set("");
    this.message.set("");
    this.selected.set(materia);
  }

  cancelar(): void {
    if (this.saving()) return;

    this.selected.set(null);
    this.error.set("");
  }

  async guardar(
    materia: MateriaInstitucional,
    rawCode: string,
    input: HTMLInputElement,
  ): Promise<void> {
    if (this.saving()) return;

    this.error.set("");
    this.message.set("");

    const codigo = rawCode.trim();
    const password = input.value;
    input.value = "";

    if (
      !this.canEdit() ||
      materia.estado !== "BORRADOR" ||
      this.selected()?.id_materia_horario !== materia.id_materia_horario ||
      this.selected()?.id_horario !== materia.id_horario
    ) {
      this.error.set("La materia no puede editarse en este contexto.");
      return;
    }

    if (!/^[A-Z0-9._-]{1,40}$/.test(codigo)) {
      this.error.set("Introduce una clave oficial válida.");
      return;
    }

    if (codigo === materia.codigo_materia) {
      this.error.set("No hay cambios que guardar.");
      return;
    }

    if (!password) {
      this.error.set("La reautenticación es obligatoria.");
      return;
    }

    if (!window.confirm(
      "¿Confirmar la corrección de la clave de esta materia en borrador?"
    )) {
      return;
    }

    this.saving.set(true);

    try {
      await firstValueFrom(
        this.service.reautenticar(password)
      );

      const response = await firstValueFrom(
        this.service.corregirCodigo(materia, codigo)
      );

      if (
        response.data.id_horario !== materia.id_horario ||
        response.data.id_materia_horario !== materia.id_materia_horario ||
        response.data.codigo_materia !== codigo
      ) {
        this.error.set(
          "Respuesta no conciliada. Actualiza el listado antes de volver a operar."
        );
        this.selected.set(null);
        return;
      }

      this.selected.set(null);
      this.message.set("Clave institucional actualizada.");
      this.recargar();

    } catch (error: unknown) {
      this.error.set(
        this.httpMessage(
          error,
          "No fue posible confirmar la corrección. No se repetirá automáticamente."
        )
      );
    } finally {
      this.saving.set(false);
    }
  }

  private httpMessage(error: unknown, fallback: string): string {
    const status = (error as { status?: number } | null)?.status;

    if (status === 401 || status === 403) {
      return "La sesión no cuenta con autorización para esta operación.";
    }

    if (status === 404) {
      return "El registro institucional no fue localizado.";
    }

    if (status === 422) {
      return "La operación fue rechazada por las reglas institucionales.";
    }

    return fallback;
  }
}