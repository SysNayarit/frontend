import { ChangeDetectionStrategy, Component } from "@angular/core";
import { AspirantesPreviewPageComponent } from "./aspirantes-preview-page.component";

/**
 * C79-07-02B-12B: contenedor SOLO para demostracion en desarrollo local.
 * La ruta se registra exclusivamente en app.routes.ts bajo isDevMode + localhost.
 * Reutiliza el componente real de la vista protegida sin alterar autenticacion.
 * No incorpora API, datos reales, formularios institucionales ni persistencia.
 */
@Component({
  selector: "app-aspirantes-local-preview-page",
  standalone: true,
  imports: [AspirantesPreviewPageComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="min-h-screen bg-[#f7f7f5] px-3 py-6 text-[#161a1d] sm:px-6">
      <div class="mx-auto max-w-screen-2xl space-y-5">
        <header class="rounded-2xl border-2 border-[#a57f2c] bg-white p-5 shadow-sm">
          <p class="text-xs font-bold uppercase tracking-widest text-[#611232]">
            SIGA / Control Escolar / Entorno local
          </p>
          <h1 class="mt-2 text-3xl font-bold text-[#611232]">
            Aspirantes · Vista Angular de demostración
          </h1>
          <p class="mt-3 text-sm leading-6 text-[#454545]">
            Estás visualizando el mismo componente Angular instalado en la
            ruta institucional protegida. Esta pantalla auxiliar no requiere
            iniciar sesión y solo se habilita durante el desarrollo local.
          </p>
          <p role="status" class="mt-3 rounded-lg bg-[#fff4d6] p-3 text-sm font-semibold text-[#694619]">
            SOLO DEMOSTRACIÓN. Datos ficticios. Sin API, PostgreSQL,
            recepción, aceptación, conciliación ni documentos reales.
          </p>
          <p class="mt-2 text-xs text-[#646464]">
            La ruta institucional /aspirantes/prototipo conserva sus controles
            de autenticación. El acceso local no representa autorización
            para operar el SIGA ni debe publicarse.
          </p>
                  <a
            href="/aspirantes/excel-local"
            class="mt-4 inline-block rounded-xl bg-[#611232] px-5 py-3 font-bold text-white"
          >
            Abrir validaciÃ³n preliminar de Excel ficticio
          </a>
        </header>
        <app-aspirantes-preview-page />
      </div>
    </main>
  `,
})
export class AspirantesLocalPreviewPageComponent {}
