import {
  Component, ChangeDetectionStrategy, DestroyRef, OnInit,
  ElementRef, QueryList, ViewChildren,
  computed, effect, inject, signal,
} from "@angular/core";

import { FormsModule } from "@angular/forms";
import { HttpErrorResponse } from "@angular/common/http";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { Observable, firstValueFrom } from "rxjs";

import { AuthService } from "../../../auth/auth.service";
import { AuthContextService } from "../../../auth/auth-context.service";
import { WorkforcePage } from "../../data-access/workforce.service";

import {
  WorkforceMonitoringService,
  MonitoringUnit,
  MonitoringAsset,
  MonitoringDevice,
  MonitoringAuthorization,
  MonitoringAssetType,
  MonitoringDeviceType,
  MonitoringPurpose,
} from "../../data-access/workforce-monitoring.service";

@Component({
  selector: "app-workforce-monitoring-page",
  standalone: true,
  imports: [FormsModule],
  templateUrl: "./workforce-monitoring-page.component.html",
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WorkforceMonitoringPageComponent implements OnInit {
  private readonly api = inject(WorkforceMonitoringService);
  private readonly auth = inject(AuthService);
  private readonly context = inject(AuthContextService);
  private readonly destroyRef = inject(DestroyRef);

  @ViewChildren("secret", { read: ElementRef })
  private passwords?: QueryList<ElementRef<HTMLInputElement>>;

  readonly units = signal<WorkforcePage<MonitoringUnit> | null>(null);
  readonly assets = signal<WorkforcePage<MonitoringAsset> | null>(null);
  readonly devices = signal<WorkforcePage<MonitoringDevice> | null>(null);
  readonly authorizations =
    signal<WorkforcePage<MonitoringAuthorization> | null>(null);

  readonly unit = signal<MonitoringUnit | null>(null);
  readonly asset = signal<MonitoringAsset | null>(null);
  readonly device = signal<MonitoringDevice | null>(null);
  readonly revokeTarget = signal<MonitoringAuthorization | null>(null);

  readonly busy = signal(false);
  readonly error = signal("");
  readonly notice = signal("");

  readonly canRead = computed(() =>
    this.context.hasPermission("estado_fuerza.ver") &&
    this.context.hasPermission("estado_fuerza.monitoreo.catalogo.ver")
  );

  readonly canCatalog = computed(() =>
    this.canRead() &&
    this.context.hasPermission("estado_fuerza.monitoreo.catalogo.administrar")
  );

  readonly canReadAuth = computed(() =>
    this.canRead() &&
    this.context.hasPermission("estado_fuerza.monitoreo.autorizaciones.ver")
  );

  readonly canAuthorize = computed(() =>
    this.canReadAuth() &&
    this.context.hasPermission("estado_fuerza.monitoreo.autorizaciones.administrar")
  );

  assetCode = "";
  assetName = "";
  assetType: MonitoringAssetType = "VEHICULO_INSTITUCIONAL";

  deviceCode = "";
  deviceType: MonitoringDeviceType = "GPS_INSTITUCIONAL";

  purpose: MonitoringPurpose = "OPERACION_LOGISTICA";
  reference = "";
  duration: number | null = 60;
  retention: number | null = 1;
  noticeConfirmed = false;
  reason = "";

  confirmAsset = false;
  confirmDevice = false;
  confirmAuthorization = false;
  confirmRevocation = false;

  private actorId = this.context.user()?.id ?? null;
  private actorRevision = this.context.revision;

  constructor() {
    effect(() => {
      const user = this.context.user();
      const revision = this.context.revision;

      if (
        (user?.id ?? null) !== this.actorId ||
        revision !== this.actorRevision
      ) {
        this.actorId = user?.id ?? null;
        this.actorRevision = revision;
        this.clearAll();
        this.notice.set("");
        this.error.set(
          "El contexto de acceso cambió. Actualiza las unidades."
        );
      }
    });
  }

  ngOnInit(): void {
    this.loadUnits();
  }

  private clearPasswords(): void {
    this.passwords?.forEach(p => {
      p.nativeElement.value = "";
    });
  }

  private clearConfirmations(): void {
    this.confirmAsset = false;
    this.confirmDevice = false;
    this.confirmAuthorization = false;
    this.confirmRevocation = false;
    this.clearPasswords();
  }

  private clearAuthorization(): void {
    this.authorizations.set(null);
    this.revokeTarget.set(null);
    this.reference = "";
    this.noticeConfirmed = false;
    this.reason = "";
    this.duration = 60;
    this.retention = 1;
    this.clearConfirmations();
  }

  private clearDevice(): void {
    this.device.set(null);
    this.devices.set(null);
    this.deviceCode = "";
    this.clearAuthorization();
  }

  private clearAsset(): void {
    this.asset.set(null);
    this.assets.set(null);
    this.assetCode = "";
    this.assetName = "";
    this.clearDevice();
  }

  private clearAll(): void {
    this.unit.set(null);
    this.units.set(null);
    this.clearAsset();
  }

  private assertContext(revision: number, actor: number | null): void {
    if (
      this.destroyRef.destroyed ||
      this.context.revision !== revision ||
      (this.context.user()?.id ?? null) !== actor ||
      !this.canRead()
    ) {
      throw new Error("Contexto de acceso modificado.");
    }
  }

  private async receive<T>(source: Observable<T>): Promise<T> {
    const revision = this.context.revision;
    const actor = this.context.user()?.id ?? null;

    this.assertContext(revision, actor);

    const result = await firstValueFrom(
      source.pipe(takeUntilDestroyed(this.destroyRef))
    );

    this.assertContext(revision, actor);

    return result;
  }

  private async run(operation: () => Promise<void>): Promise<void> {
    if (this.busy() || !this.canRead() || this.destroyRef.destroyed) return;

    this.busy.set(true);
    this.error.set("");
    this.notice.set("");

    try {
      await operation();

    } catch (error: unknown) {
      if (this.destroyRef.destroyed) return;

      if (error instanceof HttpErrorResponse &&
          [401, 403].includes(error.status)) {
        this.clearAll();
        this.error.set("Sesión o alcance institucional insuficiente.");
      } else if (this.notice()) {
        this.error.set(
          "La operación fue confirmada. Falta actualizar la consulta."
        );
      } else if (error instanceof HttpErrorResponse) {
        this.error.set(
          error.status === 409
            ? "El registro ya existe o cambió. Actualiza antes de repetir."
            : error.status === 422
              ? "Revisa los datos y la confirmación de la operación."
              : error.status === 423
                ? "Se requiere una nueva reautenticación."
                : "No se confirmó la operación. Consulta antes de repetir."
        );
      } else {
        this.error.set(
          "No fue posible confirmar la operación. Actualiza la consulta."
        );
      }
    } finally {
      if (!this.destroyRef.destroyed) {
        this.busy.set(false);
      }
    }
  }

  loadUnits(page = 1): void {
    void this.run(async () => {
      this.clearAll();
      this.units.set(await this.receive(this.api.units(page)));
    });
  }

  selectUnit(unit: MonitoringUnit): void {
    void this.run(async () => {
      this.clearAsset();
      this.unit.set(unit);
      this.assets.set(
        await this.receive(this.api.assets(unit.id_unidad, 1))
      );
    });
  }

  loadAssets(page = 1): void {
    const unit = this.unit();

    if (!unit) return;

    void this.run(async () => {
      this.clearAsset();
      this.assets.set(
        await this.receive(this.api.assets(unit.id_unidad, page))
      );
    });
  }

  selectAsset(asset: MonitoringAsset): void {
    const unit = this.unit();

    if (!unit || asset.id_unidad !== unit.id_unidad) return;

    void this.run(async () => {
      this.clearDevice();
      this.asset.set(asset);
      this.devices.set(
        await this.receive(this.api.devices(asset.id_activo, 1))
      );
    });
  }

  loadDevices(page = 1): void {
    const asset = this.asset();

    if (!asset) return;

    void this.run(async () => {
      this.clearDevice();
      this.devices.set(
        await this.receive(this.api.devices(asset.id_activo, page))
      );
    });
  }

  selectDevice(device: MonitoringDevice): void {
    const asset = this.asset();

    if (!asset || device.id_activo !== asset.id_activo) return;

    void this.run(async () => {
      this.clearAuthorization();
      this.device.set(device);

      if (this.canReadAuth()) {
        this.authorizations.set(
          await this.receive(
            this.api.authorizations(device.id_dispositivo, 1)
          )
        );
      }
    });
  }

  loadAuthorizations(page = 1): void {
    const device = this.device();

    if (!device || !this.canReadAuth()) return;

    void this.run(async () => {
      this.clearAuthorization();
      this.authorizations.set(
        await this.receive(
          this.api.authorizations(device.id_dispositivo, page)
        )
      );
    });
  }

  private password(input: HTMLInputElement): string {
    const password = input.value;
    input.value = "";
    return password;
  }

  private async reauthenticate(
    password: string,
    permission: () => boolean
  ): Promise<void> {
    const revision = this.context.revision;
    const actor = this.context.user()?.id ?? null;

    if (!permission()) throw new Error();

    await this.receive(this.auth.reauthenticate(password));

    this.assertContext(revision, actor);

    if (!permission()) throw new Error();
  }

  saveAsset(secret: HTMLInputElement): void {
    const password = this.password(secret);
    const unit = this.unit();

    if (
      this.busy() || !this.canCatalog() ||
      !unit?.activa || !this.assets()
    ) return;

    const input = {
      id_unidad: unit.id_unidad,
      codigo: this.assetCode.trim().toUpperCase(),
      nombre: this.assetName.trim(),
      tipo: this.assetType,
    };

    if (
      !/^[A-Z0-9][A-Z0-9._-]{0,49}$/.test(input.codigo) ||
      !input.nombre ||
      input.nombre.length > 200 ||
      !password ||
      !this.confirmAsset
    ) {
      this.error.set("Completa el activo y confirma su registro.");
      return;
    }

    this.confirmAsset = false;

    void this.run(async () => {
      await this.reauthenticate(password, () => this.canCatalog());

      const response = await this.receive(this.api.createAsset(input));
      const data = response.body?.data;

      if (
        response.status !== 201 ||
        !data?.id_activo ||
        data.id_unidad !== unit.id_unidad ||
        data.codigo !== input.codigo ||
        data.tipo !== input.tipo
      ) throw new Error();

      this.notice.set(`Activo registrado: ${data.codigo}.`);

      this.clearAsset();
      this.assets.set(
        await this.receive(this.api.assets(unit.id_unidad, 1))
      );
      this.asset.set(data);
      this.devices.set(
        await this.receive(this.api.devices(data.id_activo, 1))
      );
    });
  }

  saveDevice(secret: HTMLInputElement): void {
    const password = this.password(secret);
    const unit = this.unit();
    const asset = this.asset();

    if (
      this.busy() || !this.canCatalog() ||
      !unit?.activa || !asset || !this.devices()
    ) return;

    const input = {
      codigo: this.deviceCode.trim().toUpperCase(),
      tipo: this.deviceType,
    };

    if (
      !/^[A-Z0-9][A-Z0-9._-]{0,49}$/.test(input.codigo) ||
      !password || !this.confirmDevice
    ) {
      this.error.set("Completa el dispositivo y confirma su vínculo.");
      return;
    }

    this.confirmDevice = false;

    void this.run(async () => {
      await this.reauthenticate(password, () => this.canCatalog());

      const response = await this.receive(
        this.api.createDevice(asset.id_activo, input)
      );

      const data = response.body?.data;

      if (
        response.status !== 201 ||
        !data?.id_dispositivo ||
        data.id_activo !== asset.id_activo ||
        data.codigo !== input.codigo
      ) throw new Error();

      this.notice.set(`Dispositivo vinculado: ${data.codigo}.`);

      this.clearDevice();
      this.devices.set(
        await this.receive(this.api.devices(asset.id_activo, 1))
      );
      this.device.set(data);

      if (this.canReadAuth()) {
        this.authorizations.set(
          await this.receive(
            this.api.authorizations(data.id_dispositivo, 1)
          )
        );
      }
    });
  }

  saveAuthorization(secret: HTMLInputElement): void {
    const password = this.password(secret);
    const unit = this.unit();
    const device = this.device();

    if (
      this.busy() || !this.canAuthorize() ||
      !unit?.activa || !device || !this.authorizations()
    ) return;

    const duration = this.duration;
    const retention = this.retention;
    const reference = this.reference.trim().toUpperCase();

    if (
      duration === null ||
      !Number.isInteger(duration) ||
      duration < 1 || duration > 1440 ||
      retention === null ||
      !Number.isInteger(retention) ||
      retention < 1 || retention > 30 ||
      !/^[A-Z0-9][A-Z0-9._/-]{0,99}$/.test(reference) ||
      !this.noticeConfirmed ||
      !this.confirmAuthorization ||
      !password
    ) {
      this.error.set(
        "Revisa referencia, vigencia, retención y confirmación del aviso."
      );
      return;
    }

    const input = {
      finalidad: this.purpose,
      referencia_autorizacion: reference,
      aviso_confirmado: true,
      duracion_minutos: duration,
      retencion_dias: retention,
    };

    this.confirmAuthorization = false;
    this.noticeConfirmed = false;

    void this.run(async () => {
      await this.reauthenticate(password, () => this.canAuthorize());

      const response = await this.receive(
        this.api.authorize(device.id_dispositivo, input)
      );

      const data = response.body?.data;

      if (
        response.status !== 201 ||
        !data?.id_autorizacion ||
        data.id_dispositivo !== device.id_dispositivo ||
        data.referencia_autorizacion !== reference
      ) throw new Error();

      this.notice.set(
        "Autorización registrada. No se ha activado la recepción de coordenadas."
      );

      this.clearAuthorization();

      this.authorizations.set(
        await this.receive(
          this.api.authorizations(device.id_dispositivo, 1)
        )
      );
    });
  }

  beginRevocation(target: MonitoringAuthorization): void {
    const device = this.device();

    if (
      this.busy() || !this.canAuthorize() ||
      !device ||
      target.id_dispositivo !== device.id_dispositivo ||
      target.estado === "REVOCADA"
    ) return;

    this.clearPasswords();
    this.confirmRevocation = false;
    this.reason = "";
    this.revokeTarget.set(target);
  }

  cancelRevocation(): void {
    if (this.busy()) return;

    this.clearPasswords();
    this.confirmRevocation = false;
    this.reason = "";
    this.revokeTarget.set(null);
  }

  saveRevocation(secret: HTMLInputElement): void {
    const password = this.password(secret);
    const target = this.revokeTarget();
    const device = this.device();
    const reason = this.reason.trim();

    if (
      this.busy() || !this.canAuthorize() ||
      !target || !device ||
      target.id_dispositivo !== device.id_dispositivo
    ) return;

    if (
      !reason || reason.length > 500 ||
      !password || !this.confirmRevocation
    ) {
      this.error.set("Indica el motivo y confirma la revocación.");
      return;
    }

    this.confirmRevocation = false;

    void this.run(async () => {
      await this.reauthenticate(password, () => this.canAuthorize());

      const response = await this.receive(
        this.api.revoke(target.id_autorizacion, reason)
      );

      if (
        response.status !== 201 ||
        response.body?.data.id_autorizacion !== target.id_autorizacion
      ) throw new Error();

      this.notice.set(
        "Autorización revocada. Historial conservado."
      );

      this.clearAuthorization();
      this.authorizations.set(
        await this.receive(
          this.api.authorizations(device.id_dispositivo, 1)
        )
      );
    });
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

  typeLabel(value: string): string {
    const labels: Record<string, string> = {
      VEHICULO_INSTITUCIONAL: "Vehículo institucional",
      EQUIPO_INSTITUCIONAL: "Equipo institucional",
      GPS_INSTITUCIONAL: "GPS institucional",
      DISPOSITIVO_INSTITUCIONAL: "Dispositivo institucional",
      OPERACION_LOGISTICA: "Operación logística",
      RESGUARDO_ACTIVOS: "Resguardo de activos",
      MANTENIMIENTO: "Mantenimiento",
    };

    return labels[value] ?? value;
  }
}