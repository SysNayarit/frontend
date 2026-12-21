import { AspirantesRecepcionLotesComponent } from "../components/aspirantes-recepcion-lotes.component";
import { AUTHENTICATION_CONTRACT } from "../../../auth/application/public-api/access-contracts";
import { ChangeDetectionStrategy, Component, inject, signal, DestroyRef } from "@angular/core";
import { firstValueFrom } from "rxjs";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { ASPIRANTES_EXCEL, type ResultadoServidor, type ProcesoPrueba } from "../../application/aspirantes-excel.port";
import { inspeccionarExcelLocal, type ResultadoXlsxLocal } from "../../application/aspirantes-xlsx-local-reader";

/**
 * SIGA C79-07-02B-15E: inspección local y solicitud explícita al servidor.
 * Sin aceptación ni persistencia de aspirantes.
 */
@Component({
  selector: "app-aspirantes-xlsx-local-page",
  standalone: true,
  imports: [AspirantesRecepcionLotesComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section aria-labelledby="aspirantes-recepcion-titulo" class="text-[#161a1d]">
      <div class="space-y-6">
        <header class="rounded-2xl border border-[#a57f2c]/40 bg-white p-6 shadow-sm">
          <p class="text-xs font-bold uppercase tracking-[0.14em] text-[#611232]">
            SIGA · Aspirantes
          </p>
          <h2 id="aspirantes-recepcion-titulo" class="mt-2 text-xl font-bold text-[#611232]">
            Recepción y gestión de aspirantes
          </h2>
          <p class="mt-3 leading-7 text-[#444]">
            Selecciona un archivo XLSX de aspirantes y consulta los resultados de
            sus controles estructurales en el navegador. Solo al pulsar Inspeccionar en el servidor
            se enviará el archivo al servicio protegido del SIGA.
          </p>
          <p role="note" class="mt-4 rounded-xl border border-[#c29d49] bg-[#fff5dc] p-4 text-sm font-semibold text-[#6d4713]">
            USO INSTITUCIONAL AUTORIZADO.
            Utiliza exclusivamente información autorizada para el entorno de operación. En ambientes de pruebas, emplea únicamente datos ficticios.
            El resultado incluye conciliación preliminar de identidades; no constituye aceptación ni registro.
          </p>
        </header>

        <section aria-labelledby="seleccion-titulo" class="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-black/10">
          <h3 id="seleccion-titulo" class="text-xl font-bold">1. Seleccionar archivo de aspirantes</h3>
          <p class="mt-2 text-sm text-[#555]">
            Formato .xlsx, tamaño máximo 5 MiB. Utiliza la estructura institucional de recepción de aspirantes.
            Verifica que el archivo corresponda a la entrega que deseas revisar.
          </p>
          <div class="mt-4 rounded-lg border border-[#ddd] p-3">
            <label for="asp-proceso" class="block text-sm font-semibold">Proceso de Reclutamiento</label>
            <div class="mt-2 flex flex-wrap items-center gap-2">
              <button type="button" class="rounded-lg border px-3 py-2 text-sm" [disabled]="procesando() || cargandoProcesos()" (click)="cargarProcesos()">Consultar procesos disponibles</button>
              <select id="asp-proceso" class="rounded-lg border p-2 text-sm" [value]="proceso()" [disabled]="procesando() || cargandoProcesos()" (change)="seleccionarProceso($event)">
                <option value="">Solo inspección de identidades</option>
                @for (p of procesos(); track p.id_proceso) { <option [value]="p.id_proceso">{{ p.descripcion }}</option> }
              </select>
            </div>
            @if (mensajeProceso()) { <p role="status" class="mt-2 text-sm">{{ mensajeProceso() }}</p> }
            <p class="mt-2 text-sm">Selecciona un proceso autorizado para consultar Folio, participación, estatus y contactos. No se guardará la entrega.</p>
          </div>
          <div class="mt-5 flex flex-wrap items-center gap-4">
            <input
              #archivo
              type="file"
              accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
              aria-label="Seleccionar Excel de aspirantes"
              class="max-w-full rounded-lg border border-[#aaa] bg-white p-3 text-sm"
              [disabled]="procesando()"
              (change)="seleccionar($event)"
            />
            <button
              type="button"
              (click)="validar()"
              [disabled]="!seleccionado() || procesando()"
              class="rounded-lg bg-[#611232] px-5 py-3 text-sm font-bold text-white disabled:cursor-not-allowed disabled:bg-[#aaa]"
            >
              {{ procesando() ? 'Validando...' : 'Validar Excel' }}
            </button>
            <button
              type="button"
              (click)="limpiar(archivo)"
              [disabled]="procesando()"
              class="rounded-lg border border-[#777] px-5 py-3 text-sm font-semibold"
            >
              Limpiar
            </button>
            <button type="button" (click)="inspeccionarServidor(archivo)"
              [disabled]="!seleccionado() || !resultado() || procesando() || cargandoProcesos()"
              class="rounded-lg bg-[#611232] px-5 py-3 text-sm font-bold text-white disabled:cursor-not-allowed disabled:bg-[#aaa]">
              {{ enviando() ? 'Inspeccionando...' : 'Inspeccionar en el servidor' }}
            </button>
          </div>
          @if (seleccionado()) {
            <p class="mt-3 text-sm text-[#454545]">Archivo XLSX local seleccionado. No se mostrará su contenido.</p>
          }
        </section>

        @if (resultado(); as r) {
          <section aria-labelledby="resultados-titulo" class="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-black/10">
            <h3 id="resultados-titulo" class="text-xl font-bold">2. Resultado de la inspección local</h3>
            <p role="status" class="mt-4 rounded-xl p-4 font-semibold"
               [class.bg-emerald-50]="r.integro"
               [class.text-emerald-900]="r.integro"
               [class.bg-amber-50]="!r.integro"
               [class.text-amber-950]="!r.integro">
              {{ r.integro ? 'Sin observaciones locales' : 'Se requiere corrección o revisión' }}
            </p>
            <p class="mt-3 text-sm">{{ r.mensaje }}</p>
            <dl class="mt-4 grid gap-3 text-sm sm:grid-cols-3">
              <div class="rounded-lg bg-[#f7f7f5] p-3">
                <dt class="font-semibold">Estructura XLSX</dt>
                <dd>{{ r.estructuraCorrecta ? 'Validada' : 'Rechazada / no compatible' }}</dd>
              </div>
              <div class="rounded-lg bg-[#f7f7f5] p-3">
                <dt class="font-semibold">Filas revisadas</dt>
                <dd>{{ r.filasRevisadas }}</dd>
              </div>
              <div class="rounded-lg bg-[#f7f7f5] p-3">
                <dt class="font-semibold">Observaciones mostradas</dt>
                <dd>{{ r.observaciones.length }}
                  @if (r.observacionesOmitidas > 0) { (+{{ r.observacionesOmitidas }} adicionales) }
                </dd>
              </div>
            </dl>
            @if (r.observaciones.length) {
              <div class="mt-5 overflow-x-auto rounded-lg border border-[#ddd]">
                <table class="w-full border-collapse text-left text-sm">
                  <caption class="p-3 text-left font-semibold">Incidencias sin mostrar datos personales</caption>
                  <thead class="bg-[#f7f7f5] text-[#611232]">
                    <tr><th scope="col" class="p-3">Fila</th><th scope="col" class="p-3">Campo</th><th scope="col" class="p-3">Código</th></tr>
                  </thead>
                  <tbody>
                    @for (obs of r.observaciones; track $index) {
                      <tr class="border-t border-[#ddd]">
                        <td class="p-3">{{ obs.fila || 'Archivo' }}</td>
                        <td class="p-3">{{ obs.campo }}</td>
                        <td class="p-3 font-mono text-xs">{{ obs.codigo }}</td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            }
            <p class="mt-5 text-xs text-[#595959]">
              Alcance: una hoja (incluidas ocultas), texto sin fórmulas, diez encabezados,
              campos obligatorios, Folio, longitud de CURP/RFC y duplicados en el Excel.
              Esta verificación en el navegador no sustituye la revisión del servidor ni valida
              documentos PDF, teléfonos, correos, identidad, elegibilidad o base de datos.
            </p>
          </section>
        }

        @if (errorServidor(); as error) {
          <p role="alert" class="rounded-xl border border-red-300 bg-red-50 p-4 text-red-900">{{ error }}</p>
        }
        @if (resultadoServidor(); as s) {
          <section aria-labelledby="servidor-titulo" class="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-black/10">
            <h3 id="servidor-titulo" class="text-xl font-bold">3. Resultado de la inspección del servidor</h3>
            <p role="status" class="mt-4 font-semibold">{{ s.estado === 'SIN_OBSERVACIONES_PRELIMINARES' ? 'Sin observaciones preliminares' : 'Se requiere corrección o revisión' }}</p>
            <p class="mt-2 text-sm">No constituye aceptación ni registro de aspirantes. Los resultados de identidad no sustituyen las comprobaciones de folios, estatus, contactos, participaciones y documentos.</p>
            <dl class="mt-4 grid gap-3 text-sm sm:grid-cols-3">
              <div><dt>Filas revisadas</dt><dd>{{ s.resumen.filas_excel }}</dd></div>
              <div><dt>Observaciones totales</dt><dd>{{ s.resumen.observaciones_excel }}</dd></div>
              <div><dt>Observaciones mostradas</dt><dd>{{ s.observaciones.length }}</dd></div>
            </dl>
            @if (s.hay_mas_observaciones) { <p class="mt-3 text-sm">Existen observaciones adicionales no mostradas.</p> }
            @if (s.observaciones.length) {
              <div class="mt-5 overflow-x-auto"><table class="w-full text-left text-sm">
                <caption class="p-3 text-left font-semibold">Observaciones del servidor</caption>
                <thead><tr><th scope="col" class="p-3">Fila</th><th scope="col" class="p-3">Campo</th><th scope="col" class="p-3">Código</th></tr></thead>
                <tbody>@for (obs of s.observaciones; track $index) {
                  <tr class="border-t"><td class="p-3">{{ obs.fila || 'Archivo' }}</td><td class="p-3">{{ obs.campo }}</td><td class="p-3">{{ obs.codigo }}</td></tr>
                }</tbody>
              </table></div>
            }
            @if (s.conciliacion; as c) {
              <section aria-labelledby="conciliacion-identidad-titulo" class="mt-5 rounded-xl border border-[#a57f2c]/40 p-4">
                <h4 id="conciliacion-identidad-titulo" class="text-lg font-bold text-[#611232]">4. Conciliación preliminar de identidades</h4>
                @if (c.estado === 'COMPLETADA') {
                  <p class="mt-2 text-sm">Búsqueda completa de Personas, sin excluir estados institucionales. No se han registrado aspirantes ni vinculado identidades.</p>
                  <dl class="mt-4 grid gap-2 text-sm sm:grid-cols-2 lg:grid-cols-3">
                    <div class="rounded-lg bg-emerald-50 p-3"><dt>Candidatos a vínculo existente</dt><dd class="text-xl font-bold">{{ c.resumen['RC-01'] }}</dd></div>
                    <div class="rounded-lg bg-emerald-50 p-3"><dt>Candidatos a nueva Persona</dt><dd class="text-xl font-bold">{{ c.resumen['RC-02'] }}</dd></div>
                    <div class="rounded-lg bg-amber-50 p-3"><dt>Revisión institucional</dt><dd class="text-xl font-bold">{{ c.resumen['RC-03'] }}</dd></div>
                    <div class="rounded-lg bg-red-50 p-3"><dt>Conflictos bloqueantes</dt><dd class="text-xl font-bold">{{ c.resumen['RC-04'] }}</dd></div>
                    <div class="rounded-lg bg-red-50 p-3"><dt>Anomalías de integridad</dt><dd class="text-xl font-bold">{{ c.resumen['RC-05'] }}</dd></div>
                    <div class="rounded-lg bg-[#f7f7f5] p-3"><dt>Sin categoría</dt><dd class="text-xl font-bold">{{ c.resumen['SIN_CATEGORIA'] }}</dd></div>
                  </dl>
                  <p role="status" class="mt-3 font-semibold">{{ c.favorables }} candidaturas favorables · {{ c.pendientes }} pendientes de resolución</p>
                  <div class="mt-4 max-h-96 overflow-auto rounded-lg border border-[#ddd]">
                    <table class="w-full text-left text-sm">
                      <caption class="p-3 text-left font-semibold">Resultado por fila, sin datos personales</caption>
                      <thead class="sticky top-0 bg-[#f7f7f5] text-[#611232]"><tr><th scope="col" class="p-2">Fila</th><th scope="col" class="p-2">Categoría</th><th scope="col" class="p-2">Casos e incidencias</th><th scope="col" class="p-2">Contexto institucional</th></tr></thead>
                      <tbody>@for (fila of c.filas; track fila.fila) {
                        <tr class="border-t border-[#ddd]"><td class="p-2">{{ fila.fila }}</td><td class="p-2">{{ fila.categoria }}</td><td class="p-2">{{ fila.casos.join(', ') }} {{ fila.incidencias.join(', ') }}</td><td class="p-2">
                          @if (fila.contexto; as x) {
                            <p [class.text-emerald-800]="x.contexto_favorable" [class.text-red-800]="!x.contexto_favorable">{{ x.contexto_favorable ? 'Contexto favorable' : 'Contexto pendiente o bloqueado' }}</p>
                            <p>Folio / participación: {{ x.folio || 'No evaluado' }} · Estatus: {{ x.estatus || 'No evaluado' }}</p>
                            @if (x.contactos['TELEFONO_LOCAL']) { <p>Local {{ x.contactos['TELEFONO_LOCAL'] }} · Celular {{ x.contactos['TELEFONO_CELULAR'] }} · Correo {{ x.contactos['CORREO_PERSONAL'] }} · Alterno {{ x.contactos['TELEFONO_ALTERNO'] }}</p> }
                            <p>{{ x.incidencias.join(', ') }}</p>
                          } @else { No solicitado }
                        </td></tr>
                      }</tbody>
                    </table>
                  </div>
                  @if (c.filas[0]?.contexto) { <p class="mt-3 text-sm">RFP-01: asociación compatible; RFP-02: primera asociación; RFP-03: revisión; RFP-04: bloqueo; RFP-05: anomalía. REI-01: activo; REI-02: resolución; REI-03: suspensión; REI-04: inconsistencia; REI-05: Persona nueva. RCT-01: coincide; RCT-02: inicial; RCT-03: faltante; RCT-04: actualización; RCT-05: inconsistencia.</p><p class="mt-2 font-semibold text-[#611232]">Preliminar: no evalúa reenvíos ni documentos. No permite aceptar aspirantes.</p> }
                } @else if (c.estado === 'NO_DISPONIBLE') {
                  <p role="alert" class="mt-3 rounded-lg bg-red-50 p-3 text-red-900">No fue posible completar la búsqueda institucional. No se han emitido candidaturas; vuelve a seleccionar el Excel e intenta nuevamente.</p>
                } @else {
                  <p class="mt-3 rounded-lg bg-amber-50 p-3">Corrige primero las observaciones del Excel. No se consultaron identidades.</p>
                }
              </section>
            }
          </section>
        }

        @if (authContext.hasPermission('aspirantes.consultar_recepcion') && authContext.hasPermission('aspirantes.recibir_entregas')) {
          <app-aspirantes-recepcion-lotes [proceso]="proceso()" />
        }
        <footer class="text-sm text-[#555]">
          
          <p class="mt-2">La información y los documentos deben tratarse conforme a las autorizaciones y medidas de protección institucionales.</p>
        </footer>
      </div>
    </section>
  `,
})
export class AspirantesXlsxLocalPageComponent {
  readonly authContext = inject(AUTHENTICATION_CONTRACT);
  private archivo: File | null = null;
  private readonly api = inject(ASPIRANTES_EXCEL);
  private readonly destroyRef = inject(DestroyRef);
  readonly seleccionado = signal(false);
  readonly procesando = signal(false);
  readonly enviando = signal(false);
  readonly resultado = signal<ResultadoXlsxLocal | null>(null);
  readonly resultadoServidor = signal<ResultadoServidor | null>(null);
  readonly errorServidor = signal<string | null>(null);

  readonly procesos = signal<readonly ProcesoPrueba[]>([]);
  readonly proceso = signal('');
  readonly cargandoProcesos = signal(false);
  readonly mensajeProceso = signal<string | null>(null);

  async cargarProcesos(): Promise<void> {
    if (this.procesando() || this.cargandoProcesos()) return;
    this.cargandoProcesos.set(true);
    this.proceso.set('');
    this.resultadoServidor.set(null);
    this.procesos.set([]);
    this.mensajeProceso.set(null);
    try {
      const p = await firstValueFrom(this.api.procesos().pipe(takeUntilDestroyed(this.destroyRef)));
      if (!this.destroyRef.destroyed) { this.procesos.set(p); if (!p.length) this.mensajeProceso.set('No hay procesos de Reclutamiento disponibles.'); }
    } catch { if (!this.destroyRef.destroyed) this.mensajeProceso.set('No se pudo consultar el proceso o no tienes permiso.'); }
    finally { this.cargandoProcesos.set(false); }
  }
  seleccionarProceso(evento: Event): void {
    if (this.procesando() || this.cargandoProcesos()) return;
    const id = (evento.target as HTMLSelectElement).value;
    this.proceso.set(this.procesos().some(p => p.id_proceso === id) ? id : '');
    this.resultadoServidor.set(null);
    this.errorServidor.set(null);
  }

  seleccionar(evento: Event): void {
    if (this.procesando()) return;
    const entrada = evento.target as HTMLInputElement;
    this.archivo = entrada.files?.[0] ?? null;
    this.seleccionado.set(this.archivo !== null);
    this.resultado.set(null);
    this.resultadoServidor.set(null);
    this.errorServidor.set(null);
  }

  async validar(): Promise<void> {
    if (!this.archivo || this.procesando()) return;
    this.procesando.set(true);
    this.resultado.set(null);
    this.resultadoServidor.set(null);
    this.errorServidor.set(null);
    try {
      const resultado = await inspeccionarExcelLocal(this.archivo);
      if (!this.destroyRef.destroyed) this.resultado.set(resultado);
    } finally {
      this.procesando.set(false);
    }
  }

  async inspeccionarServidor(entrada: HTMLInputElement): Promise<void> {
    if (!this.archivo || !this.resultado() || this.procesando()) return;
    const archivo = this.archivo;
    this.procesando.set(true);
    this.enviando.set(true);
    this.errorServidor.set(null);
    this.resultadoServidor.set(null);
    try {
      const resultado = await firstValueFrom(this.api.inspeccionar(archivo, this.proceso() || undefined).pipe(takeUntilDestroyed(this.destroyRef)));
      if (!this.destroyRef.destroyed) this.resultadoServidor.set(resultado);
    } catch (error) {
      if (!this.destroyRef.destroyed) this.errorServidor.set(this.api.mensajeError(error));
    } finally {
      this.archivo = null;
      entrada.value = "";
      this.seleccionado.set(false);
      this.enviando.set(false);
      this.procesando.set(false);
    }
  }

  limpiar(entrada: HTMLInputElement): void {
    if (this.procesando()) return;
    entrada.value = "";
    this.archivo = null;
    this.seleccionado.set(false);
    this.resultado.set(null);
    this.resultadoServidor.set(null);
    this.errorServidor.set(null);
  }
}
