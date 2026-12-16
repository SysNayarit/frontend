import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  OnInit,
  signal,
} from "@angular/core";
import { FormsModule } from "@angular/forms";
import { HttpErrorResponse } from "@angular/common/http";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { firstValueFrom, Observable } from "rxjs";

import { AuthService } from "../../../auth/auth.service";
import { AuthContextService } from "../../../auth/auth-context.service";

import { WorkforcePage } from "../../data-access/workforce.service";

import {
  AssignmentMember,
  AssignmentRecord,
  WorkforceAssignmentsService,
  WorkforceUnit,
} from "../../data-access/workforce-assignments.service";

@Component({
  selector: "app-workforce-assignments-page",
  standalone: true,
  imports: [FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: "./workforce-assignments-page.component.html",
})
export class WorkforceAssignmentsPageComponent implements OnInit {
  private readonly api = inject(WorkforceAssignmentsService);
  private readonly auth = inject(AuthService);
  private readonly context = inject(AuthContextService);
  private readonly destroyRef = inject(DestroyRef);

  readonly units = signal<WorkforcePage<WorkforceUnit> | null>(null);
  readonly members = signal<WorkforcePage<AssignmentMember> | null>(null);
  readonly history = signal<WorkforcePage<AssignmentRecord> | null>(null);

  readonly selected = signal<AssignmentMember | null>(null);
  readonly destination = signal<WorkforceUnit | null>(null);
  readonly parentUnit = signal<WorkforceUnit | null>(null);

  readonly busy = signal(false);
  readonly error = signal("");
  readonly notice = signal("");

  readonly canCreateUnit = computed(() =>
    this.context.hasPermission("estado_fuerza.unidades.administrar")
  );

  readonly canAssign = computed(() =>
    this.context.hasPermission("estado_fuerza.adscripciones.gestionar")
  );

  readonly canKardex = computed(() =>
    this.context.hasPermission("estado_fuerza.kardex.ver")
  );

  unitSearch = "";
  memberSearch = "";
  unitCode = "";
  unitName = "";
  reason = "";

  unitConfirm = false;
  movementConfirm = false;

  ngOnInit(): void {
    void this.run(async () => {
      await this.readUnits(1);
      await this.readMembers(1);
    });
  }

  private receive<T>(source: Observable<T>): Promise<T> {
    return firstValueFrom(
      source.pipe(takeUntilDestroyed(this.destroyRef))
    );
  }

  private async run(task: () => Promise<void>): Promise<void> {
    if (this.busy() || this.destroyRef.destroyed) return;

    this.busy.set(true);
    this.error.set("");
    this.notice.set("");

    try {
      await task();
    } catch (error: unknown) {
      if (this.notice()) {
        this.error.set(
          "La operación fue confirmada; falta actualizar la consulta."
        );
      } else if (error instanceof HttpErrorResponse) {
        this.error.set(
          error.status === 409
            ? "El registro cambió o ya existe. Actualiza la consulta."
            : error.status === 403
              ? "No cuentas con los permisos requeridos."
              : error.status === 422
                ? "Revisa los datos y la contraseña de confirmación."
                : error.status === 423
                  ? "Se requiere una nueva reautenticación."
                  : "No se confirmó el resultado. Consulta el padrón antes de repetir."
        );
      } else {
        this.error.set("No fue posible completar la operación.");
      }
    } finally {
      if (!this.destroyRef.destroyed) {
        this.busy.set(false);
      }
    }
  }

  private async readUnits(page: number): Promise<void> {
    this.units.set(
      await this.receive(this.api.units(this.unitSearch, page))
    );
  }

  private async readMembers(page: number): Promise<void> {
    const previous = this.selected()?.id_personal;

    const result = await this.receive(
      this.api.members(this.memberSearch, page)
    );

    this.members.set(result);

    const refreshed = previous
      ? result.data.find(m => m.id_personal === previous)
      : undefined;

    this.selected.set(refreshed ?? null);
    this.history.set(null);
    this.movementConfirm = false;
  }

  private async readHistory(page: number): Promise<void> {
    const member = this.selected();

    if (!member || !this.canKardex()) {
      this.history.set(null);
      return;
    }

    this.history.set(
      await this.receive(this.api.kardex(member.id_personal, page))
    );
  }

  loadUnits(page = 1): void {
    void this.run(() => this.readUnits(page));
  }

  loadMembers(page = 1): void {
    void this.run(async () => {
      await this.readMembers(page);
      await this.readHistory(1);
    });
  }

  loadKardex(page = 1): void {
    void this.run(() => this.readHistory(page));
  }

  selectMember(member: AssignmentMember): void {
    if (this.busy()) return;

    this.selected.set(member);
    this.destination.set(null);
    this.history.set(null);
    this.reason = "";
    this.movementConfirm = false;

    void this.run(() => this.readHistory(1));
  }

  selectDestination(unit: WorkforceUnit): void {
    if (this.busy() || !unit.activa || !this.canAssign()) return;

    this.destination.set(unit);
    this.movementConfirm = false;
  }

  selectParent(unit: WorkforceUnit): void {
    if (this.busy() || !unit.activa || !this.canCreateUnit()) return;

    this.parentUnit.set(unit);
    this.unitConfirm = false;
  }

  fullname(member: AssignmentMember): string {
    return [
      member.nombres,
      member.apellido_paterno,
      member.apellido_materno,
    ].filter(Boolean).join(" ");
  }

  dateLabel(value: string | null | undefined): string {
    if (!value) return "—";

    const date = new Date(
      value.replace(" ", "T").replace(/([+-]\d{2})$/, "$1:00")
    );

    if (Number.isNaN(date.getTime())) return value;

    return new Intl.DateTimeFormat("es-MX", {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: "America/Mexico_City",
    }).format(date);
  }

  createUnit(passwordInput: HTMLInputElement): void {
    if (this.busy() || !this.canCreateUnit()) {
      passwordInput.value = "";
      return;
    }

    const password = passwordInput.value;
    passwordInput.value = "";

    const input = {
      codigo: this.unitCode.trim().toUpperCase(),
      nombre: this.unitName.trim(),
      id_unidad_padre: this.parentUnit()?.id_unidad ?? null,
    };

    if (!this.unitConfirm || !password || !input.codigo || !input.nombre) {
      this.error.set("Completa los datos y confirma la creación.");
      return;
    }

    void this.run(async () => {
      const revision = this.context.revision;

      await this.receive(this.auth.reauthenticate(password));

      if (
        this.destroyRef.destroyed ||
        revision !== this.context.revision ||
        !this.canCreateUnit()
      ) {
        throw new Error("Contexto de acceso modificado.");
      }

      const result = await this.receive(this.api.createUnit(input));

      if (!result.data?.id_unidad) {
        throw new Error("Unidad no confirmada.");
      }

      this.notice.set(`Unidad registrada: ${result.data.codigo}.`);

      this.unitCode = "";
      this.unitName = "";
      this.parentUnit.set(null);
      this.unitConfirm = false;

      this.unitSearch = result.data.codigo;

      await this.readUnits(1);
    });
  }

  saveMovement(passwordInput: HTMLInputElement): void {
    const member = this.selected();
    const unit = this.destination();

    const password = passwordInput.value;
    passwordInput.value = "";

    if (
      this.busy() ||
      !this.canAssign() ||
      !member ||
      !unit ||
      !unit.activa ||
      member.estatus_laboral !== "ACTIVO"
    ) return;

    const reason = this.reason.trim();

    if (
      !this.movementConfirm ||
      !password ||
      member.id_unidad === unit.id_unidad ||
      (member.id_adscripcion !== null && !reason)
    ) {
      this.error.set(
        "Selecciona una unidad diferente, completa el motivo cuando corresponda y confirma."
      );
      return;
    }

    const input = {
      id_unidad: unit.id_unidad,
      id_adscripcion_anterior: member.id_adscripcion,
      motivo: reason || null,
    };

    void this.run(async () => {
      const revision = this.context.revision;

      await this.receive(this.auth.reauthenticate(password));

      if (
        this.destroyRef.destroyed ||
        revision !== this.context.revision ||
        !this.canAssign()
      ) {
        throw new Error("Contexto de acceso modificado.");
      }

      const result = await this.receive(
        this.api.assign(member.id_personal, input)
      );

      if (
        !result.data?.id_adscripcion ||
        result.data.id_personal !== member.id_personal ||
        result.data.id_unidad !== unit.id_unidad
      ) {
        throw new Error("Movimiento no confirmado.");
      }

      this.notice.set(
        result.data.tipo_movimiento === "TRASLADO"
          ? "Traslado confirmado."
          : "Adscripción inicial confirmada."
      );

      this.reason = "";
      this.destination.set(null);
      this.movementConfirm = false;

      this.memberSearch = member.numero_personal;

      await this.readMembers(1);
      await this.readHistory(1);
    });
  }
}
