import type { PersonDetail as AcademicPersonDetail } from "../../../../shared/application/public-api/institutional-directory-port";
import { Subject as DocentesSubject, Observable as DocentesObservable, switchMap as docentesSwitchMap, tap as docentesTap, catchError as docentesCatchError, EMPTY as DOCENTES_EMPTY } from "rxjs";
import { DOCENTES_CONTRACT as DocentesService } from "../../../application/docentes/docentes.contract";
import { HttpErrorResponse } from "@angular/common/http";
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  signal,
} from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { RouterLink } from "@angular/router";
import { firstValueFrom } from "rxjs";
import { AUTHENTICATION_CONTRACT } from "../../../../auth/application/public-api/access-contracts";
import { PersonContract as PersonService } from "../../../../personas/application/public-api/person-contract";
import type { PersonUpdateRequest } from "../../../../personas/application/public-api/person-contract";
import { input, output, ViewContainerRef, inputBinding, outputBinding } from "@angular/core";
import {
  PERSON_EDITOR, PERSON_EDITOR_VIEW,
  type PersonForm, type PersonFormValue, type PersonFormValidationErrors,
} from "../../../../personas/application/public-api/person-editor.port";
import { ACCESS_PANEL_VIEW, type AccessChange } from "../../../../usuarios/application/public-api/access-panel.port";
import type { UserRole } from "../../../../usuarios/application/public-api/user-contract";
import type { UserSummary } from "../../../../usuarios/application/public-api/user-contract";
type UserAccessResponse = Required<Pick<UserSummary, "id" | "id_persona" | "access_status" | "access_version">>;

interface Trainer {
  id_registro: string;
  id_persona: string;
  num_expediente: string | null;
  nombres: string;
  apellido_paterno: string | null;
  apellido_materno: string | null;
  estatus_persona: string;
}

interface TrainerManagement {
  data: Trainer;
  gestion: {
    usuarios_visibles: boolean;
    perfiles_visibles: boolean;
    usuario: (UserSummary & {
      perfiles: Array<{ id: number; code: string; name: string }>;
    }) | null;
  };
}

interface TrainerListing {
  data: Trainer[];
  meta: {
    total: number;
    current_page: number;
    per_page: number;
    last_page: number;
  };
}

type StateFilter = "TODOS" | "ACTIVO" | "NO_ACTIVO";

import { AcademicTrainersNavigationComponent } from "../../components/academic-trainers-navigation.component";

// Puentes de presentacion. La ruta proporciona las vistas de sus modulos propietarios.
@Component({ selector: "siga-editor-persona", standalone: true, template: "" })
class EditorPersona {
  readonly form = input.required<PersonForm>();
  readonly errorMessage = input<string | null>(null);
  readonly nombresError = input<string | null>(null);
  readonly apellidosError = input<string | null>(null);
  readonly fechaNacimientoError = input<string | null>(null);
  readonly submitRequested = output<void>();
  readonly cancelRequested = output<void>();
  private readonly host = inject(ViewContainerRef);
  private readonly view = inject(PERSON_EDITOR_VIEW);
  ngOnInit(): void {
    this.host.createComponent(this.view, { bindings: [
      inputBinding("form", this.form),
      inputBinding("errorMessage", this.errorMessage),
      inputBinding("nombresError", this.nombresError),
      inputBinding("apellidosError", this.apellidosError),
      inputBinding("fechaNacimientoError", this.fechaNacimientoError),
      outputBinding<void>("submitRequested", () => this.submitRequested.emit()),
      outputBinding<void>("cancelRequested", () => this.cancelRequested.emit()),
    ] });
  }
}

@Component({ selector: "siga-panel-acceso", standalone: true, template: "" })
class PanelAcceso {
  readonly user = input.required<UserSummary>();
  readonly roles = input<readonly UserRole[]>([]);
  readonly blocked = input(false);
  readonly busy = output<boolean>();
  readonly changed = output<AccessChange>();
  private readonly host = inject(ViewContainerRef);
  private readonly view = inject(ACCESS_PANEL_VIEW);
  ngOnInit(): void {
    this.host.createComponent(this.view, { bindings: [
      inputBinding("user", this.user),
      inputBinding("roles", this.roles),
      inputBinding("blocked", this.blocked),
      outputBinding<boolean>("busy", value => this.busy.emit(value)),
      outputBinding<AccessChange>("changed", value => this.changed.emit(value)),
    ] });
  }
}

