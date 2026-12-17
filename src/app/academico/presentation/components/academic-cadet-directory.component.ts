import { HttpClient, HttpParams } from "@angular/common/http";
import { AcademicCadetLifecycleComponent } from "./academic-cadet-lifecycle.component";
import { RouterLink } from "@angular/router";
import {
  Component,
  computed,
  EventEmitter,
  inject,
  OnInit,
  Output,
  signal,
} from "@angular/core";
import { AuthContextService } from "../../../auth/auth-context.service";
import { PersonService } from "../../../personas/person.service";
import type { PersonUpdateRequest } from "../../../personas/person.models";
import {
  createPersonForm,
  normalizePersonForm,
  personFormValueFromDetail,
  personFormHasErrors,
  personFormValidationErrorsFromResponse,
  personUpdateRequest,
  validatePersonForm,
  type PersonFormValue,
  type PersonFormValidationErrors,
} from "../../../personas/presentation/forms/person-form";
import {
  PersonaEditFormComponent,
} from "../../../personas/presentation/organisms/persona-edit-form/persona-edit-form.component";
import { firstValueFrom } from "rxjs";

interface CatalogRole {
  code: string;
  name: string;
}

interface CadetAccount {
  id: number;
  correo: string;
  estado_acceso: string;
  roles: CatalogRole[];
  perfiles: CatalogRole[];
}

interface DirectoryCadet {
  id_incorporacion: string;
  id_persona: string;
  nombres: string;
  apellido_paterno: string | null;
  apellido_materno: string | null;
  estado_persona: string;
  matricula: string;
  id_cohorte: string;
  id_grupo: string;
  programa: string;
  generacion: number | string;
  anio: number;
  grupo: string;
  usuarios: CadetAccount[];
}

interface DirectoryCohort {
  id_cohorte: string;
  generacion: number | string;
  anio: number;
  programa: string;
}

interface DirectoryGroup {
  id_grupo: string;
  id_cohorte: string;
  grupo: string;
}

interface DirectoryResponse {
  data: DirectoryCadet[];
  meta: {
    total: number;
    current_page: number;
    last_page: number;
    per_page: number;
  };
  capacidades: {
    usuarios: boolean;
    perfiles: boolean;
  };
  catalogos: {
    cohortes: DirectoryCohort[];
    grupos: DirectoryGroup[];
  };
}

