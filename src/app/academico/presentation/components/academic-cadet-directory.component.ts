import { HttpClient, HttpParams } from "@angular/common/http";
import { Component, computed, inject, OnInit, signal } from "@angular/core";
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
          [disabled]="loading()"
          (click)="load(page())"
        >
          Actualizar listado
        </button>
      </div>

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
            [disabled]="loading()"
          >
            Buscar
          </button>

          <button
            type="button"
            class="rounded-lg border px-4 py-2"
            (click)="clear()"
            [disabled]="loading()"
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
                  </tr>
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
                [disabled]="loading() || page() <= 1"
                (click)="load(page() - 1)"
              >
                Anterior
              </button>

              <button
                type="button"
                class="rounded-lg border px-4 py-2 disabled:opacity-40"
                [disabled]="loading() || page() >= lastPage()"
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
  private requestSequence = 0;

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
