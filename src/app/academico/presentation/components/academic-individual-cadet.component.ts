import { HttpClient, HttpErrorResponse } from "@angular/common/http";
import {
  Component,
  OnInit,
  computed,
  inject,
  signal
} from "@angular/core";
import { firstValueFrom, switchMap } from "rxjs";
import { AuthService } from "../../../auth/auth.service";

interface CatalogResponse<T> {
  data: T[];
  meta: {
    total: number;
    current_page: number;
    last_page: number;
  };
}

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
  anio: number;
}

interface Group {
  id_grupo: string;
  id_cohorte: string;
  codigo: string;
  especializacion: string | null;
}

interface CadetInput {
  rfc: string;
  nombres: string;
  apellido_paterno: string;
  apellido_materno: string;
  id_cohorte: string;
  id_grupo: string;
}

interface CadetPreview {
  estado: "PREVALIDADO_INDIVIDUAL";
  origen_registro: "INDIVIDUAL";
  persona_existente: boolean;
  usuario_existente: boolean;
  incorporacion_existente: boolean;
  matricula: string | null;
  matricula_por_emitir: boolean;
  revalidacion_en_confirmacion: boolean;
  activacion_disponible: boolean;
  persistido: false;
}

interface CadetResult {
  estado: "CADETE_REGISTRADO";
  origen_registro: "INDIVIDUAL";
  matricula: string;
  id_incorporacion: string;
  persona_creada: boolean;
  usuario_creado: boolean;
  usuario_reutilizado: boolean;
  perfil: "PERFIL_CADETE";
  perfil_asignado: boolean;
  roles_asignados: number;
  credenciales_entregadas: boolean;
  estado_acceso: string;
  credencial_inicial: {
    correo: string;
    password_inicial: string;
    mostrar_una_vez: true;
  } | null;
  persistido: true;
}