@Component({
  selector: "app-academic-cadet-directory",
  standalone: true,
  imports: [AcademicCadetLifecycleComponent, PersonaEditFormComponent, RouterLink],
  template: `
    <section
      data-testid="siga-cadetes-directorio"
      class="space-y-5 rounded-2xl border bg-white p-5"
      aria-labelledby="siga-directory-heading"
    >
      <div class="flex flex-wrap items-center justify-between gap-3">
        <h2
          id="siga-directory-heading"
          class="text-xl font-bold text-[#611232]"
        >
          Cadetes registrados
        </h2>

        <button
          type="button"
          data-testid="siga-cadetes-actualizar"
          class="rounded-lg border px-4 py-2 text-sm font-semibold text-[#611232] disabled:opacity-50"
          [disabled]="loading() || editBusy() || lifecycleBusy()"
          (click)="load(page())"
        >
          Actualizar listado
        </button>
      </div>

      <!-- SIGA-C1 | PCU-01-R01 -->
      <div data-testid="siga-pcu-nuevo"
           class="flex flex-wrap items-center gap-3 rounded-lg border bg-gray-50 p-4">
        <span class="font-semibold text-[#611232]">Nuevo cadete</span>

        @if (canCreateIndividual()) {
          <button
            type="button"
            data-testid="siga-pcu-nuevo-individual"
            class="rounded-lg bg-[#611232] px-4 py-2 font-semibold text-white disabled:opacity-50"
            [disabled]="editBusy()"
            (click)="newCadetRequested.emit('individual')">
            Nuevo individual
          </button>
        }

        @if (canCreateMassive()) {
          <button
            type="button"
            data-testid="siga-pcu-nuevo-masivo"
            class="rounded-lg border border-green-700 px-4 py-2 font-semibold text-green-800 disabled:opacity-50"
            [disabled]="editBusy()"
            (click)="newCadetRequested.emit('massive')">
            Nuevo masivo
          </button>
        }

        @if (!canCreateIndividual() && !canCreateMassive()) {
          <span class="text-sm text-gray-600">
            Sin autorización para registrar nuevos cadetes.
          </span>
        }
      </div>

      @if (editNotice()) {
        <p role="status"
           class="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-800">
          {{ editNotice() }}
        </p>
      }

      <form
        class="grid gap-3 md:grid-cols-2 xl:grid-cols-4"
        (submit)="$event.preventDefault(); load(1)"
      >
        <label class="block text-sm font-medium">
          Nombre o matricula
          <input
            #searchControl
            data-testid="siga-cadetes-busqueda"
            class="mt-1 w-full rounded-lg border p-2.5"
            maxlength="100"
            [value]="search()"
            (input)="search.set(searchControl.value)"
            placeholder="Buscar cadete"
          />
        </label>

        <label class="block text-sm font-medium">
          Generacion
          <select
            #cohortControl
            data-testid="siga-cadetes-filtro-generacion"
            class="mt-1 w-full rounded-lg border p-2.5"
            [value]="cohortId()"
            (change)="changeCohort(cohortControl.value)"
          >
            <option value="">Todas</option>

            @for (cohort of cohorts(); track cohort.id_cohorte) {
              <option [value]="cohort.id_cohorte">
                {{ cohort.programa }} - G{{ cohort.generacion }} - {{ cohort.anio }}
              </option>
            }
          </select>
        </label>

        <label class="block text-sm font-medium">
          Grupo
          <select
            #groupControl
            data-testid="siga-cadetes-filtro-grupo"
            class="mt-1 w-full rounded-lg border p-2.5 disabled:bg-gray-100"
            [disabled]="!cohortId()"
            [value]="groupId()"
            (change)="groupId.set(groupControl.value)"
          >
            <option value="">Todos</option>

            @for (group of filteredGroups(); track group.id_grupo) {
              <option [value]="group.id_grupo">
                {{ group.grupo }}
              </option>
            }
          </select>
        </label>

        @if (capabilities().usuarios) {
          <label class="block text-sm font-medium">
            Estado de cuenta
            <select
              #statusControl
              data-testid="siga-cadetes-filtro-acceso"
              class="mt-1 w-full rounded-lg border p-2.5"
              [value]="accessStatus()"
              (change)="accessStatus.set(statusControl.value)"
            >
              <option value="">Todos</option>
              <option value="HABILITADO">Habilitado</option>
              <option value="PENDIENTE">Pendiente</option>
              <option value="DESHABILITADO">Deshabilitado</option>
              <option value="SIN_USUARIO">Sin usuario</option>
            </select>
          </label>
        }

        <div class="flex flex-wrap gap-2 md:col-span-2 xl:col-span-4">
          <button
            type="submit"
            data-testid="siga-cadetes-aplicar-filtros"
            class="rounded-lg bg-[#611232] px-4 py-2 font-semibold text-white disabled:opacity-50"
            [disabled]="loading() || editBusy() || lifecycleBusy()"
          >
            Buscar
          </button>

          <button
            type="button"
            class="rounded-lg border px-4 py-2"
            (click)="clear()"
            [disabled]="loading() || editBusy() || lifecycleBusy()"
          >
            Limpiar filtros
          </button>
        </div>
      </form>

      @if (error()) {
        <p
          role="alert"
          class="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800"
        >
          {{ error() }}
        </p>
      }

      @if (loading()) {
        <p role="status" class="text-sm text-gray-600">
          Consultando cadetes registrados...
        </p>
      } @else if (!error()) {
        <p
          role="status"
          data-testid="siga-cadetes-total"
          class="text-sm text-gray-600"
        >
          Total de registros: {{ total() }}
        </p>

        @if (rows().length === 0) {
          <p class="rounded-lg bg-gray-50 p-4 text-sm text-gray-600">
            No se encontraron cadetes con los filtros seleccionados.
          </p>
        } @else {
          <div class="overflow-x-auto rounded-lg border">
            <table
              data-testid="siga-cadetes-tabla"
              class="w-full min-w-[680px] text-left text-sm"
            >
              <thead class="bg-gray-50 text-gray-700">
                <tr>
                  <th scope="col" class="p-3">Cadete</th>
                  <th scope="col" class="p-3">Matricula</th>
                  <th scope="col" class="p-3">Generacion y grupo</th>
                  <th scope="col" class="p-3">Persona</th>

                  @if (capabilities().usuarios) {
                    <th scope="col" class="p-3">Usuario y estado</th>
                    <th scope="col" class="p-3">Roles</th>
                  }

                  @if (capabilities().perfiles) {
                    <th scope="col" class="p-3">Perfiles</th>
                  }
                  <th scope="col" class="p-3">Gestión</th>
                </tr>
              </thead>

              <tbody>
                @for (cadet of rows(); track cadet.id_incorporacion) {
                  <tr
                    data-testid="siga-cadete-fila"
                    class="border-t align-top hover:bg-gray-50"
                  >
                    <td class="p-3 font-medium">
                      {{ fullName(cadet) }}
                    </td>

                    <td class="p-3">
                      {{ cadet.matricula }}
                    </td>

                    <td class="p-3">
                      <div>
                        {{ cadet.programa }} G{{ cadet.generacion }} - {{ cadet.anio }}
                      </div>
                      <div class="text-xs text-gray-600">
                        Grupo {{ cadet.grupo }}
                      </div>
                    </td>

                    <td class="p-3">
                      {{ cadet.estado_persona }}
                    </td>

                    @if (capabilities().usuarios) {
                      <td class="p-3">
                        @for (account of cadet.usuarios; track account.id) {
                          <div class="mb-2">
                            <div class="break-all">
                              {{ account.correo }}
                            </div>
                            <div class="mt-1 text-xs font-semibold text-[#611232]">
                              {{ account.estado_acceso }}
                            </div>
                          </div>
                        } @empty {
                          <span class="text-amber-800">
                            Sin usuario
                          </span>
                        }

                        @if (cadet.usuarios.length > 1) {
                          <p class="text-xs text-amber-800">
                            Cuenta multiple: requiere revision.
                          </p>
                        }
                      </td>

                      <td class="p-3">
                        @for (account of cadet.usuarios; track account.id) {
                          <div class="mb-2">
                            {{ catalogNames(account.roles) || "Sin rol" }}
                          </div>
                        } @empty {
                          <span class="text-gray-500">No aplica</span>
                        }
                      </td>
                    }

                    @if (capabilities().perfiles) {
                      <td class="p-3">
                        @for (account of cadet.usuarios; track account.id) {
                          <div class="mb-2">
                            {{ catalogNames(account.perfiles) || "Sin perfil" }}
                          </div>
                        } @empty {
                          <span class="text-gray-500">No aplica</span>
                        }
                      </td>
                    }
                    <td class="p-3">
                      <button
                        type="button"
                        data-testid="siga-pcu-gestionar"
                        class="rounded-lg border border-[#611232] px-3 py-2 text-sm font-semibold text-[#611232] disabled:opacity-50"
                        [attr.aria-expanded]="selectedId() === cadet.id_incorporacion"
                        [disabled]="loading() || editBusy() || lifecycleBusy()"
                        (click)="toggleManagement(cadet.id_incorporacion)">
                        {{ selectedId() === cadet.id_incorporacion ? "Cerrar" : "Gestionar" }}
                      </button>
                    </td>
                  </tr>

                  @if (selectedId() === cadet.id_incorporacion) {
                    <tr class="border-t bg-[#fbf8f7]">
                      <td [attr.colspan]="5 + (capabilities().usuarios ? 2 : 0) + (capabilities().perfiles ? 1 : 0)"
                          class="p-5">
                        <section data-testid="siga-pcu-acciones"
                                 class="space-y-4"
                                 aria-label="Administración del cadete seleccionado">

                          <div>
                            <h3 class="text-lg font-bold text-[#611232]">
                              {{ fullName(cadet) }}
                            </h3>
                            <p class="text-sm text-gray-700">
                              Matrícula {{ cadet.matricula }} ·
                              {{ cadet.programa }} G{{ cadet.generacion }} ·
                              Grupo {{ cadet.grupo }}
                            </p>
                          </div>

                          <div class="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">

                            <div class="rounded-lg border bg-white p-4">
                              <h4 class="font-semibold text-[#611232]">Editar</h4>
                              <p class="mt-2 text-sm text-gray-600">
                                Datos de Persona y datos asociados al rol.
                              </p>

                              @if (canEditPerson()) {
                                <button
                                  type="button"
                                  data-testid="siga-pcu-editar"
                                  class="mt-3 rounded-lg bg-[#611232] px-3 py-2 font-semibold text-white disabled:opacity-50"
                                  [disabled]="editBusy()"
                                  (click)="startEdit(cadet)">
                                  Editar Persona
                                </button>
                              } @else {
                                <p class="mt-3 text-xs text-gray-600">
                                  Sin permiso para editar Persona.
                                </p>
                              }

                              <!-- SIGA-C1 | PCU-03-R01 -->
                              @if (canConsultAcademic() && !editBusy()) {
                                <a
                                  data-testid="siga-pcu-editar-academico"
                                  [routerLink]="['/academico/organizacion/horarios']"
                                  [queryParams]="{
                                    pcu: 'editar',
                                    id_cohorte: cadet.id_cohorte,
                                    id_grupo: cadet.id_grupo
                                  }"
                                  class="mt-3 block rounded-lg border border-[#611232] px-3 py-2 text-sm font-semibold text-[#611232]">
                                  Editar datos académicos
                                </a>
                                <p class="mt-2 text-xs text-gray-600">
                                  Materias, horarios y evaluaciones docentes del grupo.
                                  No cambia la incorporación del cadete.
                                </p>
                              } @else if (!canConsultAcademic()) {
                                <p class="mt-3 text-xs text-gray-600">
                                  Sin permiso para consultar los horarios del grupo.
                                </p>
                              }

                              <p class="mt-3 text-xs text-gray-500">
                                Calificaciones individuales: integración pendiente.
                              </p>
                            </div>

                            <div class="rounded-lg border bg-white p-4">
                              <h4 class="font-semibold text-[#611232]">Eliminar</h4>
                              <p class="mt-2 text-sm text-gray-600">
                                Baja, bloqueo, suspensión temporal, reactivación y reingreso.
                              </p>
                              <app-academic-cadet-lifecycle
                                  [incorporationId]="cadet.id_incorporacion"
                                  [matricula]="cadet.matricula"
                                  [disabled]="editBusy()"
                                  (busyChange)="lifecycleBusy.set($event)" />
                            </div>

                            <div class="rounded-lg border bg-white p-4">
                              <h4 class="font-semibold text-[#611232]">Modificar</h4>
                              <p class="mt-2 text-sm text-gray-600">
                                Cambio de grupo, generación, horario,
                                adscripción o estado especial.
                              </p>
                              <p class="mt-3 text-xs font-medium text-amber-800">
                                Pendiente del flujo PCU-05.
                              </p>
                            </div>

                            <div class="rounded-lg border bg-white p-4">
                              <h4 class="font-semibold text-[#611232]">Cambiar</h4>
                              <p class="mt-2 text-sm text-gray-600">
                                Roles, permisos, perfiles y contextos.
                              </p>
                              <p class="mt-3 text-xs font-medium text-amber-800">
                                Pendiente del flujo PCU-06.
                              </p>
                            </div>

                          </div>

                          @if (editBusy()) {
                            <p role="status" class="text-sm text-gray-600">
                              Procesando información de Persona...
                            </p>
                          } @else if (editOriginal() !== null && canEditPerson()) {
                            <app-persona-edit-form
                              [form]="personForm"
                              [errorMessage]="editError()"
                              [nombresError]="editErrors().nombres"
                              [apellidosError]="editErrors().apellidos"
                              [fechaNacimientoError]="editErrors().fechaNacimiento"
                              (submitRequested)="savePerson()"
                              (cancelRequested)="closeEditor()" />
                          } @else if (editError()) {
                            <p role="alert" class="text-sm text-red-800">
                              {{ editError() }}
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

          <nav
            aria-label="Paginacion de cadetes"
            class="flex flex-wrap items-center justify-between gap-3"
          >
            <span class="text-sm text-gray-600">
              Pagina {{ page() }} de {{ lastPage() }}
            </span>

            <div class="flex gap-2">
              <button
                type="button"
                class="rounded-lg border px-4 py-2 disabled:opacity-40"
                [disabled]="loading() || editBusy() || lifecycleBusy() || page() <= 1"
                (click)="load(page() - 1)"
              >
                Anterior
              </button>

              <button
                type="button"
                class="rounded-lg border px-4 py-2 disabled:opacity-40"
                [disabled]="loading() || editBusy() || lifecycleBusy() || page() >= lastPage()"
                (click)="load(page() + 1)"
              >
                Siguiente
              </button>
            </div>
          </nav>
        }
      }
    </section>
  `,
})
export class AcademicCadetDirectoryComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly authContext = inject(AuthContextService);
  private readonly personService = inject(PersonService);
  private requestSequence = 0;

  @Output()
  readonly newCadetRequested =
    new EventEmitter<"individual" | "massive">();

  readonly selectedId = signal<string | null>(null);

  readonly selectedCadet = computed(() =>
    this.rows().find(
      row => row.id_incorporacion === this.selectedId(),
    ) ?? null,
  );

  readonly canCreateIndividual = computed(() => [
    "personas.ver",
    "personas.crear",
    "academico.organizacion.ver",
    "academico.participantes.registrar",
    "usuarios.crear",
    "usuarios.asignar_perfiles",
  ].every(permission => this.authContext.hasPermission(permission)));

  readonly canCreateMassive = computed(() => [
    "personas.ver",
    "personas.crear",
    "academico.organizacion.ver",
    "academico.participantes.ver",
    "academico.participantes.registrar",
  ].every(permission => this.authContext.hasPermission(permission)));

  readonly canEditPerson = computed(() =>
    this.authContext.hasPermission("personas.ver") &&
    this.authContext.hasPermission("personas.actualizar"),
  );

  readonly canConsultAcademic = computed(() =>
    this.authContext.hasPermission("academico.organizacion.ver") &&
    this.authContext.hasPermission("academico.horarios.ver"),
  );

  readonly personForm = createPersonForm();

  readonly editOriginal = signal<PersonFormValue | null>(null);
  readonly editBusy = signal(false);
  readonly lifecycleBusy = signal(false);
  readonly editError = signal<string | null>(null);
  readonly editNotice = signal<string | null>(null);

  readonly editErrors = signal<PersonFormValidationErrors>({
    nombres: null,
    apellidos: null,
    fechaNacimiento: null,
  });

  readonly rows = signal<DirectoryCadet[]>([]);
  readonly cohorts = signal<DirectoryCohort[]>([]);
  readonly groups = signal<DirectoryGroup[]>([]);

  readonly capabilities = signal({
    usuarios: false,
    perfiles: false,
  });

  readonly search = signal("");
  readonly cohortId = signal("");
  readonly groupId = signal("");
  readonly accessStatus = signal("");

  readonly total = signal(0);
  readonly page = signal(1);
  readonly lastPage = signal(1);
  readonly loading = signal(false);
  readonly error = signal("");

  readonly filteredGroups = computed(() =>
    this.groups().filter(
      group => group.id_cohorte === this.cohortId(),
    ),
  );

  ngOnInit(): void {
    void this.load(1);
  }

  toggleManagement(id: string): void {
    if (this.lifecycleBusy()) { return; }
    if (this.loading() || this.editBusy()) {
      return;
    }

    const previous = this.selectedId();

    this.closeEditor();
    this.editNotice.set(null);

    this.selectedId.set(previous === id ? null : id);
  }

  closeEditor(): void {
    if (this.editBusy()) {
      return;
    }

    this.personForm.reset();
    this.editOriginal.set(null);
    this.editError.set(null);

    this.editErrors.set({
      nombres: null,
      apellidos: null,
      fechaNacimiento: null,
    });
  }

  async startEdit(cadet: DirectoryCadet): Promise<void> {
    if (this.lifecycleBusy()) { return; }
    if (
      !this.canEditPerson() ||
      this.editBusy() ||
      this.selectedId() !== cadet.id_incorporacion
    ) {
      return;
    }

    this.closeEditor();
    this.editNotice.set(null);
    this.editBusy.set(true);

    try {
      const person = await firstValueFrom(
        this.personService.find(cadet.id_persona),
      );

      if (
        person.id_persona !== cadet.id_persona ||
        this.selectedId() !== cadet.id_incorporacion ||
        !this.canEditPerson()
      ) {
        this.editError.set(
          "La identidad seleccionada o los permisos cambiaron.",
        );
        return;
      }

      this.personForm.setValue(
        personFormValueFromDetail(person),
      );

      this.editOriginal.set(
        normalizePersonForm(this.personForm),
      );

    } catch {
      this.editError.set(
        "No fue posible consultar la Persona seleccionada.",
      );
    } finally {
      this.editBusy.set(false);
    }
  }

  async savePerson(): Promise<void> {
    if (this.lifecycleBusy()) { return; }
    const cadet = this.selectedCadet();
    const original = this.editOriginal();

    if (
      cadet === null ||
      original === null ||
      !this.canEditPerson() ||
      this.editBusy()
    ) {
      return;
    }

    this.editError.set(null);

    const values = normalizePersonForm(this.personForm);
    const errors = validatePersonForm(values, "edit");

    this.editErrors.set(errors);

    if (personFormHasErrors(errors)) {
      return;
    }

    const previous = personUpdateRequest(original);
    const proposed = personUpdateRequest(values);

    const changed = Object.entries(proposed).filter(
      ([key, value]) =>
        value !== previous[key as keyof PersonUpdateRequest],
    );

    if (changed.length === 0) {
      this.editError.set("No hay cambios que guardar.");
      return;
    }

    const payload = Object.fromEntries(
      changed,
    ) as PersonUpdateRequest;

    this.editBusy.set(true);

    let updated = false;

    try {
      const latest = await firstValueFrom(
        this.personService.find(cadet.id_persona),
      );

      if (
        latest.id_persona !== cadet.id_persona ||
        this.selectedId() !== cadet.id_incorporacion ||
        !this.canEditPerson()
      ) {
        this.editError.set(
          "La identidad seleccionada o los permisos cambiaron.",
        );
        return;
      }

      const current = personFormValueFromDetail(latest);

      const stale = changed.some(([key]) => {
        const field = key as keyof PersonFormValue;

        return current[field].trim() !== original[field].trim();
      });

      if (stale) {
        this.editError.set(
          "Los datos cambiaron desde que abriste el formulario. " +
          "Cancela y vuelve a consultar la Persona.",
        );
        return;
      }

      const result = await firstValueFrom(
        this.personService.update(
          cadet.id_persona,
          payload,
        ),
      );

      if (result.id_persona !== cadet.id_persona) {
        this.editError.set(
          "La respuesta requiere conciliación. No repitas la operación.",
        );
        return;
      }

      updated = true;

    } catch (error) {

      const validation =
        personFormValidationErrorsFromResponse(error);

      if (validation !== null) {
        this.editErrors.set(validation);
      } else {
        this.editError.set(
          "No fue posible confirmar la actualización. " +
          "Verifica el estado antes de volver a intentarlo.",
        );
      }

    } finally {
      this.editBusy.set(false);
    }

    if (updated) {
      this.closeEditor();

      this.editNotice.set(
        "Datos de Persona actualizados correctamente.",
      );

      await this.load(this.page());
    }
  }

  changeCohort(value: string): void {
    this.cohortId.set(value);
    this.groupId.set("");
  }

  clear(): void {
    this.search.set("");
    this.cohortId.set("");
    this.groupId.set("");
    this.accessStatus.set("");
    void this.load(1);
  }

  fullName(cadet: DirectoryCadet): string {
    return [
      cadet.nombres,
      cadet.apellido_paterno,
      cadet.apellido_materno,
    ].filter(Boolean).join(" ");
  }

  catalogNames(rows: CatalogRole[]): string {
    return rows.map(row => row.name || row.code).join(", ");
  }

  async load(requestedPage = 1): Promise<void> {
    if (this.lifecycleBusy()) { return; }
    if (this.editBusy()) {
      return;
    }

    this.closeEditor();
    this.selectedId.set(null);

    const sequence = ++this.requestSequence;

    this.loading.set(true);
    this.error.set("");

    let params = new HttpParams().set(
      "page",
      String(requestedPage),
    );

    if (this.search().trim()) {
      params = params.set("q", this.search().trim());
    }

    if (this.cohortId()) {
      params = params.set("id_cohorte", this.cohortId());
    }

    if (this.groupId()) {
      params = params.set("id_grupo", this.groupId());
    }

    if (this.capabilities().usuarios && this.accessStatus()) {
      params = params.set(
        "estado_acceso",
        this.accessStatus(),
      );
    }

    try {
      const response = await firstValueFrom(
        this.http.get<DirectoryResponse>(
          "/api/academico/cadetes",
          { params, withCredentials: true },
        ),
      );

      if (sequence !== this.requestSequence) {
        return;
      }

      this.rows.set(response.data);
      this.total.set(response.meta.total);
      this.page.set(response.meta.current_page);
      this.lastPage.set(Math.max(1, response.meta.last_page));

      this.capabilities.set(response.capacidades);

      this.cohorts.set(response.catalogos.cohortes);
      this.groups.set(response.catalogos.grupos);

      if (!response.capacidades.usuarios) {
        this.accessStatus.set("");
      }
    } catch (error) {
      if (sequence !== this.requestSequence) {
        return;
      }

      this.rows.set([]);
      this.total.set(0);
      this.page.set(1);
      this.lastPage.set(1);

      this.capabilities.set({
        usuarios: false,
        perfiles: false,
      });

      const status = (error as { status?: number }).status;

      this.error.set(
        status === 403
          ? "No cuentas con permisos para consultar el directorio de cadetes."
          : "No fue posible consultar los cadetes. Intenta actualizar el listado.",
      );
    } finally {
      if (sequence === this.requestSequence) {
        this.loading.set(false);
      }
    }
  }
}
