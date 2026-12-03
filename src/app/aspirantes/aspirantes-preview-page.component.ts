import { ChangeDetectionStrategy, Component } from "@angular/core";
import { RouterLink } from "@angular/router";

/**
 * C79-07-02B-12A - Vista de demostracion en Angular.
 * Usa exclusivamente escenarios ficticios del prototipo aprobado v1.1.
 * No accede a API, PostgreSQL, identidad institucional ni expedientes reales.
 */
@Component({
  selector: "app-aspirantes-preview-page",
  standalone: true,
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section aria-labelledby="aspirantes-titulo" class="space-y-4">
      <nav aria-label="Navegación del módulo" class="text-sm">
        <a routerLink="/inicio" class="siga-focus font-semibold text-[#611232] underline underline-offset-4">
          Volver al inicio de SIGA
        </a>
      </nav>
      <div class="rounded-2xl border border-[#a57f2c]/30 bg-white p-5 shadow-sm">
        <p class="text-xs font-bold uppercase tracking-widest text-[#611232]">Control Escolar / Aspirantes</p>
        <h2 id="aspirantes-titulo" class="mt-2 text-2xl font-bold text-[#161a1d]">
          Módulo Aspirantes · Vista interactiva
        </h2>
        <p class="mt-3 text-sm text-[#535353]">
          Prototipo v1.1 integrado visualmente al entorno autenticado de SIGA.
          Permite recorrer pantallas, escenarios y decisiones simuladas.
        </p>
        <p role="status" class="mt-3 rounded-xl border border-[#a57f2c]/40 bg-[#fff8e7] p-3 text-sm font-semibold text-[#694619]">
          DEMOSTRACIÓN SIN DATOS REALES. No envía archivos, no consulta la base
          institucional y no ejecuta aceptación, conciliación ni recepción reales.
        </p>
      </div>
      <div class="overflow-hidden rounded-2xl border border-[#98989a]/20 bg-white shadow-sm">
        <iframe
          title="Prototipo interactivo de Aspirantes v1.1; datos simulados"
          src="/aspirantes/prototipo-v1-1.html"
          sandbox="allow-scripts allow-modals"
          referrerpolicy="no-referrer"
          class="block min-h-[900px] w-full border-0"
          loading="eager"
        ></iframe>
      </div>
      <p class="text-xs text-[#666666]">
        Alcance C79-07-02B-12A: únicamente integración visual; sin API, persistencia ni autorización institucional.
      </p>
    </section>
  `,
})
export class AspirantesPreviewPageComponent {}