@Component({
  selector: "app-academic-individual-cadet",
  standalone: true,
  template: `
    <section
      class="space-y-4 rounded-2xl border bg-white p-5"
      data-testid="siga-cadete-individual-real">

      <h2 class="text-xl font-bold text-[#611232]">
        Agregar cadete individualmente
      </h2>

      <p class="text-sm text-gray-600">
        Registro institucional de Persona, incorporacion academica
        y Usuario funcional, con rol de cadete y entrega autorizada
        de credencial inicial.
      </p>

      @if (catalogLoading()) {
        <p role="status">Consultando organizacion academica...</p>
      }

      @if (catalogError(); as message) {
        <p role="alert" class="rounded-lg bg-red-50 p-3 text-red-800">
          {{ message }}
        </p>
        <button type="button"
          class="rounded-lg border px-3 py-2"
          (click)="loadCatalogs()"
          [disabled]="catalogLoading() || busy()">
          Actualizar catalogos
        </button>
      }

      <fieldset
        class="grid gap-3 md:grid-cols-2"
        [disabled]="busy() || uncertain() || result() !== null">

        <label class="text-sm">
          RFC *
          <input
            class="mt-1 w-full rounded-lg border p-2 uppercase"
            maxlength="13"
            autocomplete="off"
            data-testid="siga-cadete-rfc"
            aria-describedby="siga-cadete-rfc-ayuda"
            [attr.aria-invalid]="input().rfc.trim().length > 0 && !rfcValid() ? 'true' : null"
            [value]="input().rfc"
            (input)="edit('rfc', $any($event.target).value)" />

          <span
            id="siga-cadete-rfc-ayuda"
            class="mt-1 block text-xs text-gray-600">
            RFC de persona f&iacute;sica: 4 letras, 6 n&uacute;meros
            y 3 caracteres de homoclave.
          </span>

          @if (input().rfc.trim().length > 0 && !rfcValid()) {
            <span
              data-testid="siga-cadete-rfc-invalido"
              class="mt-1 block text-sm font-medium text-red-700">
              El RFC capturado no tiene un formato v&aacute;lido.
            </span>
          }
        </label>

        <label class="text-sm">
          Nombres *
          <input
            class="mt-1 w-full rounded-lg border p-2"
            maxlength="100"
            autocomplete="off"
            [value]="input().nombres"
            (input)="edit('nombres', $any($event.target).value)" />
        </label>

        <label class="text-sm">
          Apellido paterno
          <input
            class="mt-1 w-full rounded-lg border p-2"
            maxlength="100"
            [value]="input().apellido_paterno"
            (input)="edit('apellido_paterno', $any($event.target).value)" />
        </label>

        <label class="text-sm">
          Apellido materno
          <input
            class="mt-1 w-full rounded-lg border p-2"
            maxlength="100"
            [value]="input().apellido_materno"
            (input)="edit('apellido_materno', $any($event.target).value)" />
        </label>

        <label class="text-sm">
          Programa y generacion *
          <select
            class="mt-1 w-full rounded-lg border p-2"
            [value]="input().id_cohorte"
            (change)="edit('id_cohorte', $any($event.target).value)">

            <option value="">Seleccionar generacion</option>

            @for (cohort of cohorts(); track cohort.id_cohorte) {
              <option [value]="cohort.id_cohorte">
                {{ programName(cohort.id_programa) }}
                - G{{ cohort.numero }} - {{ cohort.anio }}
              </option>
            }
          </select>
        </label>

        <label class="text-sm">
          Grupo *
          <select
            class="mt-1 w-full rounded-lg border p-2"
            [disabled]="!input().id_cohorte"
            [value]="input().id_grupo"
            (change)="edit('id_grupo', $any($event.target).value)">

            <option value="">Seleccionar grupo</option>

            @for (group of availableGroups(); track group.id_grupo) {
              <option [value]="group.id_grupo">
                {{ group.codigo }}
              </option>
            }
          </select>
        </label>

      </fieldset>

      <div class="rounded-lg bg-gray-50 p-3 text-sm">
        <p class="font-semibold">Matricula institucional</p>
        <p>Se obtiene mediante el mecanismo oficial de SIGA.</p>
        <p>Se requiere al menos uno de los dos apellidos.</p>
      </div>

      @if (!result()) {
        <div class="flex flex-wrap items-center gap-3">

          <button
            type="button"
            data-testid="siga-cadete-registrar"
            class="rounded-lg bg-[#611232] px-5 py-3 font-semibold
              text-white hover:bg-[#4c0e27] disabled:opacity-50"
            [disabled]="!canStartRegistration()"
            (click)="prevalidate()">

            {{ busy() ? "Procesando..." : (preview() ? "Volver a validar" : "Registrar cadete") }}
          </button>

          <button
            type="button"
            data-testid="siga-cadete-limpiar"
            class="rounded-lg border px-4 py-3 font-medium"
            [disabled]="busy() || uncertain()"
            (click)="clear()">

            Limpiar formulario
          </button>

        </div>

        @if (!preview()) {
          <p class="text-sm text-gray-600">
            SIGA revisar&aacute; los datos antes de solicitar la confirmaci&oacute;n.
            No se guardar&aacute; nada hasta confirmar el registro.
          </p>
        }
      }

      @if (error(); as message) {
        <p role="alert" class="rounded-lg bg-red-50 p-3 text-red-800">
          {{ message }}
        </p>
      }

      @if (preview(); as check) {
        <div
          class="space-y-3 rounded-lg border border-[#611232] p-4"
          data-testid="siga-cadete-confirmacion">

          <h3 class="font-semibold text-[#611232]">
            Confirmar registro del cadete
          </h3>

          <p class="text-sm">
            Persona:
            {{ check.persona_existente ? "Reutilizar" : "Registrar nueva" }}
          </p>

          <p class="text-sm">
            Usuario:
            {{ check.usuario_existente ? "Reutilizar cuenta" : "Crear y habilitar cuenta de cadete" }}
          </p>

          <p class="text-sm">
            Incorporacion:
            {{ check.incorporacion_existente ? "Existente" : "Nueva" }}
          </p>

          <p class="text-sm">
            Matricula:
            {{ check.matricula ?? "Por emitir al confirmar" }}
          </p>

          <p class="text-sm">
            La prevalidacion no crea registros. El servidor
            volvera a comprobar todos los datos al confirmar.
          </p>

          <fieldset
            class="space-y-3"
            [disabled]="busy() || uncertain()">

            <label class="block text-sm">
              Contrase&ntilde;a del operador
              <input
                #password
                type="password"
                class="mt-1 w-full rounded-lg border p-2"
                autocomplete="current-password"
                (input)="passwordPresent.set(password.value.length > 0)" />
            </label>

            <label class="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                [checked]="declared()"
                (change)="declared.set($any($event.target).checked)" />

              Confirmo que los datos corresponden a un cadete real.
            </label>

            @if (!check.usuario_existente) {
              @if (check.activacion_disponible) {
                <label class="flex items-start gap-2 text-sm">
                  <input
                    type="checkbox"
                    data-testid="siga-cadete-entrega-autorizada"
                    [checked]="deliveryDeclared()"
                    (change)="deliveryDeclared.set($any($event.target).checked)" />

                  <span>
                    Autorizo la asignacion de ROL_CADETE,
                    la habilitacion de la cuenta y la entrega
                    presencial de su credencial inicial.
                  </span>
                </label>
              } @else {
                <p role="alert" class="rounded-lg bg-red-50 p-3 text-red-800">
                  Tu cuenta no cuenta con todos los permisos institucionales
                  necesarios para completar la activacion del nuevo cadete.
                </p>
              }
            }

            <button
              type="button"
              class="rounded-lg bg-[#611232] px-4 py-2 font-semibold
                text-white disabled:opacity-50"
              data-testid="siga-cadete-confirmar"
              [disabled]="!canConfirm()"
              (click)="confirm(password)">

              {{ check.usuario_existente ? "Confirmar registro" : "Registrar y habilitar cadete" }}
            </button>

          </fieldset>
        </div>
      }

      @if (result(); as saved) {
        <div
          class="space-y-3 rounded-lg border border-green-300 bg-green-50 p-4"
          data-testid="siga-cadete-resultado">

          <h3 class="font-bold">
            {{ saved.credenciales_entregadas
              ? "Cadete registrado y usuario habilitado"
              : "Registro institucional confirmado" }}
          </h3>

          <p>Matricula: {{ saved.matricula }}</p>

          <p>
            Persona:
            {{ saved.persona_creada ? "Creada" : "Reutilizada" }}
          </p>

          <p>
            Usuario:
            {{ saved.usuario_creado ? "Creado" : "Reutilizado" }}
          </p>

          <p>Estado de acceso: {{ saved.estado_acceso }}</p>
          <p>Perfil: {{ saved.perfil }}</p>

          @if (saved.credenciales_entregadas) {
            <p>Rol: ROL_CADETE</p>

            @if (saved.credencial_inicial; as credential) {
              <div
                class="space-y-3 rounded-lg border border-amber-400 bg-white p-4"
                data-testid="siga-cadete-credencial-inicial">

                <h4 class="font-semibold text-[#611232]">
                  Credencial inicial de acceso a SIGA
                </h4>

                <p class="text-sm">
                  Entrega personalmente esta credencial al cadete.
                  La contrasena no volvera a mostrarse.
                  No cierres la pantalla antes de entregarla.
                </p>

                <label class="block text-sm">
                  Usuario institucional
                  <input
                    readonly
                    autocomplete="off"
                    class="mt-1 w-full rounded-lg border p-2"
                    [value]="credential.correo" />
                </label>

                <label class="block text-sm">
                  Contrasena inicial
                  <input
                    readonly
                    autocomplete="off"
                    class="mt-1 w-full rounded-lg border p-2 font-mono"
                    [value]="credential.password_inicial" />
                </label>

                <button
                  type="button"
                  class="rounded-lg bg-[#611232] px-4 py-2 font-semibold text-white"
                  data-testid="siga-cadete-finalizar-entrega"
                  (click)="acknowledgeCredential()">

                  Confirmar entrega y ocultar credencial
                </button>
              </div>
            } @else {
              <p role="status" class="text-sm">
                La credencial inicial ha sido retirada de esta pantalla.
              </p>
            }
          } @else {
            <p class="text-sm">
              La cuenta existente conserva su estado de acceso.
              No se emitio una nueva credencial.
            </p>
          }

          <button
            type="button"
            class="rounded-lg border px-4 py-2 disabled:opacity-50"
            [disabled]="busy() || saved.credencial_inicial !== null"
            (click)="clear()">

            Registrar otro cadete
          </button>
        </div>
      }

    </section>
  `,
})
export class AcademicIndividualCadetComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);

  private readonly endpoint = "/api/academico/cadetes/individual";

  readonly input = signal<CadetInput>(this.emptyInput());

  readonly programs = signal<Program[]>([]);
  readonly cohorts = signal<Cohort[]>([]);
  readonly groups = signal<Group[]>([]);

  readonly catalogLoading = signal(false);
  readonly catalogError = signal<string | null>(null);

  readonly busy = signal(false);
  readonly uncertain = signal(false);
  readonly error = signal<string | null>(null);

  readonly declared = signal(false);
  readonly deliveryDeclared = signal(false);
  readonly passwordPresent = signal(false);

  readonly preview = signal<CadetPreview | null>(null);
  readonly result = signal<CadetResult | null>(null);

  readonly availableGroups = computed(() =>
    this.groups().filter(group =>
      group.id_cohorte === this.input().id_cohorte &&
      group.especializacion === null
    )
  );

  readonly rfcValid = computed(() =>
    /^[A-Z\u00D1&]{4}[0-9]{6}[A-Z0-9]{3}$/u.test(
      this.input().rfc.trim().toUpperCase()
    )
  );

  readonly validationProblems = computed(() => {
    const data = this.input();
    const problems: string[] = [];

    if (!this.rfcValid()) {
      problems.push(
        "Captura un RFC v\u00e1lido de 13 caracteres: " +
        "4 letras, 6 n\u00fameros y 3 caracteres de homoclave."
      );
    }

    if (!data.nombres.trim()) {
      problems.push("Captura los nombres del cadete.");
    }

    if (!data.apellido_paterno.trim() && !data.apellido_materno.trim()) {
      problems.push("Captura al menos un apellido.");
    }

    if (!this.cohorts().some(
      cohort => cohort.id_cohorte === data.id_cohorte
    )) {
      problems.push("Selecciona el programa y la generaci\u00f3n.");
    }

    if (!this.availableGroups().some(
      group => group.id_grupo === data.id_grupo
    )) {
      problems.push("Selecciona un grupo de la generaci\u00f3n.");
    }

    return problems;
  });

  readonly canStartRegistration = computed(() =>
    !this.busy() &&
    !this.uncertain() &&
    !this.catalogLoading() &&
    this.catalogError() === null &&
    this.result() === null
  );

  readonly canPreview = computed(() =>
    this.canStartRegistration() &&
    this.validationProblems().length === 0
  );

  readonly canConfirm = computed(() =>
    this.canPreview() &&
    this.preview() !== null &&
    this.declared() &&
    this.passwordPresent() &&
    (
      this.preview()?.usuario_existente === true ||
      (
        this.preview()?.activacion_disponible === true &&
        this.deliveryDeclared()
      )
    )
  );

  ngOnInit(): void {
    void this.loadCatalogs();
  }

  private emptyInput(): CadetInput {
    return {
      rfc: "",
      nombres: "",
      apellido_paterno: "",
      apellido_materno: "",
      id_cohorte: "",
      id_grupo: "",
    };
  }

  programName(id: string): string {
    const program = this.programs().find(
      item => item.id_programa === id
    );

    return program
      ? program.codigo + " - " + program.nombre
      : "Programa no identificado";
  }

  private async loadAll<T>(resource: string): Promise<T[]> {
    const rows: T[] = [];
    let page = 1;

    while (true) {
      const response = await firstValueFrom(
        this.http.get<CatalogResponse<T>>(
          "/api/academico/" + resource,
          {
            params: {
              per_page: "50",
              page: String(page),
            },
          }
        )
      );

      if (
        !Array.isArray(response.data) ||
        response.meta?.current_page !== page ||
        !Number.isInteger(response.meta?.last_page) ||
        response.meta.last_page < page
      ) {
        throw new Error("Respuesta de catalogo inconsistente.");
      }

      rows.push(...response.data);

      if (page >= response.meta.last_page) {
        break;
      }

      page++;
    }

    return rows;
  }

  async loadCatalogs(): Promise<void> {
    if (this.catalogLoading() || this.busy()) {
      return;
    }

    this.catalogLoading.set(true);
    this.catalogError.set(null);

    this.invalidatePreview();

    this.programs.set([]);
    this.cohorts.set([]);
    this.groups.set([]);

    this.input.update(data => ({
      ...data,
      id_cohorte: "",
      id_grupo: "",
    }));

    try {
      const [programs, cohorts, groups] = await Promise.all([
        this.loadAll<Program>("programas"),
        this.loadAll<Cohort>("cohortes"),
        this.loadAll<Group>("grupos"),
      ]);

      this.programs.set(programs);

      this.cohorts.set(
        cohorts.filter(cohort =>
          cohort.tipo === "G" &&
          programs.some(
            program => program.id_programa === cohort.id_programa
          )
        )
      );

      this.groups.set(groups);
    } catch {
      this.catalogError.set(
        "No fue posible consultar los catalogos institucionales."
      );
    } finally {
      this.catalogLoading.set(false);
    }
  }

  private invalidatePreview(): void {
    this.preview.set(null);
    this.declared.set(false);
    this.deliveryDeclared.set(false);
    this.passwordPresent.set(false);
  }

  edit(field: keyof CadetInput, value: string): void {
    if (this.busy() || this.uncertain() || this.result()) {
      return;
    }

    this.input.update(data => ({
      ...data,
      [field]: field === "rfc" ? value.toUpperCase() : value,
      ...(field === "id_cohorte" ? { id_grupo: "" } : {}),
    }));

    this.invalidatePreview();
    this.error.set(null);
  }

  private payload(): CadetInput {
    const data = this.input();

    return {
      ...data,
      rfc: data.rfc.trim().toUpperCase(),
      nombres: data.nombres.trim(),
      apellido_paterno: data.apellido_paterno.trim(),
      apellido_materno: data.apellido_materno.trim(),
    };
  }

  async prevalidate(): Promise<void> {
    if (!this.canStartRegistration()) {
      return;
    }

    if (!this.canPreview()) {
      this.error.set(this.validationProblems().join(" "));
      return;
    }

    this.invalidatePreview();
    this.error.set(null);
    this.busy.set(true);

    try {
      const response = await firstValueFrom(
        this.http.post<{ data: CadetPreview }>(
          this.endpoint + "/prevalidar",
          this.payload()
        )
      );

      const data = response.data;

      if (
        data?.estado !== "PREVALIDADO_INDIVIDUAL" ||
        data.persistido !== false ||
        data.origen_registro !== "INDIVIDUAL" ||
        typeof data.persona_existente !== "boolean" ||
        typeof data.usuario_existente !== "boolean" ||
        typeof data.incorporacion_existente !== "boolean" ||
        typeof data.activacion_disponible !== "boolean"
      ) {
        throw new Error("Prevalidacion inconsistente.");
      }

      this.preview.set(data);
    } catch (error) {
      this.error.set(this.errorMessage(error));
    } finally {
      this.busy.set(false);
    }
  }

  async confirm(passwordInput: HTMLInputElement): Promise<void> {
    if (!this.canConfirm() || !passwordInput.value) {
      return;
    }

    const activate = this.preview()?.usuario_existente === false;

    if (!window.confirm(
      activate
        ? "Autorizar registro, habilitacion y entrega presencial de credencial de este cadete real?"
        : "Autorizar el registro institucional de este cadete real?"
    )) {
      return;
    }

    const password = passwordInput.value;

    passwordInput.value = "";
    this.passwordPresent.set(false);

    this.busy.set(true);
    this.error.set(null);

    let submitted = false;

    try {
      const response = await firstValueFrom(
        this.auth.reauthenticate(password).pipe(
          switchMap(() => {
            submitted = true;

            return this.http.post<{ data: CadetResult }>(
              this.endpoint,
              {
                ...this.payload(),
                confirmacion: "INCORPORAR_CADETE_REAL",
                declaracion_origen: "DATOS_INSTITUCIONALES_REALES",
                activar_cuenta: activate,
                ...(activate ? {
                  entrega_presencial_confirmada: true,
                } : {}),
              }
            );
          })
        )
      );

      const data = response.data;

      if (
        data?.estado !== "CADETE_REGISTRADO" ||
        data.persistido !== true ||
        data.origen_registro !== "INDIVIDUAL" ||
        !data.matricula ||
        !data.id_incorporacion ||
        data.perfil !== "PERFIL_CADETE" ||
        data.usuario_creado !== activate ||
        data.usuario_reutilizado !== !activate ||
        data.roles_asignados !== (activate ? 1 : 0) ||
        data.credenciales_entregadas !== activate ||
        typeof data.estado_acceso !== "string" ||
        (
          activate
            ? (
                data.estado_acceso !== "HABILITADO" ||
                data.credencial_inicial?.mostrar_una_vez !== true ||
                data.credencial_inicial?.correo !==
                  data.matricula.toLowerCase() + "@institucion.mx" ||
                typeof data.credencial_inicial?.password_inicial !== "string" ||
                !/^[a-f0-9]{40}$/.test(
                  data.credencial_inicial?.password_inicial ?? ""
                )
              )
            : data.credencial_inicial !== null
        )
      ) {
        throw new Error("Confirmacion inconsistente.");
      }

      this.result.set(data);
      this.invalidatePreview();

    } catch (error) {
      const status = error instanceof HttpErrorResponse
        ? error.status
        : 0;

      if (
        submitted &&
        ![401, 403, 419, 422, 423].includes(status)
      ) {
        this.uncertain.set(true);
        this.invalidatePreview();

        this.error.set(
          "No pudo comprobarse el resultado del registro. " +
          "Concilia la incorporacion antes de volver a enviarla."
        );
      } else {
        this.error.set(this.errorMessage(error));
        this.invalidatePreview();
      }
    } finally {
      this.busy.set(false);
    }
  }

  acknowledgeCredential(): void {
    if (
      this.busy() ||
      !this.result()?.credencial_inicial
    ) {
      return;
    }

    if (!window.confirm(
      "Confirma que entregaste la credencial. No volvera a mostrarse."
    )) {
      return;
    }

    this.result.update(value => value
      ? { ...value, credencial_inicial: null }
      : null
    );
  }

  clear(): void {
    if (
      this.busy() ||
      this.uncertain() ||
      this.result()?.credencial_inicial
    ) {
      return;
    }

    this.input.set(this.emptyInput());
    this.result.set(null);
    this.error.set(null);
    this.invalidatePreview();
  }

  private errorMessage(error: unknown): string {
    if (!(error instanceof HttpErrorResponse)) {
      return "No pudo verificarse la respuesta institucional.";
    }

    if (error.status === 422) {
      const errors = error.error?.errors;

      if (errors && typeof errors === "object") {
        const detail = Object.values(errors)
          .flat()
          .find(value => typeof value === "string");

        if (typeof detail === "string") {
          return detail.replace(/\s+en fila 1\b/gi, "");
        }
      }

      return "Los datos requieren revision institucional.";
    }

    switch (error.status) {
      case 401:
        return "La sesion no esta autenticada.";
      case 403:
        return "Faltan permisos institucionales.";
      case 419:
        return "La sesion o el token de seguridad ha caducado.";
      case 423:
        return "Se requiere reautenticacion institucional.";
      case 404:
        return "El servicio individual no esta disponible.";
      case 0:
        return "No se recibio respuesta del Backend.";
      default:
        return "No fue posible completar la operacion institucional.";
    }
  }
}