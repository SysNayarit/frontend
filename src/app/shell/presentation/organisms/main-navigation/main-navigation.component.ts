import { ChangeDetectionStrategy, Component, Input } from "@angular/core";
import { RouterLink, RouterLinkActive } from "@angular/router";

@Component({
  selector: "app-main-navigation",
  standalone: true,
  imports: [RouterLink, RouterLinkActive],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <nav
      aria-label="Navegaci├│n principal"
      class="overflow-hidden rounded-2xl bg-white shadow-lg ring-1 ring-black/5"
    >
      <div class="border-b border-[#a57f2c]/20 px-5 py-5">
        <p
          class="text-xs font-semibold uppercase tracking-[0.18em] text-[#98989a]"
        >
          Navegaci├│n
        </p>
      </div>

      <div class="siga-navigation-links space-y-2 p-3">
        <a
          routerLink="/inicio"
[queryParams]="workspace === 'general' ? {} : { contexto: workspace }"
routerLinkActive="bg-[#611232] text-white shadow-sm"
          [routerLinkActiveOptions]="{
            exact: true,
          }"
          data-testid="home-navigation"
          class="siga-focus flex items-center gap-3 rounded-xl border border-[#98989a]/20 px-4 py-3 font-semibold text-[#611232] transition hover:border-[#a57f2c]/40 hover:bg-[#e6d194]/15"
        >
          <span
            class="flex h-8 w-8 items-center justify-center rounded-lg bg-[#e6d194]/35"
            aria-hidden="true"
          >
            ÔùÅ
          </span>

          Inicio
        </a>
        <a routerLink="/asistente"
           routerLinkActive="siga-context-active"
           data-testid="assistant-navigation"
           class="siga-context-link">
          Asistente institucional
        </a>
        @if (workspace === 'general') {


        @if ((hasPermission("credenciales.emitir") && hasPermission("personas.ver")) || hasPermission("credenciales.validar")) {
          <div role="group" aria-label="Credencialización institucional"
               class="space-y-1 rounded-xl border border-[#a57f2c]/25 bg-[#faf7f0] p-2">
            <p class="px-3 py-2 text-xs font-bold uppercase tracking-wider text-[#611232]">
              Credencialización
            </p>

            @if (hasPermission("credenciales.emitir") && hasPermission("personas.ver")) {
              <a routerLink="/credenciales/institucionales/emitir"
                 routerLinkActive="bg-[#611232] text-white shadow-sm"
                 data-testid="credential-issue-navigation"
                 class="siga-focus flex items-center gap-3 rounded-lg border px-3 py-3 text-sm font-semibold text-[#611232]">
                <span aria-hidden="true">ID</span>
                <span>Emitir y administrar</span>
              </a>

              <a routerLink="/credenciales/qr/generar"
                 routerLinkActive="bg-[#611232] text-white shadow-sm"
                 data-testid="credential-qr-generator-navigation"
                 class="siga-focus flex items-center gap-3 rounded-lg border px-3 py-3 text-sm font-semibold text-[#611232]">
                <span aria-hidden="true">QR</span>
                <span>QR de Usuarios</span>
              </a>
            }

            @if (hasPermission("credenciales.validar")) {
              <a routerLink="/credenciales/qr/validar"
                 routerLinkActive="bg-[#611232] text-white shadow-sm"
                 data-testid="credential-qr-navigation"
                 class="siga-focus flex items-center gap-3 rounded-lg border px-3 py-3 text-sm font-semibold text-[#611232]">
                <span aria-hidden="true">✓</span>
                <span>Validar QR</span>
              </a>
            }
          </div>
        }
        @if (hasPermission("estado_fuerza.ver")) {
          <section
            role="group"
            aria-label="Estado de Fuerza"
            class="space-y-1 rounded-xl border border-[#a57f2c]/25 bg-[#faf7f0] p-2"
            data-testid="workforce-navigation">
            <p class="px-3 py-2 text-xs font-bold uppercase tracking-wider text-[#611232]">
              Estado de Fuerza
            </p>
            <a
              routerLink="/estado-fuerza/personal"
              routerLinkActive="bg-[#611232] text-white shadow-sm"
              class="siga-focus flex items-center gap-3 rounded-lg border px-3 py-3 text-sm font-semibold text-[#611232]"
              data-testid="workforce-members-navigation">
              <span aria-hidden="true"
                    class="flex h-8 w-8 items-center justify-center rounded-lg bg-[#e6d194]/35">
                EF
              </span>
              <span>Personal</span>
            </a>
            @if (
              hasPermission("estado_fuerza.unidades.ver") &&
              hasPermission("estado_fuerza.adscripciones.ver")
            ) {
              <a
                routerLink="/estado-fuerza/adscripciones"
                routerLinkActive="bg-[#611232] text-white shadow-sm"
                class="siga-focus flex items-center gap-3 rounded-lg border px-3 py-3 text-sm font-semibold text-[#611232]"
                data-testid="workforce-assignments-navigation">
                <span>Adscripciones y Kardex</span>
              </a>
            }
            @if (hasPermission("estado_fuerza.geocercas.ver")) {
              <a routerLink="/estado-fuerza/geocercas"
                routerLinkActive="bg-[#611232] text-white shadow-sm"
                class="siga-focus flex items-center gap-3 rounded-lg border px-3 py-3 text-sm font-semibold text-[#611232]"
                data-testid="workforce-geofences-navigation">
                <span>Geocercas</span>
              </a>
            }
            @if (hasPermission("estado_fuerza.rutas.ver")) {
              <a routerLink="/estado-fuerza/rutas"
                routerLinkActive="bg-[#611232] text-white shadow-sm"
                class="siga-focus flex items-center gap-3 rounded-lg border px-3 py-3 text-sm font-semibold text-[#611232]"
                data-testid="workforce-routes-navigation">
                <span>Rutas</span>
              </a>
            }

            @if (hasPermission("estado_fuerza.monitoreo.catalogo.ver")) {
              <a routerLink="/estado-fuerza/monitoreo"
                routerLinkActive="bg-[#611232] text-white shadow-sm"
                class="siga-focus flex items-center gap-3 rounded-lg border px-3 py-3 text-sm font-semibold text-[#611232]"
                data-testid="workforce-monitoring-navigation">
                <span>Monitoreo</span>
              </a>
            }
          </section>
        }
        @if (hasPermission("eventos.ver")) {
          <div class="space-y-1" data-testid="event-management-navigation">
            <p class="px-4 pt-2 text-xs font-bold uppercase tracking-widest text-gray-500">
              Eventos
            </p>
            <a
              routerLink="/eventos/gestion"
              routerLinkActive="bg-[#611232] text-white shadow-sm"
              class="siga-focus flex items-center gap-3 rounded-xl border border-[#98989a]/20 px-4 py-3 font-semibold text-[#611232] transition hover:bg-[#e6d194]/15"
            >
              <span class="flex h-8 w-8 items-center justify-center rounded-lg bg-[#e6d194]/35"
                    aria-hidden="true">E</span>
              Gesti├│n de Eventos
            </a>
          </div>
        }
        @if (hasPermission("academico.organizacion.ver")) {
          <a
            routerLink="/academico/organizacion"
            routerLinkActive="bg-[#611232] text-white shadow-sm"
            data-testid="academic-organization-navigation"
            class="siga-focus flex items-center gap-3 rounded-xl border border-[#98989a]/20 px-4 py-3 font-semibold text-[#611232] transition hover:bg-[#e6d194]/15"
          >
            <span
              class="flex h-8 w-8 items-center justify-center rounded-lg bg-[#e6d194]/35"
              aria-hidden="true"
            >
              A
            </span>
            Organizaci├│n Acad├®mica
          </a>
        }
        @if (hasPermission("academico.horarios.ver")) {
          <!-- SIGA_MENU_HORARIOS_A11_I03 -->
          <a
            routerLink="/academico/organizacion/horarios"
            routerLinkActive="bg-[#611232] text-white"
            data-testid="horarios-academicos-menu"
            class="siga-focus flex items-center gap-3 rounded-xl border border-[#e7e2e3] px-4 py-3 text-sm font-semibold text-[#611232] transition-colors hover:bg-[#f7f0f2]"
          >
            <span
              aria-hidden="true"
              class="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#f6efd9] font-bold text-[#611232]"
            >
              H
            </span>
            <span>Horarios Acad├®micos</span>
          </a>
        }

        @if (hasPermission("academico.formadores.ver")) {
          <a
            routerLink="/academico/formadores"
            routerLinkActive="bg-[#611232] text-white shadow-sm"
            [routerLinkActiveOptions]="{ exact: false }"
            data-testid="formadores-menu"
            class="siga-focus flex items-center gap-3 rounded-xl border border-[#98989a]/20 px-4 py-3 font-semibold text-[#611232] transition hover:border-[#a57f2c]/40 hover:bg-[#e6d194]/15"
          >
            <span
              class="flex h-8 w-8 items-center justify-center rounded-lg bg-[#e6d194]/35"
              aria-hidden="true"
            >
              F
            </span>
            Formadores
          </a>
        }
        @if (
          hasPermission("academico.organizacion.ver") &&
          hasPermission("academico.organizacion.registrar")
        ) {
          <a
            routerLink="/academico/importaciones/materias"
            routerLinkActive="bg-[#611232] text-white shadow-sm"
            data-testid="academic-bulk-catalog-navigation-materias"
            class="siga-focus flex items-center gap-3 rounded-xl border border-[#98989a]/20 px-4 py-3 font-semibold text-[#611232] transition hover:bg-[#e6d194]/15"
          >
            <span class="flex h-8 w-8 items-center justify-center rounded-lg bg-[#e6d194]/35" aria-hidden="true">M</span>
            Validar materias Excel
          </a>
        }


        
        @if (hasPermission("usuarios.ver")) {
          <a
            routerLink="/usuarios"
            routerLinkActive="bg-[#611232] text-white shadow-sm"
            [routerLinkActiveOptions]="{ exact: false }"
            data-testid="users-navigation"
            class="siga-focus flex items-center gap-3 rounded-xl border border-[#98989a]/20 px-4 py-3 font-semibold text-[#611232] transition hover:border-[#a57f2c]/40 hover:bg-[#e6d194]/15"
          >
            <span
              class="flex h-8 w-8 items-center justify-center rounded-lg bg-[#e6d194]/35"
              aria-hidden="true"
            >
              U
            </span>

            Usuarios
          </a>
        }
        @if (hasPermission("personas.ver")) {
          <a
            routerLink="/personas"
            routerLinkActive="bg-[#611232] text-white shadow-sm"
            [routerLinkActiveOptions]="{
              exact: true,
            }"
            data-testid="personas-navigation"
            class="siga-focus flex items-center gap-3 rounded-xl border border-[#98989a]/20 px-4 py-3 font-semibold text-[#611232] transition hover:border-[#a57f2c]/40 hover:bg-[#e6d194]/15"
          >
            <span
              class="flex h-8 w-8 items-center justify-center rounded-lg bg-[#e6d194]/35"
              aria-hidden="true"
            >
              P
            </span>

            Personas
          </a>
        }
        }

        <!-- SIGA_UI_CTX_O01_R01 -->
        @if (
          workspace === "admin" ||
          (
            workspace === "general" &&
            hasPermission("academico.organizacion.ver") &&
            hasPermission("academico.formadores.ver")
          )
        ) {
          <section class="siga-context-navigation">
            <h2>Administración académica</h2>

            @if (workspace === "admin") {
              @if (hasPermission("academico.organizacion.ver")) {
                <a routerLink="/academico/organizacion"
                   routerLinkActive="siga-context-active"
                   class="siga-context-link">
                  Organización académica
                </a>
              }

              @if (hasPermission("academico.horarios.ver")) {
                <a routerLink="/academico/organizacion/horarios"
                   routerLinkActive="siga-context-active"
                   class="siga-context-link">
                  Horarios académicos
                </a>
              }

              @if (hasPermission("academico.formadores.ver")) {
                <a routerLink="/academico/formadores"
                   routerLinkActive="siga-context-active"
                   class="siga-context-link">
                  Personal formador
                </a>
              }
            }

            @if (
              hasPermission("academico.organizacion.ver") &&
              hasPermission("academico.formadores.ver")
            ) {
              <a routerLink="/academico/evaluacion-docente/preparacion"
                 routerLinkActive="siga-context-active"
                 data-testid="teacher-evaluation-readiness-navigation"
                 class="siga-context-link">
                Evaluación Docente
              </a>
            }
          </section>
        }

        @if (
          (workspace === "general" || workspace === "cadete") &&
          hasPermission("academico.cadete.contexto.ver")
        ) {
          <section class="siga-context-navigation">
            <h2>Contexto del cadete</h2>

            <a routerLink="/academico/mi-contexto"
               routerLinkActive="siga-context-active"
               class="siga-context-link">
              Mi contexto y evaluaciones
            </a>
          </section>
        }

        @if (
          (workspace === "general" || workspace === "docente") &&
          hasPermission("academico.formador.contexto.ver")
        ) {
          <section class="siga-context-navigation">
            <h2>Contexto docente</h2>

            <a routerLink="/academico/mis-evaluaciones-docente"
               routerLinkActive="siga-context-active"
               class="siga-context-link">
              Mis materias y evaluaciones
            </a>
          </section>
        }

        @if (workspace !== "general") {
          <a routerLink="/inicio" class="siga-context-link">
            Volver a todos los módulos
          </a>
        }
      </div>

      <div class="border-t border-[#98989a]/20 px-5 py-5">
        <p class="text-xs leading-5 text-[#6b6b6b]">
          Los m├│dulos se habilitar├ín conforme sean incorporados a la Plataforma
          Integral.
        </p>
      </div>
    </nav>
  `,
})
export class MainNavigationComponent {
  @Input()
  permissions: readonly string[] = [];

  @Input()
  workspace: "general" | "admin" | "cadete" | "docente" = "general";

  hasPermission(permission: string): boolean {
    return this.permissions.includes(permission);
  }
}
