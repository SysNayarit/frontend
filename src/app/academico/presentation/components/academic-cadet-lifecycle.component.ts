import { HttpClient, HttpErrorResponse, HttpParams } from "@angular/common/http";
import {
  Component,
  DestroyRef,
  EventEmitter,
  inject,
  Input,
  OnInit,
  Output,
  signal,
} from "@angular/core";
import { firstValueFrom } from "rxjs";
import { AuthService } from "../../../auth/auth.service";
import { AuthContextService } from "../../../auth/auth-context.service";

type LifecycleAction =
  | "BAJA"
  | "BLOQUEO"
  | "SUSPENSION"
  | "REACTIVACION"
  | "REINGRESO";

type LifecycleStatus =
  | "ACTIVO"
  | "BAJA"
  | "BLOQUEADO"
  | "SUSPENDIDO";

interface LifecycleState {
  id_incorporacion: string;
  revision: number;
  estado_registrado: LifecycleStatus;
  estado_efectivo: LifecycleStatus;
  estado_persona: string;
  suspension_hasta: string | null;
  ultimo_evento: string | null;
  registrado_en: string | null;
  capacidades: Record<LifecycleAction, boolean>;
  acciones_disponibles: LifecycleAction[];
  historial_disponible: boolean;
}

interface LifecycleEvent {
  id_evento: string;
  id_incorporacion: string;
  revision: number;
  accion: LifecycleAction;
  estado_anterior: LifecycleStatus;
  estado_anterior_efectivo: LifecycleStatus;
  estado_nuevo: LifecycleStatus;
  suspension_anterior_hasta: string | null;
  suspension_hasta: string | null;
  motivo: string;
  registrado_por: string;
  registrado_en: string;
}

interface LifecycleResponse {
  data: LifecycleState;
}

interface LifecycleMutationResponse extends LifecycleResponse {
  evento: LifecycleEvent;
}

interface LifecycleHistoryResponse {
  estado: LifecycleState;
  data: LifecycleEvent[];
  meta: {
    total: number;
    current_page: number;
    last_page: number;
    per_page: number;
  };
}

