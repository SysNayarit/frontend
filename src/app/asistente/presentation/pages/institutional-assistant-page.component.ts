import { HttpClient, HttpErrorResponse } from "@angular/common/http";
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  inject,
  signal,
} from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { RouterLink } from "@angular/router";
import { finalize, Subscription, firstValueFrom, fromEvent, takeUntil, timeout } from "rxjs";
import { captureVoicePcm } from "./assistant-voice-capture";

import { AuthContextService } from "../../../auth/auth-context.service";

interface AssistantArtifact {
  format: "lista" | "enunciado" | "grafica" | "reporte" | "imagen";
  title: string;
  rows: {label: string; value: number}[];
  max: number;
}

interface Evaluation {
  id_asignacion: string | null;
  materia: string | null;
  docente: string | null;
  estado: string;
  apertura_evaluacion: string | null;
  cierre_evaluacion: string | null;
}

interface AssistantResponse {
  estado: "RESUELTA" | "NO_RECONOCIDA";
  intencion: string | null;
  respuesta: string;
  ruta?: string;
  artefacto?: AssistantArtifact;
  data: {
    resultados: number;
    evaluaciones: Evaluation[];
  } | null;
}

interface ConversationTurn {
  question: string;
  answer: string | null;
  items: Evaluation[];
  route?: string;
  topic?: string;
  artifact?: AssistantArtifact;
}

