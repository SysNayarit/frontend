import { ChangeDetectorRef } from "@angular/core";
import { CommonModule } from "@angular/common";
import { HttpClient, HttpErrorResponse } from "@angular/common/http";
import { Component, OnInit, inject } from "@angular/core";
import { firstValueFrom } from "rxjs";
import { AuthService } from "../../../auth/auth.service";
import * as QRCode from "qrcode";

import { PersonListItem } from "../../../personas/person.models";
import { PersonService } from "../../../personas/person.service";

interface CredencialInstitucional {
  id_credencial: string;
  id_persona: string;
  folio: string;
  uid_qr: string;
  categoria: string;
  estado: string;
  vigente_desde: string | null;
  vigente_hasta: string | null;
}

interface RespuestaConsultaVigente {
  credencial: CredencialInstitucional | null;
}
interface RespuestaReposicion {
  message: string;
  credencial: CredencialInstitucional;
}
interface RespuestaEmision {
  message: string;
  credencial: CredencialInstitucional;
}

@Component({
  selector: "app-institutional-credential-issue-page",
  standalone: true,
  imports: [CommonModule],
  template: `
    <section class="mx-auto max-w-5xl space-y-5 p-5">
      <header class="rounded-xl border bg-white p-5">
        <h1 class="text-2xl font-bold text-[#611232]">
          Emisión y administración de credenciales
        </h1>
        <p class="mt-2 text-sm text-gray-700">
          Seleccione una Persona registrada en SIGA.
          La identidad y el folio no se capturan nuevamente.
        </p>
      </header>

      <ol aria-label="Pasos de credencialización"
          class="grid gap-3 text-sm sm:grid-cols-3">
        <li class="rounded-xl border border-[#a57f2c]/30 bg-white p-4">
          <strong class="text-[#611232]">1. Seleccionar Persona</strong>
          <p class="mt-1 text-gray-600">Localice al titular en SIGA.</p>
        </li>
        <li class="rounded-xl border border-[#a57f2c]/30 bg-white p-4">
          <strong class="text-[#611232]">2. Consultar estado</strong>
          <p class="mt-1 text-gray-600">Verifique si existe una credencial vigente.</p>
        </li>
        <li class="rounded-xl border border-[#a57f2c]/30 bg-white p-4">
          <strong class="text-[#611232]">3. Realizar operación</strong>
          <p class="mt-1 text-gray-600">Emita, administre o imprima según corresponda.</p>
        </li>
      </ol>

      <p
        *ngIf="error"
        role="alert"
        class="rounded-lg border border-red-300 bg-red-50 p-3 text-red-800"
      >
        {{ error }}
      </p>

      <p
        *ngIf="aviso"
        role="status"
        class="rounded-lg border border-green-300 bg-green-50 p-3 text-green-900"
      >
        {{ aviso }}
      </p>

      <div class="rounded-xl border bg-white p-5">
        <h2 class="mb-3 text-lg font-semibold">1. Seleccionar Persona</h2>

        <p *ngIf="cargandoPersonas" class="py-2">
          Consultando Personas...
        </p>

        <div class="overflow-x-auto">
          <table class="w-full text-left text-sm">
            <thead class="border-b bg-gray-100">
              <tr>
                <th class="p-3">Seleccion</th>
                <th class="p-3">Expediente</th>
                <th class="p-3">Persona</th>
                <th class="p-3">Estado</th>
              </tr>
            </thead>

            <tbody>
              <tr
                *ngFor="let person of personas"
                class="border-b"
              >
                <td class="p-3">
                  <input
                    type="radio"
                    name="titularCredencial"
                    [value]="person.id_persona"
                    [checked]="titular?.id_persona === person.id_persona"
                    [disabled]="emitiendo"
                    (change)="seleccionar(person)"
                    [attr.aria-label]="'Seleccionar ' + person.nombres"
                  />
                </td>

                <td class="p-3">
                  {{ person.num_expediente }}
                </td>

                <td class="p-3">
                  {{ nombreCompleto(person) }}
                </td>

                <td class="p-3">
                  {{ person.estatus }}
                </td>
              </tr>

              <tr *ngIf="!cargandoPersonas && personas.length === 0">
                <td colspan="4" class="p-4">
                  No hay Personas disponibles en esta pagina.
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="mt-4 flex items-center gap-3">
          <button
            type="button"
            class="rounded border px-3 py-2 disabled:opacity-50"
            [disabled]="cargandoPersonas || emitiendo || pagina <= 1"
            (click)="cargarPersonas(pagina - 1)"
          >
            Anterior
          </button>

          <span>Pagina {{ pagina }} de {{ totalPaginas }}</span>

          <button
            type="button"
            class="rounded border px-3 py-2 disabled:opacity-50"
            [disabled]="cargandoPersonas || emitiendo || pagina >= totalPaginas"
            (click)="cargarPersonas(pagina + 1)"
          >
            Siguiente
          </button>
        </div>
      </div>

      <section
        *ngIf="titular"
        class="space-y-3 rounded-xl border bg-white p-5"
        aria-label="Consulta de credencial vigente"
      >
        <h2 class="text-lg font-semibold">
          2. Estado de la credencial
        </h2>

        <p *ngIf="consultandoVigente" role="status">
          Consultando estado institucional...
        </p>

        <p
          *ngIf="!consultandoVigente && !consultaVigenteVerificada"
          class="text-amber-800"
        >
          La emision permanece bloqueada hasta verificar la
          credencial vigente.
        </p>

        <p
          *ngIf="consultaVigenteVerificada && !credencialVigente"
          role="status"
        >
          La Persona no tiene una credencial vigente registrada.
        </p>

        <dl
          *ngIf="credencialVigente as vigente"
          class="grid gap-3 text-sm sm:grid-cols-2"
        >
          <div>
            <dt class="font-semibold">Folio</dt>
            <dd>{{ vigente.folio }}</dd>
          </div>
          <div>
            <dt class="font-semibold">Categoria</dt>
            <dd>{{ vigente.categoria }}</dd>
          </div>
          <div>
            <dt class="font-semibold">Estado</dt>
            <dd>{{ vigente.estado }}</dd>
          </div>
          <div>
            <dt class="font-semibold">Inicio de vigencia</dt>
            <dd>{{ vigente.vigente_desde || "No especificado" }}</dd>
          </div>
        </dl>

        <p *ngIf="credencialVigente" class="text-amber-800">
          Ya existe una credencial vigente. No puede emitirse otra.
        </p>
      </section>
      <section
        *ngIf="credencialVigente as vigente"
        class="space-y-3 rounded-xl border bg-white p-5"
        aria-label="Administracion de credencial institucional"
      >
        <h2 class="text-lg font-semibold">
          Administrar credencial vigente
        </h2>

        <p>Folio: <strong>{{ vigente.folio }}</strong></p>

        <p class="text-sm">
          La reposicion invalida la credencial anterior y emite una
          nueva. La revocacion invalida la credencial sin reemplazarla.
        </p>

        <div *ngIf="!accionCredencialPendiente" class="flex flex-wrap gap-3">
          <button
            type="button"
            class="rounded-lg border px-4 py-2"
            [disabled]="operandoCredencial || emitiendo || consultandoVigente"
            (click)="solicitarAccionCredencial('reponer')"
          >
            Reponer credencial
          </button>

          <button
            type="button"
            class="rounded-lg border px-4 py-2"
            [disabled]="operandoCredencial || emitiendo || consultandoVigente"
            (click)="solicitarAccionCredencial('revocar')"
          >
            Revocar credencial
          </button>
        </div>

        <div
          *ngIf="accionCredencialPendiente as accion"
          class="space-y-3 rounded-lg border p-4"
        >
          <p class="font-semibold">
            Confirmar {{ accion === "reponer" ? "reposicion" : "revocacion" }}
          </p>

          <p class="text-sm">
            La operacion afectara la vigencia institucional y
            quedara registrada en el historial.
          </p>

          <label class="block font-medium" for="motivoAccionCredencial">
            Motivo obligatorio
          </label>

          <textarea
            id="motivoAccionCredencial"
            #campoMotivo
            rows="3"
            maxlength="1000"
            class="w-full rounded-lg border p-3"
            [value]="motivoAccionCredencial"
            [disabled]="operandoCredencial"
            (input)="motivoAccionCredencial = campoMotivo.value"
          ></textarea>

          <div class="flex flex-wrap gap-3">
            <button
              type="button"
              class="rounded-lg border px-4 py-2"
              [disabled]="operandoCredencial ||
                !motivoAccionCredencial.trim() ||
                !consultaVigenteVerificada"
              (click)="ejecutarAccionCredencial()"
            >
              {{ operandoCredencial ? "Procesando..." :
                accion === "reponer" ?
                "Confirmar reposicion" : "Confirmar revocacion" }}
            </button>

            <button
              type="button"
              class="rounded-lg border px-4 py-2"
              [disabled]="operandoCredencial"
              (click)="cancelarAccionCredencial()"
            >
              Cancelar
            </button>
          </div>
        </div>
      </section>
      <section
        *ngIf="credencialVigente as vigente"
        class="space-y-4 rounded-xl border bg-white p-5"
        aria-label="Codigo QR de credencial institucional"
      >
        <h2 class="text-lg font-semibold">
          QR de la credencial vigente
        </h2>

        <p class="text-sm">
          El QR utiliza el identificador opaco registrado en SIGA.
          No contiene nombre, expediente ni datos personales.
        </p>

        <p>
          Folio: <strong>{{ vigente.folio }}</strong>
        </p>

        <button
          type="button"
          class="rounded-lg border px-4 py-2 disabled:opacity-50"
          [disabled]="generandoQrInstitucional ||
            operandoCredencial || emitiendo ||
            consultandoVigente || !consultaVigenteVerificada"
          (click)="generarQrInstitucional()"
        >
          {{ generandoQrInstitucional
            ? "Preparando QR..."
            : "Mostrar QR institucional" }}
        </button>

        <div
          *ngIf="imagenQrInstitucional &&
            qrCredencialId === vigente.id_credencial"
          class="space-y-3"
        >
          <img
            [src]="imagenQrInstitucional"
            alt="QR de la credencial institucional vigente"
            width="320"
            height="320"
            class="max-w-full"
          />

          <button
            type="button"
            class="rounded-lg border px-4 py-2"
            [disabled]="operandoCredencial || emitiendo ||
              consultandoVigente || !consultaVigenteVerificada"
            (click)="descargarQrInstitucional()"
          >
            Descargar QR PNG
          </button>

          <button
            type="button"
            class="rounded-lg border px-4 py-2 disabled:opacity-50"
            [disabled]="operandoCredencial || emitiendo ||
              generandoQrInstitucional || consultandoVigente ||
              !consultaVigenteVerificada ||
              !!accionCredencialPendiente"
            (click)="abrirCredencialImprimible()"
          >
            Abrir credencial imprimible
          </button>

          <p class="text-xs text-gray-600">
            La impresion utiliza datos existentes de SIGA.
            Puede guardar la credencial como PDF desde el navegador.
          </p>

          <p class="text-xs text-gray-600">
            Esta descarga contiene solamente el QR.
            No sustituye la credencial institucional completa.
          </p>
        </div>
      </section>
      <section
        *ngIf="titular"
        class="space-y-3 rounded-xl border border-[#a57f2c]/40 bg-white p-5"
        aria-label="Reautenticacion de operaciones sensibles"
      >
        <h2 class="text-lg font-semibold text-[#611232]">
          Confirmar sesion para operaciones sensibles
        </h2>

        <p class="text-sm text-gray-700">
          Si SIGA solicita reautenticacion al emitir, reponer o
          revocar, confirme aqui su contraseña institucional.
        </p>

        <form
          class="flex flex-col gap-3"
          (submit)="confirmarSesionCredencial($event, claveCredencial)"
        >
          <label
            for="claveReautenticacionCredencial"
            class="font-semibold"
          >
            Contraseña del Usuario SIGA
          </label>

          <input
            #claveCredencial
            id="claveReautenticacionCredencial"
            type="password"
            autocomplete="current-password"
            required
            class="w-full rounded border px-3 py-2"
            [disabled]="reautenticando"
          />

          <button
            type="submit"
            class="self-start rounded bg-[#611232] px-4 py-2 font-semibold text-white disabled:opacity-50"
            [disabled]="reautenticando"
          >
            {{ reautenticando ? "Confirmando..." : "Confirmar sesión" }}
          </button>
        </form>

        <p *ngIf="mensajeReautenticacion" role="status"
           class="text-sm text-green-800">
          {{ mensajeReautenticacion }}
        </p>

        <p *ngIf="errorReautenticacion" role="alert"
           class="text-sm text-red-800">
          {{ errorReautenticacion }}
        </p>
      </section>

      <form
        *ngIf="!credencialVigente"
        class="space-y-4 rounded-xl border bg-white p-5"
        (submit)="emitir($event)"
      >
        <h2 class="text-lg font-semibold text-[#611232]">3. Emitir nueva credencial</h2>

        <div *ngIf="titular" class="rounded bg-gray-50 p-3">
          <p class="font-semibold">{{ nombreCompleto(titular) }}</p>
          <p>Expediente: {{ titular.num_expediente }}</p>
          <p>Estado institucional: {{ titular.estatus }}</p>
        </div>

        <p *ngIf="!titular">
          Seleccione primero una Persona del listado.
        </p>

        <label class="block space-y-2">
          <span class="font-semibold">Categoria institucional</span>
          <input
            #campoCategoria
            type="text"
            maxlength="40"
            class="w-full rounded border px-3 py-2 uppercase"
            placeholder="Categoria autorizada"
            [value]="categoria"
            [disabled]="emitiendo"
            (input)="categoria = campoCategoria.value.toUpperCase().trim()"
          />
          <span class="block text-xs text-gray-600">
            Utilice la categoria institucional correspondiente.
            No se asigna automaticamente.
          </span>
        </label>

        <button
          type="submit"
          class="rounded bg-[#611232] px-5 py-3 font-semibold text-white disabled:opacity-50"
          [disabled]="!titular || emitiendo || cargandoPersonas ||
            consultandoVigente || !consultaVigenteVerificada ||
            !!credencialVigente"
        >
          {{ emitiendo ? "Emitiendo..." : "Emitir credencial" }}
        </button>
      </form>

      <section
        *ngIf="credencialEmitida as credencial"
        class="space-y-3 rounded-xl border bg-white p-5"
        aria-label="Resultado de emision"
      >
        <h2 class="text-lg font-semibold">
          Credencial institucional emitida
        </h2>

        <dl class="grid gap-3 text-sm sm:grid-cols-2">
          <div>
            <dt class="font-semibold">Folio</dt>
            <dd>{{ credencial.folio }}</dd>
          </div>
          <div>
            <dt class="font-semibold">Categoria</dt>
            <dd>{{ credencial.categoria }}</dd>
          </div>
          <div>
            <dt class="font-semibold">Estado</dt>
            <dd>{{ credencial.estado }}</dd>
          </div>
          <div>
            <dt class="font-semibold">Vigente desde</dt>
            <dd>{{ credencial.vigente_desde || "No especificado" }}</dd>
          </div>
          <div>
            <dt class="font-semibold">Vigente hasta</dt>
            <dd>{{ credencial.vigente_hasta || "No especificado" }}</dd>
          </div>
          <div>
            <dt class="font-semibold">Identificador de credencial</dt>
            <dd class="break-all">{{ credencial.id_credencial }}</dd>
          </div>
        </dl>

        <p class="text-xs text-gray-600">
          Esta pantalla presenta el resultado confirmado por la API.
          Para imprimir la credencial, utilice la opción Abrir credencial imprimible en la sección del QR vigente.
        </p>
      </section>
    </section>
  `,
})
export class InstitutionalCredentialIssuePageComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly auth = inject(AuthService);
  private readonly personService = inject(PersonService);

  personas: PersonListItem[] = [];
  titular: PersonListItem | null = null;
  pagina = 1;
  totalPaginas = 1;
  cargandoPersonas = false;
  emitiendo = false;
  categoria = "";
  error = "";
  aviso = "";
  credencialEmitida: CredencialInstitucional | null = null;
  credencialVigente: CredencialInstitucional | null = null;
  imagenQrInstitucional: string | null = null;
  qrCredencialId: string | null = null;
  generandoQrInstitucional = false;
  accionCredencialPendiente: "reponer" | "revocar" | null = null;
  motivoAccionCredencial = "";
  operandoCredencial = false;
  consultandoVigente = false;
  consultaVigenteVerificada = false;

  reautenticando = false;
  mensajeReautenticacion = "";
  errorReautenticacion = "";

  async confirmarSesionCredencial(
    event: Event,
    campo: HTMLInputElement,
  ): Promise<void> {
    event.preventDefault();

    if (!this.titular || this.reautenticando || !campo.value) {
      return;
    }

    this.reautenticando = true;
    this.mensajeReautenticacion = "";
    this.errorReautenticacion = "";

    const password = campo.value;

    try {
      await firstValueFrom(this.auth.reauthenticate(password));
      this.mensajeReautenticacion =
        "Reautenticacion confirmada. Puede continuar con su operacion.";
    } catch (error: unknown) {
      if (error instanceof HttpErrorResponse && error.status === 422) {
        this.errorReautenticacion =
          "La contraseña no fue aceptada.";
      } else if (
        error instanceof HttpErrorResponse && error.status === 429
      ) {
        this.errorReautenticacion =
          "Demasiados intentos. Intente nuevamente mas tarde.";
      } else {
        this.errorReautenticacion =
          "No fue posible confirmar la sesion institucional.";
      }
    } finally {
      campo.value = "";
      this.reautenticando = false;
    }
  }

  ngOnInit(): void {
    void this.cargarPersonas(1);
  }

  nombreCompleto(person: PersonListItem): string {
    return [
      person.nombres,
      person.apellido_paterno,
      person.apellido_materno,
    ].filter(Boolean).join(" ");
  }

  seleccionar(person: PersonListItem): void {
    if (this.operandoCredencial) {
      return;
    }

    this.accionCredencialPendiente = null;
    this.motivoAccionCredencial = "";
    if (this.emitiendo) {
      return;
    }

    this.titular = person;
    this.limpiarQrInstitucional();
    this.credencialEmitida = null;
    this.credencialVigente = null;
    this.consultaVigenteVerificada = false;
    this.aviso = "";
    this.error = "";
    void this.consultarCredencialVigente(person.id_persona);
  }

  async consultarCredencialVigente(personId: string): Promise<void> {
    this.limpiarQrInstitucional();
    this.consultandoVigente = true;
    this.consultaVigenteVerificada = false;
    this.credencialVigente = null;

    try {
      const response = await firstValueFrom(
        this.http.get<RespuestaConsultaVigente>(
          `/api/credenciales/institucionales/personas/${encodeURIComponent(personId)}/vigente`,
        ),
      );

      if (this.titular?.id_persona !== personId) {
        return;
      }

      if (!response || !("credencial" in response)) {
        throw new Error("Respuesta de consulta incompleta.");
      }

      this.credencialVigente = response.credencial;
      this.consultaVigenteVerificada = true;
    } catch (error: unknown) {
      if (this.titular?.id_persona === personId) {
        this.credencialVigente = null;
        this.consultaVigenteVerificada = false;
        this.error = this.mensajeError(
          error,
          "consultar la credencial vigente",
        );
      }
    } finally {
      if (this.titular?.id_persona === personId) {
        this.consultandoVigente = false;
        this.cdr.markForCheck();
      }
    }
  }

  async cargarPersonas(page: number): Promise<void> {
    if (this.operandoCredencial) {
      return;
    }

    this.accionCredencialPendiente = null;
    this.motivoAccionCredencial = "";
    if (this.cargandoPersonas || this.emitiendo || page < 1) {
      return;
    }

    this.cargandoPersonas = true;
    this.error = "";

    try {
      const response = await firstValueFrom(this.personService.list(page));
      this.personas = response.data;
      this.pagina = response.meta.current_page;
      this.totalPaginas = Math.max(1, response.meta.last_page);
      this.titular = null;
      this.limpiarQrInstitucional();
      this.credencialEmitida = null;
      this.credencialVigente = null;
      this.consultaVigenteVerificada = false;
      this.consultandoVigente = false;
      this.aviso = "";
    } catch (error: unknown) {
      this.error = this.mensajeError(error, "consultar Personas");
    } finally {
      this.cargandoPersonas = false;
      this.cdr.markForCheck();
    }
  }

  solicitarAccionCredencial(
    accion: "reponer" | "revocar",
  ): void {
    if (
      this.operandoCredencial ||
      this.emitiendo ||
      this.consultandoVigente ||
      !this.consultaVigenteVerificada ||
      !this.titular ||
      !this.credencialVigente
    ) {
      return;
    }

    this.accionCredencialPendiente = accion;
    this.motivoAccionCredencial = "";
    this.error = "";
    this.aviso = "";
  }

  cancelarAccionCredencial(): void {
    if (this.operandoCredencial) {
      return;
    }

    this.accionCredencialPendiente = null;
    this.motivoAccionCredencial = "";
  }

  async ejecutarAccionCredencial(): Promise<void> {
    const accion = this.accionCredencialPendiente;
    const credencial = this.credencialVigente;
    const idPersona = this.titular?.id_persona;
    const motivo = this.motivoAccionCredencial.trim();

    if (
      !accion ||
      !credencial ||
      !idPersona ||
      this.operandoCredencial ||
      this.emitiendo ||
      this.consultandoVigente ||
      !this.consultaVigenteVerificada ||
      !motivo ||
      motivo.length > 1000
    ) {
      return;
    }

    this.operandoCredencial = true;
    this.error = "";
    this.aviso = "";

    const url =
      `/api/credenciales/${encodeURIComponent(credencial.id_credencial)}/${accion}`;

    try {
      if (accion === "reponer") {
        const respuesta = await firstValueFrom(
          this.http.post<RespuestaReposicion>(url, { motivo }),
        );

        if (
          !respuesta?.credencial ||
          respuesta.credencial.id_persona !== idPersona
        ) {
          throw new Error("Respuesta institucional incompleta.");
        }

        this.credencialVigente = respuesta.credencial;
        this.credencialEmitida = null;
        this.consultaVigenteVerificada = true;
        this.aviso = respuesta.message || "Credencial repuesta.";
      } else {
        const respuesta = await firstValueFrom(
          this.http.post<{ message: string }>(url, { motivo }),
        );

        this.credencialVigente = null;
        this.credencialEmitida = null;
        this.consultaVigenteVerificada = false;

        await this.consultarCredencialVigente(idPersona);

        if (!this.consultaVigenteVerificada) {
          throw new Error(
            "La revocacion fue aceptada, pero no se pudo verificar el estado actual.",
          );
        }

        this.aviso = respuesta?.message || "Credencial revocada.";
      }

      this.accionCredencialPendiente = null;
      this.motivoAccionCredencial = "";
    } catch (error: unknown) {
      this.error = this.mensajeError(
        error,
        accion === "reponer" ? "reponer la credencial" : "revocar la credencial",
      );

      // Ante un resultado incierto, impedir nuevas operaciones
      // hasta volver a seleccionar y consultar la Persona.
      this.credencialVigente = null;
      this.consultaVigenteVerificada = false;
      this.accionCredencialPendiente = null;
      this.motivoAccionCredencial = "";
    } finally {
      this.operandoCredencial = false;
    }
  }
  private limpiarQrInstitucional(): void {
    this.imagenQrInstitucional = null;
    this.qrCredencialId = null;
  }

  async generarQrInstitucional(): Promise<void> {
    const vigente = this.credencialVigente;
    const personaId = this.titular?.id_persona;

    if (
      !vigente ||
      !personaId ||
      vigente.id_persona !== personaId ||
      vigente.estado !== "VIGENTE" ||
      this.generandoQrInstitucional ||
      this.operandoCredencial ||
      this.emitiendo ||
      this.consultandoVigente ||
      !this.consultaVigenteVerificada
    ) {
      return;
    }

    const uuid =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

    if (!uuid.test(vigente.uid_qr)) {
      this.error = "La credencial no tiene un UID QR valido.";
      return;
    }

    this.generandoQrInstitucional = true;
    this.limpiarQrInstitucional();
    this.error = "";

    try {
      const imagen = await QRCode.toDataURL(vigente.uid_qr, {
        errorCorrectionLevel: "M",
        margin: 3,
        width: 320,
      });

      if (
        this.titular?.id_persona !== personaId ||
        this.credencialVigente?.id_credencial !== vigente.id_credencial ||
        !this.consultaVigenteVerificada
      ) {
        return;
      }

      this.imagenQrInstitucional = imagen;
      this.qrCredencialId = vigente.id_credencial;
    } catch {
      if (this.titular?.id_persona === personaId) {
        this.error = "No fue posible generar la imagen del QR.";
      }
    } finally {
      this.generandoQrInstitucional = false;
    }
  }

  descargarQrInstitucional(): void {
    const vigente = this.credencialVigente;

    if (
      !vigente ||
      !this.titular ||
      vigente.id_persona !== this.titular.id_persona ||
      vigente.estado !== "VIGENTE" ||
      !this.consultaVigenteVerificada ||
      this.operandoCredencial ||
      this.emitiendo ||
      this.consultandoVigente ||
      this.qrCredencialId !== vigente.id_credencial ||
      !this.imagenQrInstitucional
    ) {
      return;
    }

    const enlace = document.createElement("a");
    const folioSeguro = vigente.folio.replace(/[^A-Z0-9-]/gi, "");

    enlace.href = this.imagenQrInstitucional;
    enlace.download = `SIGA-QR-INSTITUCIONAL-${folioSeguro}.png`;

    document.body.appendChild(enlace);
    enlace.click();
    enlace.remove();
  }
  abrirCredencialImprimible(): void {
    const credencial = this.credencialVigente;
    const persona = this.titular;
    const imagen = this.imagenQrInstitucional;

    if (
      !credencial ||
      !persona ||
      !imagen ||
      credencial.id_persona !== persona.id_persona ||
      credencial.estado !== "VIGENTE" ||
      this.qrCredencialId !== credencial.id_credencial ||
      !this.consultaVigenteVerificada ||
      this.operandoCredencial ||
      this.emitiendo ||
      this.generandoQrInstitucional ||
      this.consultandoVigente ||
      this.accionCredencialPendiente !== null
    ) {
      return;
    }

    if (!/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(imagen)) {
      this.error = "La imagen QR no tiene un formato valido.";
      return;
    }

    const nombre = this.nombreCompleto(persona).trim();

    if (!nombre || !credencial.folio) {
      this.error = "Faltan datos para presentar la credencial.";
      return;
    }

    // Abrir directamente desde la accion del usuario para
    // evitar la restriccion de ventanas emergentes.
    const ventana = window.open(
      "",
      "_blank",
      "width=920,height=680",
    );

    if (!ventana) {
      this.error =
        "El navegador bloqueo la ventana de impresion.";
      return;
    }

    ventana.opener = null;

    const doc = ventana.document;
    doc.title = "SIGA - Credencial institucional";

    // Construir el documento con textContent:
    // los datos de Persona nunca se interpretan como HTML.
    const estilos = doc.createElement("style");

    estilos.textContent = `
      @page {
        size: A4;
        margin: 12mm;
      }

      * {
        box-sizing: border-box;
      }

      body {
        margin: 0;
        padding: 20px;
        background: #f7f7f5;
        font-family: Arial, sans-serif;
        color: #161a1d;
      }

      .acciones {
        margin-bottom: 18px;
      }

      .acciones button {
        padding: 10px 16px;
        border: 0;
        border-radius: 6px;
        background: #611232;
        color: white;
        cursor: pointer;
      }

      .credencial {
        width: 85.6mm;
        min-height: 54mm;
        padding: 4mm;
        border: 1px solid #611232;
        border-radius: 3mm;
        background: white;
        overflow-wrap: anywhere;
      }

      .encabezado {
        border-bottom: 1px solid #a57f2c;
        padding-bottom: 2mm;
        margin-bottom: 2mm;
        color: #611232;
        font-size: 10pt;
        font-weight: bold;
      }

      .subtitulo {
        font-size: 6.5pt;
        color: #555;
        font-weight: normal;
        margin-top: 1mm;
      }

      .cuerpo {
        display: grid;
        grid-template-columns: minmax(0, 1fr) 28mm;
        gap: 2mm;
      }

      .campo {
        margin-bottom: 1.5mm;
      }

      .etiqueta {
        display: block;
        font-size: 5.5pt;
        color: #555;
      }

      .valor {
        display: block;
        font-size: 7.5pt;
        font-weight: bold;
      }

      .qr {
        width: 27mm;
        height: 27mm;
        object-fit: contain;
      }

      .pie {
        font-size: 5.5pt;
        color: #555;
        margin-top: 2mm;
        border-top: 1px solid #ddd;
        padding-top: 1mm;
      }

      .nota {
        margin-top: 12px;
        font-size: 12px;
        max-width: 650px;
      }

      @media print {
        body {
          padding: 0;
          background: white;
        }

        .acciones, .nota {
          display: none !important;
        }

        .credencial {
          break-inside: avoid;
          print-color-adjust: exact;
          -webkit-print-color-adjust: exact;
        }
      }
    `;

    doc.head.appendChild(estilos);

    const acciones = doc.createElement("div");
    acciones.className = "acciones";

    const boton = doc.createElement("button");
    boton.type = "button";
    boton.textContent = "Imprimir o guardar como PDF";
    boton.addEventListener("click", () => ventana.print());

    acciones.appendChild(boton);

    const tarjeta = doc.createElement("section");
    tarjeta.className = "credencial";

    const encabezado = doc.createElement("header");
    encabezado.className = "encabezado";
    encabezado.textContent = "SIGA | CREDENCIAL INSTITUCIONAL";

    const subtitulo = doc.createElement("div");
    subtitulo.className = "subtitulo";
    subtitulo.textContent =
      "Documento vinculado al registro institucional";
    encabezado.appendChild(subtitulo);

    const cuerpo = doc.createElement("div");
    cuerpo.className = "cuerpo";

    const datos = doc.createElement("div");

    const agregarCampo = (
      etiqueta: string,
      valor: string,
    ): void => {
      const campo = doc.createElement("div");
      campo.className = "campo";

      const label = doc.createElement("span");
      label.className = "etiqueta";
      label.textContent = etiqueta;

      const contenido = doc.createElement("span");
      contenido.className = "valor";
      contenido.textContent = valor;

      campo.append(label, contenido);
      datos.appendChild(campo);
    };

    agregarCampo("TITULAR", nombre);
    agregarCampo("EXPEDIENTE", persona.num_expediente);
    agregarCampo("CATEGORIA", credencial.categoria);
    agregarCampo("FOLIO", credencial.folio);
    agregarCampo(
      "VIGENCIA DESDE",
      credencial.vigente_desde || "No especificada",
    );
    agregarCampo(
      "VIGENCIA HASTA",
      credencial.vigente_hasta || "Sin fecha registrada",
    );

    const qr = doc.createElement("img");
    qr.className = "qr";
    qr.src = imagen;
    qr.alt = "Codigo QR de validacion institucional";

    cuerpo.append(datos, qr);

    const pie = doc.createElement("footer");
    pie.className = "pie";
    pie.textContent =
      "Verifique la vigencia actual escaneando el QR en SIGA.";

    tarjeta.append(encabezado, cuerpo, pie);

    const nota = doc.createElement("p");
    nota.className = "nota";
    nota.textContent =
      "Esta version utiliza los datos disponibles en SIGA. " +
      "No incluye fotografia ni emblemas oficiales no confirmados.";

    doc.body.replaceChildren(acciones, tarjeta, nota);
    ventana.focus();
  }
  async emitir(event: Event): Promise<void> {
    event.preventDefault();

    if (
      !this.titular ||
      this.emitiendo ||
      this.consultandoVigente ||
      !this.consultaVigenteVerificada ||
      this.credencialVigente !== null
    ) {
      return;
    }

    const categoria = this.categoria.trim().toUpperCase();

    if (!/^[A-Z][A-Z0-9_]{1,39}$/.test(categoria)) {
      this.error = "La categoria institucional tiene un formato invalido.";
      return;
    }

    this.emitiendo = true;
    this.error = "";
    this.aviso = "";
    this.credencialEmitida = null;

    try {
      const response = await firstValueFrom(
        this.http.post<RespuestaEmision>(
          "/api/credenciales/emitir",
          {
            id_persona: this.titular.id_persona,
            categoria,
          },
        ),
      );

      if (
        !response.credencial?.id_credencial ||
        !response.credencial?.folio
      ) {
        throw new Error("Respuesta institucional incompleta.");
      }

      this.credencialEmitida = response.credencial;
      this.credencialVigente = response.credencial;
      this.consultaVigenteVerificada = true;
      this.aviso = response.message || "Credencial emitida.";
    } catch (error: unknown) {
      this.error = this.mensajeError(error, "emitir la credencial");
    } finally {
      this.emitiendo = false;
    }
  }

  private mensajeError(error: unknown, operacion: string): string {
    if (error instanceof HttpErrorResponse) {
      if (error.status === 401) {
        return "La sesion no es valida. Vuelva a autenticarse.";
      }
      if (error.status === 423) {
        return "Se requiere reautenticacion reciente. Confirme su contraseña en esta pantalla y repita la operacion.";
      }
      if (error.status === 403) {
        return "La operacion requiere permisos o reautenticacion.";
      }
      if (error.status === 409) {
        return "No fue posible emitir la credencial. Revise su estado institucional.";
      }
      if (error.status === 422) {
        return "Los datos de emision no fueron aceptados por SIGA.";
      }
    }

    return `No fue posible ${operacion}.`;
  }
}