@Component({
  selector: "app-academic-cadet-lifecycle",
  standalone: true,
  template: `
    <section
      data-testid="siga-pcu-ciclo-vida"
      class="mt-4 space-y-3"
      aria-label="Ciclo de vida académico"
    >
      @if (!canRead()) {
        <p class="text-sm text-gray-600">
          Sin permisos para consultar el ciclo de vida académico.
        </p>
      } @else {
        <button
          type="button"
          data-testid="siga-pcu-ciclo-actualizar"
          class="rounded-lg border px-3 py-2 text-sm font-semibold text-[#611232] disabled:opacity-40"
          [disabled]="busy() || loading() || disabled"
          (click)="refresh()">
          Consultar estado académico
        </button>

        @if (loading()) {
          <p role="status" class="text-sm text-gray-600">
            Consultando estado...
          </p>
        }

        @if (notice()) {
          <p
            role="status"
            class="rounded-lg bg-green-50 p-3 text-sm text-green-800"
            data-testid="siga-pcu-ciclo-exito">
            {{ notice() }}
          </p>
        }

        @if (error()) {
          <p
            role="alert"
            class="rounded-lg bg-red-50 p-3 text-sm text-red-800"
            data-testid="siga-pcu-ciclo-error">
            {{ error() }}
          </p>
        }

        @if (state(); as record) {
          <div class="space-y-1 rounded-lg border bg-gray-50 p-3 text-sm">
            <p>
              Estado académico:
              <strong data-testid="siga-pcu-estado-academico">
                {{ labelStatus(record.estado_efectivo) }}
              </strong>
            </p>

            @if (record.estado_registrado !== record.estado_efectivo) {
              <p class="text-xs text-gray-600">
                Último estado registrado:
                {{ labelStatus(record.estado_registrado) }}.
                La vigencia actual procede del servidor.
              </p>
            }

            <p>Persona: {{ record.estado_persona }}</p>
            <p>Revisión: {{ record.revision }}</p>

            @if (record.suspension_hasta) {
              <p>Vencimiento registrado: {{ formatDate(record.suspension_hasta) }}</p>
            }
          </div>

          <p class="text-xs text-gray-600">
            Estas operaciones afectan la incorporación académica.
            No eliminan la Persona, matrícula, historial ni cuenta global.
          </p>

          <div class="flex flex-wrap gap-2">
            @for (option of actions; track option.action) {
              <button
                type="button"
                class="rounded-lg border px-3 py-2 text-sm font-semibold text-[#611232] disabled:cursor-not-allowed disabled:opacity-40"
                [attr.data-testid]="'siga-pcu-' + option.path"
                [disabled]="busy() || disabled || loading() || pending() !== null || !isAllowed(option.action, record)"
                (click)="selectAction(option.action)">
                {{ option.label }}
              </button>
            }
          </div>

          @if (pending(); as action) {
            <form
              data-testid="siga-pcu-ciclo-confirmacion"
              class="space-y-3 rounded-lg border border-amber-300 bg-amber-50 p-4"
              (submit)="$event.preventDefault(); execute(password)"
            >
              <h5 class="font-bold text-[#611232]">
                Confirmar {{ actionLabel(action) }}
              </h5>

              <p class="text-sm">
                Matrícula: <strong>{{ matricula }}</strong>.
                Revisión institucional: {{ record.revision }}.
              </p>

              <label class="block text-sm font-medium">
                Motivo institucional obligatorio
                <textarea
                  #reasonInput
                  data-testid="siga-pcu-ciclo-motivo"
                  maxlength="1000"
                  rows="3"
                  required
                  class="mt-1 w-full rounded-lg border bg-white p-2"
                  [disabled]="busy()"
                  [value]="reason()"
                  (input)="reason.set(reasonInput.value)"
                ></textarea>
              </label>

              @if (action === "SUSPENSION") {
                <label class="block text-sm font-medium">
                  Fin de suspensión (hora local del navegador)
                  <input
                    #untilInput
                    type="datetime-local"
                    required
                    data-testid="siga-pcu-ciclo-vencimiento"
                    class="mt-1 w-full rounded-lg border bg-white p-2"
                    [disabled]="busy()"
                    [value]="until()"
                    (input)="until.set(untilInput.value)"
                  />
                </label>
              }

              <label class="flex items-start gap-2 text-sm">
                <input
                  #acknowledge
                  type="checkbox"
                  required
                  [disabled]="busy()"
                  [checked]="confirmed()"
                  (change)="confirmed.set(acknowledge.checked)"
                  data-testid="siga-pcu-ciclo-autorizacion"
                />
                <span>
                  Confirmo que esta operación académica es real,
                  procede institucionalmente y debe quedar auditada.
                </span>
              </label>

              <label class="block text-sm font-medium">
                Contraseña de mi cuenta institucional
                <input
                  #password
                  type="password"
                  required
                  autocomplete="current-password"
                  data-testid="siga-pcu-ciclo-contrasena"
                  class="mt-1 w-full rounded-lg border bg-white p-2"
                  [disabled]="busy()"
                  (input)="passwordPresent.set(password.value.length > 0)"
                />
              </label>

              <div class="flex flex-wrap gap-2">
                <button
                  type="submit"
                  data-testid="siga-pcu-ciclo-ejecutar"
                  class="rounded-lg bg-[#611232] px-3 py-2 text-sm font-semibold text-white disabled:opacity-40"
                  [disabled]="!canExecute(record, action)">
                  {{ busy() ? "Procesando..." : "Confirmar operación" }}
                </button>

                <button
                  type="button"
                  class="rounded-lg border bg-white px-3 py-2 text-sm disabled:opacity-40"
                  [disabled]="busy()"
                  (click)="cancel()">
                  Cancelar
                </button>
              </div>
            </form>
          }

          @if (record.historial_disponible) {
            <button
              type="button"
              data-testid="siga-pcu-ciclo-historial"
              class="rounded-lg border px-3 py-2 text-sm font-semibold text-[#611232] disabled:opacity-40"
              [disabled]="busy() || disabled || historyLoading()"
              (click)="toggleHistory()">
              {{ historyOpen() ? "Cerrar historial" : "Ver historial académico" }}
            </button>
          }

          @if (historyOpen() && record.historial_disponible) {
            <section
              class="space-y-3 rounded-lg border p-3 text-sm"
              data-testid="siga-pcu-ciclo-historial-panel">

              @if (historyLoading()) {
                <p role="status">Consultando historial...</p>
              }

              @if (historyError()) {
                <p role="alert" class="text-red-800">
                  {{ historyError() }}
                </p>
              }

              @for (event of events(); track event.id_evento) {
                <article class="space-y-1 rounded-lg border p-3">
                  <p class="font-semibold text-[#611232]">
                    {{ actionLabel(event.accion) }} · Revisión {{ event.revision }}
                  </p>
                  <p>
                    {{ labelStatus(event.estado_anterior_efectivo) }}
                    → {{ labelStatus(event.estado_nuevo) }}
                  </p>
                  <p>{{ formatDate(event.registrado_en) }}</p>
                  <p class="whitespace-pre-wrap break-words">
                    Motivo: {{ event.motivo }}
                  </p>

                  @if (event.suspension_hasta) {
                    <p>Hasta: {{ formatDate(event.suspension_hasta) }}</p>
                  }
                </article>
              } @empty {
                @if (!historyLoading() && !historyError()) {
                  <p>Sin eventos registrados.</p>
                }
              }

              <nav class="flex flex-wrap items-center gap-2"
                   aria-label="Paginación del historial">
                <button
                  type="button"
                  class="rounded-lg border px-3 py-2 disabled:opacity-40"
                  [disabled]="historyLoading() || busy() || historyPage() <= 1"
                  (click)="loadHistory(historyPage() - 1)">
                  Anterior
                </button>

                <span>Página {{ historyPage() }} de {{ historyLastPage() }}</span>

                <button
                  type="button"
                  class="rounded-lg border px-3 py-2 disabled:opacity-40"
                  [disabled]="historyLoading() || busy() || historyPage() >= historyLastPage()"
                  (click)="loadHistory(historyPage() + 1)">
                  Siguiente
                </button>
              </nav>
            </section>
          }
        }
      }
    </section>
  `,
})
export class AcademicCadetLifecycleComponent implements OnInit {
  @Input({ required: true }) incorporationId!: string;
  @Input({ required: true }) matricula!: string;
  @Input() disabled = false;

