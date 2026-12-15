import { HttpErrorResponse } from "@angular/common/http";
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  signal,
} from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { FormsModule } from "@angular/forms";
import { firstValueFrom, Observable } from "rxjs";

import { AuthContextService } from "../../../auth/auth-context.service";
import { AuthService } from "../../../auth/auth.service";
import {
  AvailablePerson,
  WorkforceFilters,
  WorkforceMember,
  WorkforcePage,
  WorkforceRegistration,
  WorkforceService,
  WorkforceStatus,
} from "../../data-access/workforce.service";

@Component({
  selector: "app-workforce-members-page",
  standalone: true,
  imports: [FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: "./workforce-members-page.component.html",
})
export class WorkforceMembersPageComponent implements OnInit {
  private readonly service = inject(WorkforceService);
  private readonly auth = inject(AuthService);
  private readonly context = inject(AuthContextService);
  private readonly destroyRef = inject(DestroyRef);

  readonly user = this.context.user;

  readonly canView = computed(
    () => this.context.hasPermission("estado_fuerza.ver")
  );

  readonly canRegister = computed(
    () => this.canView() &&
      this.context.hasPermission("estado_fuerza.registrar") &&
      this.context.hasPermission("personas.ver")
  );

  readonly members = signal<WorkforcePage<WorkforceMember> | null>(null);
  readonly listLoading = signal(false);
  readonly listError = signal("");

  readonly detailRecord = signal<WorkforceMember | null>(null);
  readonly detailVisible = signal(false);
  readonly detailLoading = signal(false);
  readonly detailError = signal("");
  private detailVersion = 0;

  readonly registrationVisible = signal(false);
  readonly candidates = signal<WorkforcePage<AvailablePerson> | null>(null);
  readonly candidateLoading = signal(false);
  readonly candidateError = signal("");
  readonly selected = signal<AvailablePerson | null>(null);
  readonly saving = signal(false);
  readonly saveError = signal("");
  readonly notice = signal("");
  readonly warning = signal("");

  search = "";
  statusFilter: WorkforceStatus | "" = "";

  private appliedFilters: WorkforceFilters = {
    buscar: "",
    estatus_laboral: "",
  };

  candidateSearch = "";
  private appliedCandidateSearch = "";

  personnelNumber = "";
  incorporationDate = "";
  confirmed = false;

  readonly today = this.mexicoDate();

  ngOnInit(): void {
    void this.loadMembers(1);
  }

  private receive<T>(source: Observable<T>): Promise<T> {
    return firstValueFrom(
      source.pipe(takeUntilDestroyed(this.destroyRef))
    );
  }

  private mexicoDate(): string {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: "America/Mexico_City",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(new Date());

    const get = (type: string) =>
      parts.find(part => part.type === type)?.value ?? "";

    return `${get("year")}-${get("month")}-${get("day")}`;
  }

  name(person: AvailablePerson): string {
    return [
      person.nombres,
      person.apellido_paterno,
      person.apellido_materno,
    ].filter(Boolean).join(" ");
  }

  private errorText(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      switch (error.status) {
        case 401:
          return "La sesion ha finalizado.";
        case 403:
          return "No cuentas con permisos para esta operacion.";
        case 404:
          return "El registro solicitado ya no esta disponible.";
        case 409:
          return "La Persona o el numero de personal ya estan registrados.";
        case 419:
          return "La sesion de seguridad ha expirado. Vuelve a iniciar sesion.";
        case 422:
          return "El servidor rechazo los datos. Revisa la informacion capturada.";
        case 423:
          return "Se requiere una reautenticacion reciente.";
        case 429:
          return "Demasiadas solicitudes. Espera antes de continuar.";
      }
    }

    return "No fue posible completar la consulta. Intenta nuevamente.";
  }

  private validPage<T>(page: WorkforcePage<T>): boolean {
    return Array.isArray(page.data) &&
      Number.isInteger(page.total) &&
      Number.isInteger(page.current_page) &&
      Number.isInteger(page.last_page) &&
      page.per_page === 20;
  }

  applyFilters(): void {
    if (this.listLoading()) return;

    this.appliedFilters = {
      buscar: this.search.trim(),
      estatus_laboral: this.statusFilter,
    };

    void this.loadMembers(1);
  }

  clearFilters(): void {
    this.search = "";
    this.statusFilter = "";
    this.applyFilters();
  }

  async loadMembers(page: number): Promise<void> {
    if (!this.canView() || this.listLoading() || page < 1) {
      return;
    }

    this.closeDetail();
    this.listLoading.set(true);
    this.listError.set("");
    this.members.set(null);

    try {
      const result = await this.receive(
        this.service.list(this.appliedFilters, page)
      );

      if (!this.validPage(result)) {
        throw new Error("Contrato de paginacion inesperado.");
      }

      this.members.set(result);
    } catch (error) {
      this.listError.set(this.errorText(error));
    } finally {
      this.listLoading.set(false);
    }
  }

  async openDetail(member: WorkforceMember): Promise<void> {
    if (!this.canView()) return;

    const version = ++this.detailVersion;

    this.detailVisible.set(true);
    this.detailLoading.set(true);
    this.detailRecord.set(null);
    this.detailError.set("");

    try {
      const result = await this.receive(
        this.service.detail(member.id_personal)
      );

      if (
        !result.data ||
        result.data.id_personal !== member.id_personal
      ) {
        throw new Error("Ficha inesperada.");
      }

      if (version === this.detailVersion) {
        this.detailRecord.set(result.data);
      }
    } catch (error) {
      if (version === this.detailVersion) {
        this.detailError.set(this.errorText(error));
      }
    } finally {
      if (version === this.detailVersion) {
        this.detailLoading.set(false);
      }
    }
  }

  closeDetail(): void {
    this.detailVersion++;
    this.detailVisible.set(false);
    this.detailLoading.set(false);
    this.detailRecord.set(null);
    this.detailError.set("");
  }

  openRegistration(): void {
    if (!this.canRegister() || this.saving()) return;

    this.notice.set("");
    this.warning.set("");
    this.saveError.set("");
    this.candidateError.set("");
    this.candidates.set(null);
    this.selected.set(null);
    this.candidateSearch = "";
    this.appliedCandidateSearch = "";
    this.personnelNumber = "";
    this.incorporationDate = "";
    this.confirmed = false;

    this.registrationVisible.set(true);
  }

  closeRegistration(): void {
    if (this.saving() || this.candidateLoading()) return;

    this.registrationVisible.set(false);
    this.selected.set(null);
    this.candidates.set(null);
    this.confirmed = false;
  }

  searchCandidates(): void {
    if (!this.canRegister() || this.candidateLoading()) {
      return;
    }

    const term = this.candidateSearch.trim();

    this.selected.set(null);
    this.confirmed = false;
    this.candidateError.set("");
    this.candidates.set(null);

    if (term.length < 2 || term.length > 100) {
      this.candidateError.set(
        "Introduce entre 2 y 100 caracteres."
      );
      return;
    }

    this.appliedCandidateSearch = term;

    void this.loadCandidates(1);
  }

  async loadCandidates(page: number): Promise<void> {
    if (
      !this.canRegister() ||
      this.candidateLoading() ||
      this.appliedCandidateSearch.length < 2 ||
      page < 1
    ) {
      return;
    }

    this.candidateLoading.set(true);
    this.candidateError.set("");
    this.candidates.set(null);

    try {
      const result = await this.receive(
        this.service.available(
          this.appliedCandidateSearch,
          page
        )
      );

      if (!this.validPage(result)) {
        throw new Error("Contrato de candidatos inesperado.");
      }

      this.candidates.set(result);
    } catch (error) {
      this.candidateError.set(this.errorText(error));
    } finally {
      this.candidateLoading.set(false);
    }
  }

  selectPerson(person: AvailablePerson): void {
    if (!this.canRegister() || this.saving()) return;

    this.selected.set(person);
    this.confirmed = false;
    this.saveError.set("");
  }

  async submitRegistration(
    credential: HTMLInputElement
  ): Promise<void> {
    if (!this.canRegister() || this.saving()) {
      credential.value = "";
      return;
    }

    const person = this.selected();
    const number = this.personnelNumber.trim().toUpperCase();
    const date = this.incorporationDate;
    const password = credential.value;

    credential.value = "";
    this.saveError.set("");
    this.notice.set("");
    this.warning.set("");

    if (
      !person ||
      !number ||
      number.length > 64 ||
      /[\p{C}]/u.test(number) ||
      !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
      date > this.today ||
      !this.confirmed ||
      !password
    ) {
      this.saveError.set(
        "Completa los campos, confirma el alta e introduce tu contrasena SIGA."
      );
      return;
    }

    const input: WorkforceRegistration = {
      id_persona: person.id_persona,
      numero_personal: number,
      fecha_incorporacion: date,
    };

    const revision = this.context.revision;
    let mutationSent = false;

    this.saving.set(true);

    try {
      await this.receive(
        this.auth.reauthenticate(password)
      );

      if (
        this.destroyRef.destroyed ||
        revision !== this.context.revision ||
        !this.canRegister()
      ) {
        throw new Error("Contexto de acceso modificado.");
      }

      mutationSent = true;

      const response = await this.receive(
        this.service.register(input)
      );

      const member = response.body?.data;

      if (
        response.status !== 201 ||
        !member?.id_personal ||
        member.id_persona !== person.id_persona
      ) {
        throw new Error("Alta sin confirmacion verificable.");
      }

      this.notice.set(
        `Registro laboral confirmado: ${member.numero_personal}.`
      );

      this.registrationVisible.set(false);
      this.selected.set(null);
      this.candidates.set(null);
      this.confirmed = false;

      this.search = member.numero_personal;
      this.statusFilter = "";

      this.appliedFilters = {
        buscar: member.numero_personal,
        estatus_laboral: "",
      };

      await this.loadMembers(1);
    } catch (error) {
      const status = error instanceof HttpErrorResponse
        ? error.status
        : 0;

      if (!mutationSent) {
        const message = status === 422
          ? "La contrasena SIGA no fue validada."
          : this.errorText(error);

        this.saveError.set(message);
      } else if (status === 0 || status >= 500) {
        this.registrationVisible.set(false);
        this.selected.set(null);
        this.confirmed = false;

        this.warning.set(
          "No fue posible confirmar el resultado del alta. " +
          "Consulta el padron por el numero capturado antes de intentar otro registro."
        );

        this.search = number;
        this.statusFilter = "";

        this.appliedFilters = {
          buscar: number,
          estatus_laboral: "",
        };

        if (!this.destroyRef.destroyed && this.canView()) {
          await this.loadMembers(1);
        }
      } else {
        this.saveError.set(this.errorText(error));
      }
    } finally {
      this.saving.set(false);
    }
  }
}