@Component({
  selector: "app-institutional-assistant-page",
  standalone: true,
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section
      class="space-y-5 rounded-2xl bg-white p-5 shadow-lg ring-1 ring-black/5 sm:p-7"
      data-testid="institutional-assistant"
      aria-labelledby="assistant-title"
    >
      <header class="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p class="text-xs font-bold uppercase tracking-wider text-[#a57f2c]">
            SIGA | Consulta institucional
          </p>
          <h2 id="assistant-title"
              class="siga-title mt-2 text-2xl font-bold text-[#611232]">
            Asistente institucional
          </h2>
          <p class="mt-2 text-sm text-gray-600">
            Encuentra informacion y navega por los modulos autorizados de SIGA.
          </p>
        </div>

        <button type="button"
                class="siga-workspace-button"
                (click)="clear()">
          Limpiar conversacion
        </button>
      </header>

      @if (voiceActor() !== null) {
        <div class="rounded-xl border border-gray-200 p-4">
          <p class="mb-2 font-semibold text-[#611232]">Consulta por voz</p>
          <button type="button" class="siga-workspace-button"
                  [disabled]="voiceBusy() || pending()"
                  (click)="recordVoice()">
            Grabar voz (6 segundos)
          </button>
          @if (voiceBusy()) {
            <button type="button" class="siga-workspace-button"
                    (click)="cancelVoice()">Cancelar</button>
          }
          <p role="status" class="mt-2 text-sm">{{ voiceStatus() }}</p>
          @if (!authorized() && draft()) {
            <p class="mt-2 break-words text-sm">{{ draft() }}</p>
          }
        </div>
      }

      @if (!authorized()) {
        <p role="status"
           class="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm">
          Puedes transcribir tu voz. Las consultas academicas requieren permiso institucional.
        </p>
        <a routerLink="/inicio" class="siga-context-link">Volver al inicio</a>
      } @else {

        <div class="rounded-xl border border-[#e6d194]/60 bg-[#faf7f0] p-4">
          <p class="font-semibold text-[#611232]">
            Hola. Como puedo ayudarte?
          </p>
          <p class="mt-1 text-sm text-gray-600">
            Preguntame que puedo hacer o solicita abrir un modulo autorizado.
          </p>

          <div class="mt-3 flex flex-wrap gap-2">
            @for (question of suggestions(); track question) {
              <button
                type="button"
                class="siga-workspace-button"
                [disabled]="pending() || voiceBusy()"
                (click)="send(question)"
              >{{ question }}</button>
            }
          </div>
        </div>

        <div
          class="max-h-[32rem] space-y-4 overflow-y-auto rounded-xl border border-gray-200 p-4"
          role="log"
          aria-label="Conversacion con el asistente"
          aria-live="polite"
          [attr.aria-busy]="pending()"
        >
          @if (turns().length === 0) {
            <p class="text-center text-sm text-gray-500">
              Escribe una pregunta o selecciona una consulta sugerida.
            </p>
          }

          @for (turn of turns(); track $index) {
            <div class="flex justify-end">
              <article class="max-w-[90%] rounded-xl bg-[#611232] px-4 py-3 text-white">
                <p class="mb-1 text-xs font-semibold text-[#e6d194]">Tu</p>
                <p class="break-words text-sm">{{ turn.question }}</p>
              </article>
            </div>

            <article class="rounded-xl border border-gray-200 bg-[#f7f7f5] p-4">
              <p class="mb-2 text-xs font-bold uppercase text-[#611232]">
                Asistente SIGA
              </p>

              @if (turn.answer === null) {
                <p class="text-sm text-gray-600">Consultando SIGA...</p>
              } @else {
                <p class="whitespace-pre-line break-words text-sm">{{ turn.answer }}</p>

                @if (turn.artifact; as a) {
                  <div class="mt-4 rounded-xl border border-gray-200 bg-white p-3">

                    @if (a.format === "lista") {
                      <h3 class="font-bold">{{ a.title }}</h3>
                      <ul class="ml-5 mt-2 list-disc">
                        @for (item of a.rows; track $index) {
                          <li>{{ item.label }}: {{ item.value }}</li>
                        }
                      </ul>
                    }

                    @if (a.format === "grafica" || a.format === "imagen") {
                      <svg #graphic xmlns="http://www.w3.org/2000/svg"
                           [attr.viewBox]="'0 0 600 ' + (a.rows.length * 70 + 90)"
                           class="w-full" role="img"
                           [attr.aria-label]="a.title">
                        <rect width="600"
                              [attr.height]="a.rows.length * 70 + 90"
                              rx="12" fill="#faf7f0"/>
                        <text x="20" y="32" font-size="17"
                              font-weight="bold" fill="#611232">SIGA</text>
                        <text x="20" y="55" font-size="14"
                              fill="#444">{{ a.title }}</text>

                        @for (item of a.rows; track $index) {
                          <g [attr.transform]="'translate(20,' + (75 + $index * 70) + ')'">
                            @if (a.format === "grafica") {
                              <text x="0" y="15" font-size="14"
                                    fill="#333">{{ item.label }}</text>
                              <rect y="24" width="490" height="20"
                                    rx="5" fill="#e5e7eb"/>
                              <rect y="24" [attr.width]="490 * item.value / a.max"
                                    height="20" rx="5" fill="#611232"/>
                              <text x="505" y="40" font-size="16"
                                    fill="#333">{{ item.value }}</text>
                            } @else {
                              <rect width="560" height="58" rx="8"
                                    fill="#fff" stroke="#a57f2c"/>
                              <text x="16" y="34" font-size="16"
                                    fill="#611232">{{ item.label }}</text>
                              <text x="540" y="37" text-anchor="end"
                                    font-size="28" font-weight="bold"
                                    fill="#1e5b4f">{{ item.value }}</text>
                            }
                          </g>
                        }
                      </svg>

                      <button type="button" class="siga-workspace-button mt-3"
                              (click)="downloadGraphic(graphic)">
                        Descargar imagen SVG
                      </button>
                    } @else {
                      <button type="button" class="siga-workspace-button mt-3"
                              (click)="downloadReport(turn.answer, a)">
                        Descargar contenido
                      </button>
                    }
                  </div>
                }
                @if (turn.route) {
                  <a [routerLink]="turn.route" class="siga-context-link mt-3">
                    Abrir modulo
                  </a>
                }

                @if (turn.items.length > 0) {
                  <div class="mt-3 grid gap-2">
                    @for (item of turn.items; track $index) {
                      <article class="rounded-lg border border-gray-200 bg-white p-3">
                        <p class="font-semibold text-[#611232]">
                          {{ item.materia || "Materia no informada" }}
                        </p>
                        <p class="mt-1 text-sm text-gray-600">
                          {{ item.docente || "Docente no informado" }}
                        </p>
                        <p class="mt-2 text-xs font-bold text-[#1e5b4f]">
                          {{ item.estado }}
                        </p>
                        @if (item.cierre_evaluacion) {
                          <p class="mt-1 break-words text-xs text-gray-600">
                            Cierre: {{ item.cierre_evaluacion }}
                          </p>
                        }
                      </article>
                    }
                  </div>

                  <a
                    routerLink="/academico/mi-contexto"
                    class="siga-context-link mt-3"
                  >Abrir mi contexto y evaluaciones</a>
                }
              }
            </article>
          }
        </div>

        <form
          class="space-y-2"
          (submit)="$event.preventDefault(); send()"
        >
          <label for="assistant-message"
                 class="text-sm font-semibold text-[#611232]">
            Escribe tu consulta
          </label>

          <textarea
            id="assistant-message"
            data-testid="assistant-message"
            #message
            [value]="draft()"
            (input)="draft.set(message.value)"
            rows="2"
            maxlength="300"
            [disabled]="pending() || voiceBusy()"
            class="siga-focus block w-full resize-y rounded-xl border border-gray-300 p-3 text-sm"
            placeholder="Que materias me faltan por evaluar?"
          ></textarea>

          <div class="flex flex-wrap items-center justify-between gap-3">
            <p class="text-xs text-gray-500">{{ draft().length }}/300</p>

            <button
              type="submit"
              data-testid="assistant-send"
              [disabled]="pending() || voiceBusy() || !draft().trim()"
              class="siga-focus rounded-xl bg-[#611232] px-5 py-3 text-sm font-semibold text-white disabled:opacity-50"
            >
              {{ pending() ? "Consultando..." : "Enviar consulta" }}
            </button>
          </div>
        </form>

        <p class="text-xs leading-5 text-gray-500">
          Las respuestas proceden de consultas institucionales autorizadas.
          Esta conversacion no se almacena de forma persistente en el navegador.
        </p>
      }
    </section>
  `,
})
export class InstitutionalAssistantPageComponent {
  private readonly http = inject(HttpClient);
  private readonly context = inject(AuthContextService);
  private readonly destroyRef = inject(DestroyRef);

  private readonly history = signal<ConversationTurn[]>([]);
  private readonly owner = signal<number | null>(null);
  private request: Subscription | null = null;

  readonly draft = signal("");
  readonly pending = signal(false);
  readonly voiceBusy = signal(false);
  readonly voiceStatus = signal("");
  readonly voiceActor = computed(() => {
    const user = this.context.user();
    return user?.id ?? null;
  });
  private voiceOwner: number | null = null;
  private voiceJob: AbortController | null = null;

  readonly suggestions = computed(() => {
    const permissions = this.context.user()?.permissions ?? [];
    return [
      "Que puedes hacer?",
      "Que modulos tengo disponibles?",
      ...(permissions.includes("personas.ver") ? ["Buscar personas"] : []),
      ...(permissions.includes("academico.cadete.contexto.ver")
        ? ["Mis evaluaciones", "Que materias me faltan por evaluar?"] : []),
    ];
  });

  private readonly identity = computed(() => {
    const user = this.context.user();

    return user?.id ?? null;
  });

  readonly authorized = computed(() => this.identity() !== null);

  readonly turns = computed(() =>
    this.authorized() && this.owner() === this.identity()
      ? this.history()
      : [],
  );

  constructor() {
    this.destroyRef.onDestroy(() => this.cancelVoice());
    effect(() => {
      const voiceActor = this.voiceActor();
      if (voiceActor !== this.voiceOwner) {
        this.clear();
        this.voiceOwner = voiceActor;
      }
      const actor = this.identity();

      if (actor !== this.owner()) {
        this.clear();
        this.owner.set(actor);
      }
    });
  }

  cancelVoice(): void {
    this.voiceJob?.abort();
    this.voiceJob = null;
    this.voiceBusy.set(false);
    this.voiceStatus.set("");
  }

  async recordVoice(): Promise<void> {
    const actor = this.voiceActor();
    const revision = this.context.revision;
    if (actor === null || this.voiceBusy() || this.pending()) return;

    const job = new AbortController();
    this.voiceJob = job;
    this.voiceBusy.set(true);
    this.voiceStatus.set("Solicitando acceso al microfono...");

    const current = () =>
      !this.destroyRef.destroyed &&
      !job.signal.aborted &&
      this.voiceJob === job &&
      this.voiceActor() === actor &&
      this.context.revision === revision;

    try {
      const audio = await captureVoicePcm(job.signal, () => {
        if (current()) this.voiceStatus.set("Habla ahora, una sola vez.");
      });

      if (!current()) return;
      this.voiceStatus.set("Transcribiendo con Vosk local...");

      const result = await firstValueFrom(
        this.http.post<{texto: string}>(
          "/api/asistente/transcribir", audio,
          {headers: {"Content-Type": "application/octet-stream"}}
        ).pipe(
          timeout(35000),
          takeUntil(fromEvent(job.signal, "abort"))
        )
      );

      if (!current()) return;
      const text = result.texto?.trim();
      if (!text) throw new Error("Sin voz reconocida.");
      if (text.length > 300) throw new Error("Consulta demasiado extensa.");
      this.draft.set(text);
      this.voiceStatus.set("Revisa la transcripcion antes de enviar.");
    } catch {
      if (current()) this.voiceStatus.set(
        "No fue posible transcribir. Comprueba el microfono y tu sesion."
      );
    } finally {
      if (this.voiceJob === job) {
        this.voiceJob = null;
        this.voiceBusy.set(false);
      }
    }
  }

  private saveArtifact(content: string, type: string, name: string): void {
    const url = URL.createObjectURL(new Blob([content], {type}));
    const link = document.createElement("a");
    link.href = url;
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  downloadGraphic(graphic: Element): void {
    this.saveArtifact(
      new XMLSerializer().serializeToString(graphic),
      "image/svg+xml",
      "SIGA-indicadores.svg"
    );
  }

  downloadReport(answer: string | null, artifact: AssistantArtifact): void {
    if (!answer) return;
    const rows = artifact.format === "lista"
      ? "\n" + artifact.rows.map(r => `${r.label}: ${r.value}`).join("\n")
      : "";
    this.saveArtifact(
      answer + rows,
      "text/plain;charset=utf-8",
      "SIGA-" + artifact.format + ".txt"
    );
  }

  clear(): void {
    this.cancelVoice();
    this.request?.unsubscribe();
    this.request = null;
    this.history.set([]);
    this.draft.set("");
    this.pending.set(false);
  }

  send(value: string = this.draft()): void {
    const actor = this.identity();
    const message = value.trim();

    if (
      actor === null ||
      this.pending() ||
      this.voiceBusy() ||
      !message ||
      message.length > 300
    ) return;

    if (this.owner() !== actor) {
      this.clear();
      this.owner.set(actor);
    }

    const revision = this.context.revision;

    const previousTopic = this.turns().slice(-1)[0]?.topic;

    this.history.update(items => [
      ...items.slice(-9),
      { question: message, answer: null, items: [] },
    ]);

    this.draft.set("");
    this.pending.set(true);

    const isCurrent = () =>
      !this.destroyRef.destroyed &&
      this.identity() === actor &&
      this.owner() === actor &&
      this.context.revision === revision;

    const finish = (answer: string, items: Evaluation[] = [], route?: string, topic?: string, artifact?: AssistantArtifact) => {
      if (!isCurrent()) return;

      this.history.update(turns => {
        if (!turns.length) return turns;

        return [
          ...turns.slice(0, -1),
          { ...turns[turns.length - 1], answer, items, route, topic, artifact },
        ];
      });
    };

    this.request = this.http.post<AssistantResponse>(
      "/api/asistente/consultar",
      {
        mensaje: message,
        ...(["TOTAL_PERSONAS", "CONSULTAR_EVENTOS", "RESUMEN_COMBINADO"]
          .includes(previousTopic ?? "") ? { contexto: previousTopic } : {}),
      },
    ).pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.pending.set(false)),
    ).subscribe({
      next: response => {
        if (
          !response ||
          typeof response.respuesta !== "string" ||
          !["RESUELTA", "NO_RECONOCIDA"].includes(response.estado)
        ) {
          finish("La respuesta institucional no esta disponible.");
          return;
        }

        finish(
          response.respuesta,
          response.estado === "RESUELTA" &&
            Array.isArray(response.data?.evaluaciones)
            ? response.data.evaluaciones
            : [],
          ["/inicio", "/personas", "/usuarios", "/eventos/gestion",
           "/credenciales/institucionales/emitir",
           "/academico/organizacion"].includes(response.ruta ?? "")
            ? response.ruta : undefined,
          response.estado === "RESUELTA" &&
          ["TOTAL_PERSONAS", "CONSULTAR_EVENTOS", "RESUMEN_COMBINADO"]
            .includes(response.intencion ?? "")
            ? response.intencion ?? undefined : undefined,
          response.artefacto,
        );
      },
      error: (error: unknown) => {
        if (error instanceof HttpErrorResponse) {
          switch (error.status) {
            case 401:
              finish("Tu sesion institucional ha finalizado.");
              return;
            case 403:
              finish("No tienes permiso para realizar esta consulta.");
              return;
            case 419:
              finish("Tu sesion requiere una nueva autenticacion.");
              return;
            case 429:
              finish("Has realizado demasiadas consultas. Intenta mas tarde.");
              return;
            case 503:
              finish("La consulta institucional no esta disponible.");
              return;
          }
        }

        finish("No fue posible consultar SIGA. Intenta nuevamente.");
      },
      complete: () => {
        // Una respuesta descartada por cambio de sesion no se conserva.
        if (!isCurrent()) {
          this.history.set([]);
        }
      },
    });
  }
}