  @Output() readonly busyChange = new EventEmitter<boolean>();

  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly authContext = inject(AuthContextService);
  private readonly destroyRef = inject(DestroyRef);

  private destroyed = false;
  private historySequence = 0;

  readonly state = signal<LifecycleState | null>(null);
  readonly loading = signal(false);
  readonly busy = signal(false);
  readonly error = signal("");
  readonly notice = signal("");

  readonly pending = signal<LifecycleAction | null>(null);
  readonly reason = signal("");
  readonly until = signal("");
  readonly confirmed = signal(false);
  readonly passwordPresent = signal(false);

  readonly historyOpen = signal(false);
  readonly historyLoading = signal(false);
  readonly historyError = signal("");
  readonly events = signal<LifecycleEvent[]>([]);
  readonly historyPage = signal(1);
  readonly historyLastPage = signal(1);

  readonly actions: ReadonlyArray<{
    action: LifecycleAction;
    path: string;
    label: string;
    permission: string;
  }> = [
    {
      action: "BAJA",
      path: "baja",
      label: "Baja académica",
      permission: "academico.cadetes.baja",
    },
    {
      action: "BLOQUEO",
      path: "bloqueo",
      label: "Bloquear",
      permission: "academico.cadetes.bloquear",
    },
    {
      action: "SUSPENSION",
      path: "suspension",
      label: "Suspender temporalmente",
      permission: "academico.cadetes.suspender",
    },
    {
      action: "REACTIVACION",
      path: "reactivacion",
      label: "Reactivar",
      permission: "academico.cadetes.reactivar",
    },
    {
      action: "REINGRESO",
      path: "reingreso",
      label: "Reingresar",
      permission: "academico.cadetes.reingreso",
    },
  ];

  constructor() {
    this.destroyRef.onDestroy(() => {
      this.destroyed = true;
      this.historySequence++;
      this.busyChange.emit(false);
    });
  }

  ngOnInit(): void {
    if (this.canRead()) {
      void this.refresh();
    }
  }

  private endpoint(): string {
    return "/api/academico/cadetes/" +
      encodeURIComponent(this.incorporationId) +
      "/ciclo-vida";
  }

  canRead(): boolean {
    return [
      "personas.ver",
      "academico.organizacion.ver",
      "academico.participantes.ver",
    ].every(permission => this.authContext.hasPermission(permission));
  }

  private validState(value: LifecycleState): boolean {
    return value !== null &&
      typeof value === "object" &&
      value.id_incorporacion === this.incorporationId &&
      Number.isSafeInteger(value.revision) &&
      value.revision >= 0 &&
      ["ACTIVO", "BAJA", "BLOQUEADO", "SUSPENDIDO"].includes(value.estado_efectivo) &&
      Array.isArray(value.acciones_disponibles) &&
      value.capacidades !== null &&
      typeof value.capacidades === "object";
  }