@Component({
  selector: "app-academic-formadores-consulta-page",
  standalone: true,
  imports: [
    RouterLink,
    AcademicTrainersNavigationComponent,
    EditorPersona,
    PanelAcceso,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="mx-auto max-w-7xl space-y-6 px-4 py-6">
      <app-academic-trainers-navigation />
      <header class="space-y-3">
        <a
          routerLink="/academico/formadores"
          class="text-sm font-semibold text-[#611232] underline"
        >
          Personal formador
        </a>

        <h1 class="text-2xl font-bold text-[#611232]">
          Consulta e indicadores de formadores
        </h1>

        <p class="text-sm text-gray-700">
          Consulta institucional por nombre o expediente. Los indicadores
          de estado corresponden únicamente a la página consultada.
        </p>
      </header>

      <section class="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
        <div class="grid gap-4 md:grid-cols-3">
          <div class="md:col-span-2">
            <label for="formadores-buscar" class="block text-sm font-semibold">
              Buscar por nombre o expediente
            </label>

            <input
              id="formadores-buscar"
              data-testid="formadores-buscar"
              type="search"
              [value]="searchText()"
              (input)="updateSearch($event)"
              (keydown.enter)="search()"
              placeholder="Nombre o número de expediente"
              class="mt-2 w-full rounded-xl border border-gray-300 p-3 text-sm"
            />
          </div>

          <div>
            <label for="formadores-estado" class="block text-sm font-semibold">
              Filtrar estado en la página
            </label>

            <select
              id="formadores-estado"
              [disabled]="managementBusy()"
              data-testid="formadores-estado"
              [value]="stateFilter()"
              (change)="changeState($event)"
              class="mt-2 w-full rounded-xl border border-gray-300 p-3 text-sm"
            >
              <option value="TODOS">Todos</option>
              <option value="ACTIVO">Activos</option>
              <option value="NO_ACTIVO">No activos</option>
            </select>
          </div>
        </div>

        <div class="mt-4 flex flex-wrap gap-3">
          <button
            type="button"
            (click)="search()"
            [disabled]="loading() || managementBusy()"
            class="rounded-xl bg-[#611232] px-5 py-3 font-semibold text-white disabled:opacity-50"
          >
            Buscar
          </button>

          <button
            type="button"
            (click)="clear()"
            [disabled]="loading() || managementBusy()"
            class="rounded-xl border border-gray-300 px-5 py-3 font-semibold text-[#611232] disabled:opacity-50"
          >
            Limpiar filtros
          </button>

          @if (canRegister() && permitted("personas.ver")) {
            <a routerLink="/academico/formadores"
               class="rounded-xl bg-[#611232] px-5 py-3 font-semibold text-white"
               data-testid="siga-docente-nuevo">
              Nuevo individual
            </a>
          }

          @if (canRegister()) {
            <a routerLink="/academico/importaciones/formadores"
               class="rounded-xl border px-5 py-3 font-semibold text-[#611232]">
              Nuevo masivo: validar Excel
            </a>
          }

          @if (permitted("personas.ver") && permitted("personas.crear")) {
            <a routerLink="/personas"
               class="rounded-xl border px-5 py-3 font-semibold text-[#611232]">
              Registrar Persona
            </a>
          }
        </div>
      </section>

      @if (managementNotice()) {
        <p role="status" class="rounded-lg bg-green-50 p-3 text-green-800">
          {{ managementNotice() }}
        </p>
      }

      <section class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4" aria-label="Indicadores de formadores">
        <div class="rounded-2xl border border-gray-200 bg-white p-5">
          <p class="text-sm text-gray-600">Total de la búsqueda</p>
          <p class="mt-2 text-3xl font-bold text-[#611232]" data-testid="formadores-total">
            {{ total() }}
          </p>
        </div>

        <div class="rounded-2xl border border-gray-200 bg-white p-5">
          <p class="text-sm text-gray-600">Activos en página</p>
          <p class="mt-2 text-3xl font-bold">{{ activePage() }}</p>
        </div>

        <div class="rounded-2xl border border-gray-200 bg-white p-5">
          <p class="text-sm text-gray-600">No activos en página</p>
          <p class="mt-2 text-3xl font-bold">{{ inactivePage() }}</p>
        </div>

        <div class="rounded-2xl border border-gray-200 bg-white p-5">
          <p class="text-sm text-gray-600">Visibles con filtro</p>
          <p class="mt-2 text-3xl font-bold">{{ visibleRows().length }}</p>
        </div>
      </section>

      <section class="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
        <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 class="text-lg font-bold text-[#611232]">Directorio de formadores</h2>

          <p class="text-sm text-gray-600">
            Página {{ page() }} de {{ lastPage() }}
          </p>
        </div>

        @if (loading()) {
          <p role="status" class="py-5 text-sm">Consultando formadores...</p>
        }

        @if (error()) {
          <p role="alert" class="rounded-lg border border-red-300 p-3 text-sm text-red-800">
            {{ error() }}
          </p>
        }

        @if (!loading() && !error()) {
          <div class="overflow-x-auto">
            <table class="w-full min-w-[650px] border-collapse text-left text-sm">
              <thead class="border-b border-gray-300 bg-gray-50">
                <tr>
                  <th class="p-3">Expediente</th>
                  <th class="p-3">Personal formador</th>
                  <th class="p-3">Estado de Persona</th>
                  <th class="p-3">Gestión</th>
                </tr>
              </thead>

              <tbody>
                @for (person of visibleRows(); track person.id_registro) {
                  <tr class="border-b border-gray-200">
                    <td class="p-3">{{ person.num_expediente || "No registrado" }}</td>
                    <td class="p-3 font-medium">{{ fullName(person) }}</td>
                    <td class="p-3">{{ person.estatus_persona }}</td>
                    <td class="p-3">
                      <button type="button"
                        data-testid="siga-docente-gestionar"
                        [disabled]="managementBusy()"
                        [attr.aria-expanded]="selectedTrainer()?.id_registro === person.id_registro"
                        (click)="openManagement(person)"
                        class="rounded-lg border border-[#611232] px-3 py-2
                               font-semibold text-[#611232] disabled:opacity-50">
                        Gestionar
                      </button>
                    </td>
                  </tr>

                  @if (selectedTrainer()?.id_registro === person.id_registro) {
                    <tr>
                      <td colspan="4" class="p-4">
                        <section class="space-y-4 rounded-xl border bg-white p-4"
                                 data-testid="siga-docente-gestion-contextual">
                          <div class="flex flex-wrap items-center justify-between gap-3">
                            <div>
                              <h3 class="text-lg font-bold text-[#611232]">
                                {{ fullName(person) }}
                              </h3>
                              <p>Expediente: {{ person.num_expediente || "No registrado" }}</p>
                            </div>
                            <button type="button"
                              [disabled]="managementBusy()"
                              (click)="closeManagement()"
                              class="rounded-lg border px-3 py-2">
                              Cerrar
                            </button>
                          </div>

                          @if (managementLoading()) {
                            <p role="status">Consultando identidad institucional...</p>
                          }

                          @if (managementError()) {
                            <p role="alert" class="text-red-700">
                              {{ managementError() }}
                            </p>
                          }

                          @if (management(); as detail) {
                            <div class="flex flex-wrap gap-2">
                              @if (canEditPerson()) {
                                <button type="button"
                                  [disabled]="managementBusy()"
                                  (click)="startEdit()"
                                  data-testid="siga-docente-editar"
                                  class="rounded-lg border px-3 py-2 font-semibold text-[#611232]">
                                  Editar Persona
                                </button>
                              }

                              @if (permitted("academico.organizacion.ver")) {
                                <a routerLink="/academico/evaluacion-docente/preparacion"
                                  [queryParams]="{ id_formador: person.id_registro }"
                                  class="rounded-lg border px-3 py-2 font-semibold text-[#611232]">
                                  Modificar asignaciones y consultar evaluaciones
                                </a>
                              }

                              @if (permitted("academico.horarios.ver")) {
                                <a routerLink="/academico/organizacion/horarios"
                                  class="rounded-lg border px-3 py-2 font-semibold text-[#611232]">
                                  Gestionar horarios académicos
                                </a>
                              }

                              @if (permitted("personas.ver") &&
                                (permitted("personas.baja") ||
                                 permitted("personas.reingreso"))) {
                                <a routerLink="/personas"
                                  class="rounded-lg border px-3 py-2 font-semibold text-[#611232]">
                                  Baja o reingreso institucional
                                </a>
                              }
                            </div>

                            @if (editBusy()) {
                              <p role="status">Procesando edición...</p>
                            } @else if (editOriginal() !== null && canEditPerson()) {
                              <siga-editor-persona
                                [form]="personForm"
                                [errorMessage]="editError()"
                                [nombresError]="editErrors().nombres"
                                [apellidosError]="editErrors().apellidos"
                                [fechaNacimientoError]="editErrors().fechaNacimiento"
                                (submitRequested)="savePerson()"
                                (cancelRequested)="closeEditor()" />
                            } @else if (editError()) {
                              <p role="alert" class="text-red-700">{{ editError() }}</p>
                            }

                            @if (detail.gestion.usuarios_visibles && permitted("usuarios.ver")) {
                              @if (detail.gestion.usuario; as account) {
                                <section class="space-y-3 rounded-xl border p-4">
                                  <h4 class="font-bold text-[#611232]">
                                    Cuenta institucional
                                  </h4>
                                  <p>{{ account.email }}</p>
                                  <p>Estado de acceso: {{ account.access_status }}</p>

                                  <div>
                                    <strong>Roles:</strong>
                                    @for (role of account.roles ?? []; track role.id) {
                                      <span class="mr-2">{{ role.name }}</span>
                                    } @empty {
                                      <span> Sin roles asignados</span>
                                    }
                                  </div>

                                  @if (detail.gestion.perfiles_visibles &&
                                     permitted("perfiles.ver")) {
                                    <div>
                                      <strong>Perfiles:</strong>
                                      @for (profile of account.perfiles; track profile.id) {
                                        <span class="mr-2">{{ profile.name }}</span>
                                      } @empty {
                                        <span> Sin perfiles asignados</span>
                                      }
                                    </div>
                                  }

                                  <div class="flex flex-wrap gap-2">
                                    <button type="button"
                                      [disabled]="managementBusy()"
                                      (click)="showAccess.set(!showAccess())"
                                      class="rounded-lg border px-3 py-2 font-semibold text-[#611232]">
                                      Bloqueo, suspensión y acceso
                                    </button>

                                    @if (permitted("usuarios.asignar_roles") ||
                                         permitted("usuarios.retirar_roles")) {
                                      <a routerLink="/usuarios"
                                        class="rounded-lg border px-3 py-2 font-semibold text-[#611232]">
                                        Cambiar roles en Usuarios
                                      </a>
                                    }

                                    @if (permitted("perfiles.ver")) {
                                      <a routerLink="/usuarios/perfiles-permisos"
                                        class="rounded-lg border px-3 py-2 font-semibold text-[#611232]">
                                        Administrar perfiles y permisos
                                      </a>
                                    }
                                  </div>

                                  @if (showAccess()) {
                                    <p class="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
                                      Estas restricciones afectan el acceso institucional
                                      completo de la cuenta, no solamente su función docente.
                                    </p>
                                    <siga-panel-acceso
                                      [user]="account"
                                      [roles]="account.roles ?? []"
                                      [blocked]="editBusy()"
                                      (busy)="accessBusy.set($event)"
                                      (changed)="accessChanged($event)" />
                                  }
                                </section>
                              } @else {
                                <p>Esta Persona no tiene una cuenta institucional.</p>
                                @if (permitted("usuarios.crear")) {
                                  <a routerLink="/usuarios/registro"
                                     class="font-semibold text-[#611232] underline">
                                    Registrar usuario institucional
                                  </a>
                                }
                              }
                            }

                            <p class="text-xs text-gray-600">
                              La modificación de asignaciones conserva los registros
                              existentes. No se elimina físicamente al docente.
                            </p>
                          }
                        </section>
                      </td>
                    </tr>
                  }
                }
              </tbody>
            </table>
          </div>

          @if (visibleRows().length === 0) {
            <p role="status" class="py-4 text-sm text-gray-600">
              No hay registros visibles con los filtros aplicados en esta página.
            </p>
          }
        }

        <div class="mt-5 flex justify-end gap-3">
          <button
            type="button"
            [disabled]="loading() || managementBusy() || page() <= 1"
            (click)="goToPage(page() - 1)"
            class="rounded-lg border border-gray-300 px-4 py-2 disabled:opacity-50"
          >
            Anterior
          </button>

          <button
            type="button"
            [disabled]="loading() || managementBusy() || page() >= lastPage()"
            (click)="goToPage(page() + 1)"
            class="rounded-lg border border-gray-300 px-4 py-2 disabled:opacity-50"
          >
            Siguiente
          </button>
        </div>
      </section>
    </main>
  `,
})
export class AcademicFormadoresConsultaPageComponent {
  private readonly docentes = inject(DocentesService);
  private readonly destroyRef = inject(DestroyRef);

  private readonly context = inject(AUTHENTICATION_CONTRACT);
  private readonly personService = inject(PersonService);

  readonly selectedTrainer = signal<Trainer | null>(null);
  readonly management = signal<TrainerManagement | null>(null);
  readonly managementLoading = signal(false);
  readonly managementError = signal("");
  readonly managementNotice = signal("");
  readonly showAccess = signal(false);
  readonly accessBusy = signal(false);

  private readonly editor = inject(PERSON_EDITOR);
  readonly personForm = this.editor.createPersonForm();
  readonly editOriginal = signal<PersonFormValue | null>(null);
  readonly editBusy = signal(false);
  readonly editError = signal<string | null>(null);
  readonly editErrors = signal<PersonFormValidationErrors>({
    nombres: null,
    apellidos: null,
    fechaNacimiento: null,
  });

  readonly managementBusy = computed(() =>
    this.managementLoading() || this.editBusy() || this.accessBusy()
  );

  permitted(permission: string): boolean {
    return this.context.hasPermission(permission);
  }

  canRegister(): boolean {
    return this.permitted("academico.formadores.registrar");
  }

  canEditPerson(): boolean {
    return this.permitted("personas.ver") &&
      this.permitted("personas.actualizar");
  }

  closeEditor(): void {
    if (this.editBusy()) return;
    this.editOriginal.set(null);
    this.editError.set(null);
    this.editErrors.set({
      nombres: null,
      apellidos: null,
      fechaNacimiento: null,
    });
    this.personForm.reset();
  }

  closeManagement(): void {
    if (this.managementBusy()) return;
    this.closeEditor();
    this.showAccess.set(false);
    this.selectedTrainer.set(null);
    this.management.set(null);
    this.managementError.set("");
  }

  async openManagement(trainer: Trainer): Promise<void> {
    if (this.managementBusy()) return;

    this.closeManagement();
    this.selectedTrainer.set(trainer);
    this.managementLoading.set(true);

    try {
      const detail = await firstValueFrom(
        this.docentes.detalle<TrainerManagement>("/" +
          encodeURIComponent(trainer.id_registro), { params: { gestion: "1" } }),
      );

      const account = detail.gestion.usuario;

      if (
        detail.data.id_registro !== trainer.id_registro ||
        detail.data.id_persona !== trainer.id_persona ||
        (account !== null && account.id_persona !== trainer.id_persona)
      ) {
        this.managementError.set(
          "La identidad consultada no corresponde al docente seleccionado.",
        );
        return;
      }

      this.management.set(detail);

    } catch {
      this.managementError.set(
        "No fue posible consultar la gestión institucional del docente.",
      );
    } finally {
      this.managementLoading.set(false);
    }
  }

  async startEdit(): Promise<void> {
    const trainer = this.selectedTrainer();

    if (!trainer || !this.management() ||
        !this.canEditPerson() || this.managementBusy()) return;

    this.closeEditor();
    this.showAccess.set(false);
    this.editBusy.set(true);

    try {
      const person = await firstValueFrom(
        this.personService.find(trainer.id_persona),
      );

      if (person.id_persona !== trainer.id_persona ||
          this.selectedTrainer()?.id_registro !== trainer.id_registro ||
          !this.canEditPerson()) {
        throw new Error("IDENTIDAD_CAMBIADA");
      }

      this.personForm.setValue(academicPersonFormValue(person));
      this.editOriginal.set(this.editor.normalizePersonForm(this.personForm));

    } catch {
      this.editError.set("No fue posible consultar la Persona seleccionada.");
    } finally {
      this.editBusy.set(false);
    }
  }

  async savePerson(): Promise<void> {
    const trainer = this.selectedTrainer();
    const original = this.editOriginal();

    if (!trainer || !original || !this.canEditPerson() ||
        this.managementBusy()) return;

    this.editError.set(null);

    const values = this.editor.normalizePersonForm(this.personForm);
    const errors = this.editor.validatePersonForm(values, "edit");

    this.editErrors.set(errors);

    if (this.editor.personFormHasErrors(errors)) return;

    const previous = this.editor.personUpdateRequest(original);
    const proposed = this.editor.personUpdateRequest(values);

    const changed = Object.entries(proposed).filter(
      ([key, value]) =>
        value !== previous[key as keyof PersonUpdateRequest],
    );

    if (changed.length === 0) {
      this.editError.set("No hay cambios que guardar.");
      return;
    }

    this.editBusy.set(true);
    let saved = false;

    try {
      const latest = await firstValueFrom(
        this.personService.find(trainer.id_persona),
      );

      if (latest.id_persona !== trainer.id_persona ||
          this.selectedTrainer()?.id_registro !== trainer.id_registro ||
          !this.canEditPerson()) {
        throw new Error("IDENTIDAD_CAMBIADA");
      }

      const current = academicPersonFormValue(latest);

      const stale = changed.some(([key]) => {
        const field = key as keyof PersonFormValue;
        return current[field].trim() !== original[field].trim();
      });

      if (stale) {
        this.editError.set(
          "Los datos cambiaron. Cancela y vuelve a consultar.",
        );
        return;
      }

      const updated = await firstValueFrom(
        this.personService.update(
          trainer.id_persona,
          Object.fromEntries(changed) as PersonUpdateRequest,
        ),
      );

      if (updated.id_persona !== trainer.id_persona) {
        throw new Error("RESPUESTA_NO_CONCILIADA");
      }

      saved = true;

    } catch (error) {
      const validation = this.editor.personFormValidationErrorsFromResponse(error);

      if (validation !== null) {
        this.editErrors.set(validation);
      } else {
        this.editError.set(
          "No se confirmó la actualización. Consulta el estado antes de repetir.",
        );
      }
    } finally {
      this.editBusy.set(false);
    }

    if (saved) {
      this.managementNotice.set("Datos de Persona actualizados correctamente.");
      this.closeManagement();
      this.load();
    }
  }

  accessChanged(response: UserAccessResponse): void {
    const trainer = this.selectedTrainer();
    const account = this.management()?.gestion.usuario;

    if (!trainer || !account ||
        response.id !== account.id ||
        response.id_persona !== trainer.id_persona) {
      this.managementError.set(
        "La operación requiere conciliación institucional.",
      );
      return;
    }

    this.managementNotice.set("Estado institucional de acceso actualizado.");
    void this.openManagement(trainer);
  }

  readonly searchText = signal("");
  readonly appliedSearch = signal("");
  readonly stateFilter = signal<StateFilter>("TODOS");
  readonly rows = signal<Trainer[]>([]);
  readonly page = signal(1);
  readonly lastPage = signal(1);
  readonly total = signal(0);
  readonly loading = signal(false);
  readonly error = signal("");

  readonly activePage = computed(
    () => this.rows().filter((r) => r.estatus_persona === "ACTIVO").length,
  );

  readonly inactivePage = computed(
    () => this.rows().filter((r) => r.estatus_persona !== "ACTIVO").length,
  );

  readonly visibleRows = computed(() => {
    const filter = this.stateFilter();

    return this.rows().filter((row) => {
      if (filter === "TODOS") return true;
      if (filter === "ACTIVO") return row.estatus_persona === "ACTIVO";
      return row.estatus_persona !== "ACTIVO";
    });
  });

  constructor() {
    this.initializeDocentesSearch();
    this.load();
  }

  updateSearch(event: Event): void {
    this.searchText.set((event.target as HTMLInputElement).value);
  }

  changeState(event: Event): void {
    if (this.managementBusy()) return;
    this.closeManagement();
    this.stateFilter.set(
      (event.target as HTMLSelectElement).value as StateFilter,
    );
  }

  search(): void {
    if (this.managementBusy() || this.loading()) return;
    this.appliedSearch.set(this.searchText().trim());
    this.page.set(1);
    this.load();
  }

  clear(): void {
    if (this.managementBusy() || this.loading()) return;
    this.searchText.set("");
    this.appliedSearch.set("");
    this.stateFilter.set("TODOS");
    this.page.set(1);
    this.load();
  }

  goToPage(next: number): void {
    if (next < 1 || next > this.lastPage() ||
        this.loading() || this.managementBusy()) return;
    this.page.set(next);
    this.load();
  }

  fullName(person: Trainer): string {
    return [
      person.nombres,
      person.apellido_paterno,
      person.apellido_materno,
    ].filter(Boolean).join(" ");
  }


  private readonly docentesRequests =
    new DocentesSubject<DocentesObservable<unknown>>();

  private initializeDocentesSearch(): void {
    this.docentesRequests.pipe(
      docentesSwitchMap(operation => operation),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe();
  }

private load(): void {
    if (this.managementBusy()) return;
    this.closeManagement();
    this.loading.set(true);
    this.error.set("");



    this.docentesRequests.next(this.docentes.listar<TrainerListing>(`?page=${this.page()}&per_page=20` +
      `&q=${encodeURIComponent(this.appliedSearch())}`)
      .pipe(takeUntilDestroyed(this.destroyRef)).pipe(docentesTap({
        next: (response) => {
          this.rows.set(response.data);
          this.total.set(response.meta.total);
          this.page.set(response.meta.current_page);
          this.lastPage.set(Math.max(1, response.meta.last_page));
          this.loading.set(false);
        },
        error: (response: HttpErrorResponse) => {
          this.rows.set([]);
          this.total.set(0);
          this.error.set(
            typeof response.error?.message === "string"
              ? response.error.message
              : "No fue posible consultar el directorio.",
          );
          this.loading.set(false);
        },
      }), docentesCatchError(() => DOCENTES_EMPTY)));
  }
}

function academicPersonFormValue(
  person: AcademicPersonDetail
): PersonFormValue {
  const raw = person.fecha_nacimiento;
  let date = "";

  if (typeof raw === "string") {
    const match =
      /^(\d{4})-(\d{2})-(\d{2})(?:$|T)/.exec(raw);

    if (match) {
      const year = Number(match[1]);
      const month = Number(match[2]);
      const day = Number(match[3]);

      const leap =
        year % 400 === 0 ||
        (year % 4 === 0 && year % 100 !== 0);

      const days = [
        31, leap ? 29 : 28, 31, 30, 31, 30,
        31, 31, 30, 31, 30, 31
      ];

      const maximum = days[month - 1];

      if (
        month >= 1 &&
        month <= 12 &&
        maximum !== undefined &&
        day >= 1 &&
        day <= maximum
      ) {
        date = raw.slice(0, 10);
      }
    }
  }

  return {
    nombres: person.nombres,
    apellido_paterno: person.apellido_paterno ?? "",
    apellido_materno: person.apellido_materno ?? "",
    fecha_nacimiento: date,
    sexo: person.sexo ?? "",
    estado_civil: person.estado_civil ?? ""
  };
}
