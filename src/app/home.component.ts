import {
  EvaluationIndicatorsComponent,
  EvaluationMetric,
  ParticipationRow,
  summarizeParticipation,
} from "./academico/presentation/pages/evaluation-indicators.component";
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  inject,
  signal,
} from "@angular/core";
import { HttpClient } from "@angular/common/http";
import { toSignal } from "@angular/core/rxjs-interop";
import { ActivatedRoute, RouterLink } from "@angular/router";

import { AuthContextService } from "./auth/auth-context.service";
import { authenticatedUserDisplayName } from "./auth/authenticated-user-display-name";

@Component({
  selector: "app-home",
  standalone: true,
  imports: [RouterLink, EvaluationIndicatorsComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (workContext() !== "general") {
      <section class="space-y-5">
        <header class="rounded-2xl border bg-white p-6">
          <p class="text-sm font-semibold text-gray-600">
            Espacio de trabajo
          </p>

          <h1 class="text-2xl font-bold text-[#611232]">
            {{ contextTitle() }}
          </h1>

          <p class="mt-2 text-sm text-gray-700">
            Bienvenido, {{ displayName }}.
            Consulta tus actividades y accesos institucionales.
          </p>
        </header>

        @if (dashboardLoading()) {
          <p role="status">
            Consultando indicadores institucionales...
          </p>
        }

        @if (dashboardError()) {
          <p role="alert" class="rounded-xl border bg-white p-4 text-red-800">
            {{ dashboardError() }}
          </p>

          <button
            type="button"
            class="siga-workspace-button"
            (click)="reloadDashboard()">
            Actualizar indicadores
          </button>
        }

        @if (dashboard(); as metrics) {
          <app-evaluation-indicators
            title="Resumen de Evaluación Docente"
            [items]="metrics.items"
            [total]="metrics.total"
            [completed]="metrics.completed"
            [progressLabel]="metrics.progressLabel"
          />
        }

        <section class="rounded-2xl border bg-white p-5">
          <h2 class="font-bold text-[#611232]">
            Actividades y accesos
          </h2>

          <div class="siga-selection-grid mt-4">
            @if (workContext() === "admin") {
              <a
                routerLink="/academico/evaluacion-docente/preparacion"
                class="siga-action-card">
                <strong>Evaluación Docente</strong>
                <span>
                  Selecciona un horario para consultar actividades,
                  autorización, participación y ranking.
                </span>
              </a>

              <a
                routerLink="/academico/organizacion"
                class="siga-action-card">
                <strong>Organización académica</strong>
                <span>Programas, generaciones y grupos.</span>
              </a>

              @if (
                user()?.permissions?.includes("academico.horarios.ver")
              ) {
                <a
                  routerLink="/academico/organizacion/horarios"
                  class="siga-action-card">
                  <strong>Horarios académicos</strong>
                  <span>Consulta de horarios y versiones.</span>
                </a>
              }

              <a
                routerLink="/academico/formadores"
                class="siga-action-card">
                <strong>Personal formador</strong>
                <span>Consulta del registro institucional.</span>
              </a>
            }

            @if (workContext() === "cadete") {
              <a
                routerLink="/academico/mi-contexto"
                class="siga-action-card">
                <strong>Mi contexto y evaluaciones</strong>
                <span>
                  Información académica, materias y evaluaciones
                  disponibles o pendientes.
                </span>
              </a>
            }

            @if (workContext() === "docente") {
              <a
                routerLink="/academico/mis-evaluaciones-docente"
                class="siga-action-card">
                <strong>Mis materias y grupos</strong>
                <span>
                  Participación de cadetes y evaluaciones faltantes.
                </span>
              </a>
            }
          </div>
        </section>

        @if (workContext() === "admin") {
          <p class="text-sm text-gray-600">
            Los indicadores administrativos se calculan después
            de seleccionar un horario institucional.
          </p>
        }

        <a
          routerLink="/inicio"
          class="siga-context-link">
          Volver al inicio general
        </a>
      </section>
    } @else {
    <div class="space-y-6">
      <section
        class="overflow-hidden rounded-2xl bg-white shadow-lg ring-1 ring-black/5"
      >
        <div
          class="h-1.5 bg-gradient-to-r from-[#611232] via-[#9b2247] to-[#a57f2c]"
          aria-hidden="true"
        ></div>

        <div class="p-6 sm:p-8">
          <div
            class="flex flex-col gap-6 md:flex-row md:items-start md:justify-between"
          >
            <div>
              <p
                class="text-sm font-semibold uppercase tracking-[0.18em] text-[#9b2247]"
              >
                Inicio
              </p>

              <h2
                class="siga-title mt-2 text-3xl font-bold tracking-tight text-[#611232] sm:text-4xl"
              >
                Bienvenido a SIGA
              </h2>

              <p class="mt-4 max-w-2xl leading-7 text-[#555555]">
                Sesión institucional activa en la Plataforma Integral de Gestión
                Académica.
              </p>
            </div>

            <div
              class="inline-flex w-fit items-center gap-2 rounded-full border border-[#1e5b4f]/20 bg-[#1e5b4f]/10 px-4 py-2"
            >
              <span
                class="h-2.5 w-2.5 rounded-full bg-[#1e5b4f]"
                aria-hidden="true"
              ></span>

              <span class="text-sm font-semibold text-[#1e5b4f]">
                Sesión autenticada
              </span>
            </div>
          </div>

          @if (user()) {
            <div class="mt-8 grid gap-5 sm:grid-cols-2">
              <article
                class="rounded-2xl border border-[#98989a]/25 bg-[#f9f9f8] p-5"
              >
                <p
                  class="text-xs font-semibold uppercase tracking-[0.15em] text-[#98989a]"
                >
                  Usuario
                </p>

                <p
                  class="mt-2 break-words text-lg font-semibold text-[#161a1d]"
                >
                  {{ displayName }}
                </p>
              </article>

              <article
                class="rounded-2xl border border-[#98989a]/25 bg-[#f9f9f8] p-5"
              >
                <p
                  class="text-xs font-semibold uppercase tracking-[0.15em] text-[#98989a]"
                >
                  Correo institucional
                </p>

                <p class="mt-2 break-all text-lg font-semibold text-[#161a1d]">
                  {{ user()?.email }}
                </p>
              </article>
            </div>
          }
        </div>
      </section>

      @if (user()?.permissions?.includes("academico.formador.contexto.ver")) {
        <section class="rounded-2xl border bg-white p-6 shadow-sm">
          <h3 class="text-xl font-bold text-[#611232]">
            Mi contexto docente
          </h3>

          <p class="mt-2 text-sm text-gray-600">
            Consulta tus materias, grupos y participación de cadetes.
          </p>

          <a
            routerLink="/academico/mis-evaluaciones-docente"
            class="mt-4 inline-block rounded-lg bg-[#611232] px-4 py-2 text-white"
          >
            Abrir mis evaluaciones docentes
          </a>
        </section>
      }

      @if (user()?.permissions?.includes("academico.cadete.contexto.ver")) {
        <section class="rounded-2xl border border-[#611232]/20 bg-white p-6 shadow-sm">
          <h3 class="text-xl font-bold text-[#611232]">
            Mi contexto académico
          </h3>
          <p class="mt-2 text-sm text-gray-600">
            Consulta tu generación, grupo y matrícula institucional.
          </p>
          <a
            routerLink="/academico/mi-contexto"
            class="mt-4 inline-block rounded-lg bg-[#611232] px-4 py-2 text-sm font-semibold text-white"
          >
            Abrir mi contexto académico
          </a>
        </section>
      }

      <section
        class="rounded-2xl border border-[#e6d194]/60 bg-white p-6 shadow-sm sm:p-8"
      >
        <h3 class="siga-title text-xl font-bold text-[#611232]">
          Acceso institucional verificado
        </h3>

        <p class="mt-2 max-w-3xl text-sm leading-6 text-[#555555]">
          Las funciones disponibles se habilitan según los permisos efectivos
          validados por SIGA.
        </p>
        @if (user() && user()!.permissions.length === 0) {
          <p role="status" data-testid="no-functional-permissions" class="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
            Tu cuenta no tiene permisos funcionales asignados. Contacta al administrador. Puedes cerrar tu sesión desde el encabezado.
          </p>
        }
      </section>
    </div>
    }
  `,
})
export class HomeComponent {
  private readonly context = inject(AuthContextService);

  readonly user = this.context.user;

  private readonly http = inject(HttpClient);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);

  private readonly routeQuery = toSignal(
    this.route.queryParamMap,
    { initialValue: this.route.snapshot.queryParamMap }
  );

  private readonly refreshRevision = signal(0);

  readonly workContext = computed<
    "general" | "admin" | "cadete" | "docente"
  >(() => {
    const requested = this.routeQuery().get("contexto");
    const permissions = this.user()?.permissions ?? [];

    if (
      requested === "admin" &&
      permissions.includes("academico.organizacion.ver") &&
      permissions.includes("academico.formadores.ver")
    ) return "admin";

    if (
      requested === "cadete" &&
      permissions.includes("academico.cadete.contexto.ver")
    ) return "cadete";

    if (
      requested === "docente" &&
      permissions.includes("academico.formador.contexto.ver")
    ) return "docente";

    return "general";
  });

  readonly contextTitle = computed(() => {
    switch (this.workContext()) {
      case "admin": return "Administración académica";
      case "cadete": return "Mi contexto académico";
      case "docente": return "Mi contexto docente";
      default: return "Inicio";
    }
  });

  readonly dashboard = signal<{
    items: EvaluationMetric[];
    total: number | null;
    completed: number | null;
    progressLabel: string;
  } | null>(null);

  readonly dashboardLoading = signal(false);
  readonly dashboardError = signal("");

  reloadDashboard(): void {
    this.refreshRevision.update(value => value + 1);
  }

  private readonly dashboardEffect = effect(onCleanup => {
    this.refreshRevision();

    const workspace = this.workContext();
    const actor = this.user()?.id;

    this.dashboard.set(null);
    this.dashboardError.set("");
    this.dashboardLoading.set(false);

    if (
      !actor ||
      (workspace !== "cadete" && workspace !== "docente")
    ) return;

    this.dashboardLoading.set(true);

    if (workspace === "cadete") {
      const subscription = this.http.get<{
        data: {
          resumen: {
            total: number;
            pendientes: number;
            disponibles: number;
            evaluadas: number;
            vencidas: number;
          };
        };
      }>(
        "/api/academico/evaluacion-docente/mis-evaluaciones"
      ).subscribe({
        next: response => {
          if (this.destroyRef.destroyed) return;

          const r = response.data.resumen;

          this.dashboard.set({
            items: [
              { label: "Total registrado", value: r.total, tone: "neutral" },
              { label: "Disponibles", value: r.disponibles, tone: "info" },
              { label: "Pendientes", value: r.pendientes, tone: "warning" },
              { label: "Realizadas", value: r.evaluadas, tone: "success" },
              { label: "Vencidas", value: r.vencidas, tone: "danger" },
            ],
            total: r.total,
            completed: r.evaluadas,
            progressLabel: "Evaluaciones realizadas",
          });

          this.dashboardLoading.set(false);
        },
        error: () => {
          this.dashboardLoading.set(false);
          this.dashboardError.set(
            "No fue posible consultar tus evaluaciones."
          );
        },
      });

      onCleanup(() => subscription.unsubscribe());
      return;
    }

    const subscription = this.http.get<{
      data: { asignaciones: ParticipationRow[] };
    }>(
      "/api/academico/evaluacion-docente/mis-grupos"
    ).subscribe({
      next: response => {
        if (this.destroyRef.destroyed) return;

        const rows = response.data.asignaciones;
        const summary = summarizeParticipation(rows);

        this.dashboard.set({
          items: [
            { label: "Asignaciones", value: rows.length, tone: "neutral" },
            { label: "Participaciones esperadas", value: summary.total, tone: "neutral" },
            { label: "Recibidas", value: summary.completed, tone: "success" },
            { label: "Faltantes", value: summary.pending, tone: "warning" },
          ],
          total: summary.total,
          completed: summary.completed,
          progressLabel: "Participación de mis asignaciones",
        });

        this.dashboardLoading.set(false);
      },
      error: () => {
        this.dashboardLoading.set(false);
        this.dashboardError.set(
          "No fue posible consultar tus asignaciones docentes."
        );
      },
    });

    onCleanup(() => subscription.unsubscribe());
  });

  constructor() {
    this.context.ensureCurrent().subscribe();
  }

  get displayName(): string {
    return authenticatedUserDisplayName(this.user());
  }
}