  isAllowed(action: LifecycleAction, state: LifecycleState): boolean {
    const option = this.actions.find(item => item.action === action);

    return this.canRead() &&
      option !== undefined &&
      this.authContext.hasPermission(option.permission) &&
      state.capacidades[action] === true &&
      state.acciones_disponibles.includes(action);
  }

  labelStatus(status: LifecycleStatus): string {
    const labels: Record<LifecycleStatus, string> = {
      ACTIVO: "Activo",
      BAJA: "Baja",
      BLOQUEADO: "Bloqueado",
      SUSPENDIDO: "Suspendido",
    };

    return labels[status] ?? "Estado no reconocido";
  }

  actionLabel(action: LifecycleAction): string {
    return this.actions.find(item => item.action === action)?.label ??
      "Operación académica";
  }

  formatDate(value: string): string {
    const date = new Date(value);

    if (!Number.isFinite(date.getTime())) {
      return "Fecha no disponible";
    }

    return new Intl.DateTimeFormat("es-MX", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(date);
  }

  private resetForm(): void {
    this.pending.set(null);
    this.reason.set("");
    this.until.set("");
    this.confirmed.set(false);
    this.passwordPresent.set(false);
  }

  private clearHistory(): void {
    this.historySequence++;
    this.historyOpen.set(false);
    this.historyLoading.set(false);
    this.historyError.set("");
    this.events.set([]);
    this.historyPage.set(1);
    this.historyLastPage.set(1);
  }

  async refresh(): Promise<void> {
    if (
      this.destroyed ||
      this.busy() ||
      this.loading() ||
      this.disabled ||
      !this.canRead()
    ) {
      return;
    }

    this.resetForm();
    this.clearHistory();
    this.state.set(null);
    this.error.set("");
    this.notice.set("");
    this.loading.set(true);

    try {
      const response = await firstValueFrom(
        this.http.get<LifecycleResponse>(
          this.endpoint(),
          { withCredentials: true },
        ),
      );

      if (this.destroyed || !this.canRead()) {
        return;
      }

      if (!response?.data || !this.validState(response.data)) {
        throw new Error("RESPUESTA_NO_CONCILIADA");
      }

      this.state.set(response.data);
    } catch (error) {
      if (!this.destroyed) {
        this.error.set(this.describeError(error));
      }
    } finally {
      this.loading.set(false);
    }
  }

  selectAction(action: LifecycleAction): void {
    const current = this.state();

    if (
      current === null ||
      this.pending() !== null ||
      this.busy() ||
      this.loading() ||
      this.disabled ||
      !this.isAllowed(action, current)
    ) {
      return;
    }

    this.resetForm();
    this.error.set("");
    this.notice.set("");
    this.pending.set(action);
  }

  cancel(): void {
    if (!this.busy()) {
      this.resetForm();
    }
  }

  private suspensionValid(): boolean {
    const value = new Date(this.until());

    return this.until().length > 0 &&
      Number.isFinite(value.getTime()) &&
      value.getTime() > Date.now();
  }

  canExecute(
    current: LifecycleState,
    action: LifecycleAction,
  ): boolean {
    return !this.disabled &&
      !this.busy() &&
      !this.loading() &&
      this.pending() === action &&
      this.isAllowed(action, current) &&
      this.reason().trim().length > 0 &&
      this.reason().trim().length <= 1000 &&
      this.confirmed() &&
      this.passwordPresent() &&
      (action !== "SUSPENSION" || this.suspensionValid());
  }

  async execute(passwordInput: HTMLInputElement): Promise<void> {
    const current = this.state();
    const action = this.pending();

    if (
      current === null ||
      action === null ||
      !this.canExecute(current, action) ||
      !passwordInput.value
    ) {
      return;
    }

    const option = this.actions.find(item => item.action === action);

    if (!option) {
      return;
    }

    const revision = current.revision;
    const target = this.incorporationId;
    const authRevision = this.authContext.revision;

    const payload: {
      revision: number;
      motivo: string;
      suspension_hasta?: string;
    } = {
      revision,
      motivo: this.reason().trim(),
    };

    if (action === "SUSPENSION") {
      payload.suspension_hasta =
        new Date(this.until()).toISOString();
    }

    const password = passwordInput.value;

    passwordInput.value = "";
    this.passwordPresent.set(false);

    this.error.set("");
    this.notice.set("");
    this.busy.set(true);
    this.busyChange.emit(true);

    let submitted = false;

    try {
      await firstValueFrom(
        this.auth.reauthenticate(password),
      );

      if (
        this.destroyed ||
        this.disabled ||
        this.incorporationId !== target ||
        this.pending() !== action ||
        this.state()?.revision !== revision ||
        this.authContext.revision !== authRevision ||
        !this.isAllowed(action, current)
      ) {
        if (!this.destroyed) {
          this.error.set(
            "El contexto o los permisos cambiaron. Consulta nuevamente el estado.",
          );
          this.state.set(null);
        }
        return;
      }

      submitted = true;

      const result = await firstValueFrom(
        this.http.post<LifecycleMutationResponse>(
          this.endpoint() + "/" + option.path,
          payload,
          { withCredentials: true },
        ),
      );

      if (this.destroyed) {
        return;
      }

      if (
        !result?.data ||
        !this.validState(result.data) ||
        result.data.revision !== revision + 1 ||
        result.evento?.id_incorporacion !== target ||
        result.evento?.revision !== result.data.revision ||
        result.evento?.accion !== action
      ) {
        throw new Error("RESPUESTA_NO_CONCILIADA");
      }

      this.state.set(result.data);
      this.clearHistory();
      this.notice.set(
        "Operación académica registrada y auditada correctamente.",
      );
    } catch (error) {
      if (this.destroyed) {
        return;
      }

      if (submitted) {
        this.state.set(null);
        this.clearHistory();
        this.error.set(
          this.describeError(error) +
          " Consulta el estado institucional antes de volver a intentar. " +
          "No se repetirá automáticamente la operación.",
        );
      } else {
        this.error.set(
          "No fue posible confirmar la reautenticación institucional. " +
          "No se envió la operación académica.",
        );
      }
    } finally {
      this.resetForm();
      this.busy.set(false);

      if (!this.destroyed) {
        this.busyChange.emit(false);
      }
    }
  }

  toggleHistory(): void {
    if (this.historyOpen()) {
      this.clearHistory();
      return;
    }

    if (
      !this.canRead() ||
      this.busy() ||
      this.disabled ||
      !this.state()?.historial_disponible
    ) {
      return;
    }

    this.historyOpen.set(true);
    void this.loadHistory(1);
  }

  async loadHistory(page: number): Promise<void> {
    if (
      this.destroyed ||
      !this.canRead() ||
      !this.state()?.historial_disponible ||
      this.historyLoading() ||
      this.busy() ||
      this.disabled
    ) {
      return;
    }

    const sequence = ++this.historySequence;

    this.historyLoading.set(true);
    this.historyError.set("");

    try {
      const result = await firstValueFrom(
        this.http.get<LifecycleHistoryResponse>(
          this.endpoint() + "/historial",
          {
            withCredentials: true,
            params: new HttpParams().set("page", String(page)),
          },
        ),
      );

      if (
        this.destroyed ||
        sequence !== this.historySequence ||
        !this.canRead()
      ) {
        return;
      }

      if (
        !result?.estado ||
        !this.validState(result.estado) ||
        !Array.isArray(result.data) ||
        !result.data.every(
          event => event.id_incorporacion === this.incorporationId,
        ) ||
        !Number.isSafeInteger(result.meta?.current_page) ||
        !Number.isSafeInteger(result.meta?.last_page)
      ) {
        throw new Error("HISTORIAL_NO_CONCILIADO");
      }

      if (result.estado.revision !== this.state()?.revision) {
        this.resetForm();
        this.state.set(result.estado);
        this.notice.set(
          "El estado académico cambió. Se actualizó la revisión institucional.",
        );
      }

      this.events.set(result.data);
      this.historyPage.set(result.meta.current_page);
      this.historyLastPage.set(Math.max(1, result.meta.last_page));
    } catch (error) {
      if (!this.destroyed && sequence === this.historySequence) {
        this.events.set([]);
        this.historyError.set(this.describeError(error));
      }
    } finally {
      if (sequence === this.historySequence) {
        this.historyLoading.set(false);
      }
    }
  }

  private describeError(error: unknown): string {
    if (!(error instanceof HttpErrorResponse)) {
      return "No fue posible conciliar la respuesta institucional.";
    }

    switch (error.status) {
      case 401:
        return "La sesión institucional requiere autenticación.";
      case 403:
        return "No existe autorización para esta operación.";
      case 404:
        return "La incorporación académica ya no está disponible.";
      case 409:
        return "La revisión académica cambió o existe una operación concurrente.";
      case 422:
        return "La transición o los datos enviados no fueron admitidos.";
      case 423:
        return "La operación requiere reautenticación institucional.";
      case 429:
        return "Se alcanzó el límite institucional de solicitudes.";
      default:
        return "No fue posible confirmar la respuesta del servidor.";
    }
  }
}
