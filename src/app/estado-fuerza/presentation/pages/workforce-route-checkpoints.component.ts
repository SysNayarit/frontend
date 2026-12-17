import {
  Component, ChangeDetectionStrategy, DestroyRef,
  EventEmitter, Input, Output, OnChanges, SimpleChanges,
  computed, inject, signal,
} from "@angular/core";
import { FormsModule } from "@angular/forms";
import { HttpErrorResponse } from "@angular/common/http";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { Observable, firstValueFrom } from "rxjs";

import { AuthService } from "../../../auth/auth.service";
import { AuthContextService } from "../../../auth/auth-context.service";
import { WorkforcePage } from "../../data-access/workforce.service";
import { Position, RouteRecord } from "../../data-access/workforce-routes.service";

import {
  WorkforceRouteCheckpointsService,
  CheckpointInput, CheckpointPlan, CheckpointSummary,
  CheckpointType, CheckpointPlanInput,
} from "../../data-access/workforce-route-checkpoints.service";

@Component({
  selector: "app-workforce-route-checkpoints",
  standalone: true,
  imports: [FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: "./workforce-route-checkpoints.component.html",
})
export class WorkforceRouteCheckpointsComponent implements OnChanges {
  @Input({ required: true }) route!: RouteRecord;
  @Input() historical = false;
  @Input() parentBusy = false;

  @Output() readonly lockChange = new EventEmitter<boolean>();

  private readonly api = inject(WorkforceRouteCheckpointsService);
  private readonly auth = inject(AuthService);
  private readonly context = inject(AuthContextService);
  private readonly destroyRef = inject(DestroyRef);

  private generation = 0;

  readonly current = signal<CheckpointPlan | null>(null);
  readonly viewed = signal<CheckpointPlan | null>(null);
  readonly history = signal<WorkforcePage<CheckpointSummary> | null>(null);

  readonly busy = signal(false);
  readonly editing = signal(false);
  readonly loaded = signal(false);
  readonly blocked = signal(false);

  readonly error = signal("");
  readonly notice = signal("");
  readonly draft = signal<CheckpointInput[]>([]);

  readonly canWrite = computed(() =>
    this.context.hasPermission("estado_fuerza.ver") &&
    this.context.hasPermission("estado_fuerza.rutas.ver") &&
    this.context.hasPermission("estado_fuerza.rutas.puntos.ver") &&
    this.context.hasPermission("estado_fuerza.rutas.puntos.administrar")
  );

  readonly canHistory = computed(() =>
    this.context.hasPermission("estado_fuerza.rutas.puntos.historial.ver")
  );

  readonly displayed = computed(() =>
    this.viewed() ?? this.current()
  );

  index: number | null = null;
  type: CheckpointType = "CONTROL";
  name = "";
  description = "";
  segment: number | null = 1;
  fraction: number | null = 0.5;
  reason = "";
  confirmed = false;

  ngOnChanges(changes: SimpleChanges): void {
    if (!changes["route"] && !changes["historical"]) return;

    this.generation++;
    this.busy.set(false);
    this.editing.set(false);
    this.loaded.set(false);
    this.blocked.set(false);
    this.current.set(null);
    this.viewed.set(null);
    this.history.set(null);
    this.draft.set([]);
    this.notice.set("");
    this.error.set("");

    void this.reload();
  }

  private receive<T>(source: Observable<T>): Promise<T> {
    return firstValueFrom(
      source.pipe(takeUntilDestroyed(this.destroyRef))
    );
  }

  private alive(value: number): boolean {
    return !this.destroyRef.destroyed && value === this.generation;
  }

  private message(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      if (error.status === 409) {
        return "La ruta o el plan cambió. Actualiza antes de reintentar.";
      }
      if (error.status === 422) {
        return "El plan no cumple las restricciones o la reautenticación.";
      }
      if (error.status === 401 || error.status === 403) {
        return "Sesión o permisos institucionales insuficientes.";
      }
    }

    return "No fue posible confirmar la operación.";
  }

  private async readHistory(
    page: number, generation: number
  ): Promise<void> {
    if (!this.canHistory()) return;

    const result = await this.receive(
      this.api.history(
        this.route.id_ruta,
        this.route.id_version,
        page
      )
    );

    if (this.alive(generation)) {
      this.history.set(result);
    }
  }

  async reload(): Promise<void> {
    if (this.busy() || this.editing()) return;

    const generation = this.generation;
    const route = this.route;

    this.busy.set(true);
    this.loaded.set(false);
    this.error.set("");
    this.viewed.set(null);

    try {
      if (!this.historical) {
        const result = await this.receive(
          this.api.current(route.id_ruta)
        );

        if (!this.alive(generation)) return;

        if (
          result.data.id_version_ruta !== route.id_version ||
          result.data.id_ruta !== route.id_ruta
        ) {
          this.blocked.set(true);
          this.current.set(null);
          this.error.set(
            "Selecciona nuevamente la ruta para consultar su versión vigente."
          );
          return;
        }

        this.current.set(result.data.plan);
      }

      await this.readHistory(1,generation);

      if (!this.alive(generation)) return;

      this.loaded.set(true);
      this.blocked.set(false);
    } catch (error) {
      if (this.alive(generation)) {
        this.error.set(this.message(error));
      }
    } finally {
      if (this.alive(generation)) this.busy.set(false);
    }
  }

  async loadHistory(page: number): Promise<void> {
    if (this.busy() || this.editing() || !this.canHistory()) return;

    const generation = this.generation;

    this.busy.set(true);
    this.error.set("");

    try {
      await this.readHistory(page,generation);
    } catch (error) {
      if (this.alive(generation)) this.error.set(this.message(error));
    } finally {
      if (this.alive(generation)) this.busy.set(false);
    }
  }

  async inspect(plan: CheckpointSummary): Promise<void> {
    if (
      this.busy() || this.editing() || !this.canHistory() ||
      plan.id_version_ruta !== this.route.id_version
    ) return;

    const generation = this.generation;

    this.busy.set(true);
    this.error.set("");

    try {
      const result = await this.receive(
        this.api.detail(this.route.id_ruta,plan.id_plan)
      );

      if (!this.alive(generation)) return;

      if (
        result.data.id_version_ruta !== this.route.id_version ||
        result.data.id_plan !== plan.id_plan
      ) throw new Error();

      this.viewed.set(result.data);
    } catch (error) {
      if (this.alive(generation)) this.error.set(this.message(error));
    } finally {
      if (this.alive(generation)) this.busy.set(false);
    }
  }

  canBegin(): boolean {
    return this.loaded() &&
      !this.historical &&
      this.route.activa &&
      !this.parentBusy &&
      !this.busy() &&
      !this.blocked() &&
      !this.editing() &&
      !this.viewed() &&
      this.canWrite();
  }

  segments(): number {
    return this.route.geometria.coordinates.length - 1;
  }

  begin(): void {
    if (!this.canBegin()) return;

    const plan = this.current();

    const points: CheckpointInput[] = plan
      ? plan.puntos.map(p => ({
          tipo: p.tipo,
          nombre: p.nombre,
          descripcion: p.descripcion,
          segmento: p.segmento,
          fraccion: p.fraccion,
        }))
      : [
          {
            tipo: "INICIO", nombre: "Inicio",
            descripcion: null, segmento: 1, fraccion: 0
          },
          {
            tipo: "DESTINO", nombre: "Destino",
            descripcion: null, segmento: this.segments(), fraccion: 1
          }
        ];

    this.draft.set(points);
    this.reason = "";
    this.confirmed = false;
    this.error.set("");
    this.notice.set("");
    this.editing.set(true);
    this.lockChange.emit(true);
    this.newPoint();
  }

  cancel(): void {
    if (this.busy()) return;

    this.editing.set(false);
    this.draft.set([]);
    this.confirmed = false;
    this.reason = "";
    this.lockChange.emit(false);
  }

  newPoint(): void {
    this.index = null;
    this.type = "CONTROL";
    this.name = "";
    this.description = "";
    this.segment = 1;
    this.fraction = 0.5;
    this.confirmed = false;
  }

  selectPoint(index: number): void {
    const p = this.draft()[index];

    if (!this.editing() || this.busy() || !p) return;

    this.index = index;
    this.type = p.tipo;
    this.name = p.nombre;
    this.description = p.descripcion ?? "";
    this.segment = p.segmento;
    this.fraction = p.fraccion;
    this.confirmed = false;
  }

  fixed(): boolean {
    return this.index !== null &&
      (this.index === 0 || this.index === this.draft().length - 1);
  }

  private position(p: CheckpointInput): number {
    return p.segmento - 1 + p.fraccion;
  }

  private validSegment(segment: number): boolean {
    const a = this.route.geometria.coordinates[segment - 1];
    const b = this.route.geometria.coordinates[segment];

    return !!a && !!b && (a[0] !== b[0] || a[1] !== b[1]);
  }

  applyPoint(): void {
    if (!this.editing() || this.busy() || !this.canWrite()) return;

    const name = this.name.trim();
    const description = this.description.trim() || null;

    if (
      !name || name.length > 150 ||
      (description?.length ?? 0) > 500 ||
      this.segment === null ||
      this.fraction === null ||
      !Number.isInteger(this.segment) ||
      !this.validSegment(this.segment) ||
      !Number.isFinite(this.fraction) ||
      Number(this.fraction.toFixed(9)) !== this.fraction ||
      this.fraction < 0 || this.fraction > 1
    ) {
      this.error.set("Revisa nombre, segmento y fracción del punto.");
      return;
    }

    const points = [...this.draft()];

    if (this.index === null && points.length >= 200) {
      this.error.set("El plan admite un máximo de 200 puntos.");
      return;
    }

    const point: CheckpointInput = {
      tipo: this.type,
      nombre: name,
      descripcion: description,
      segmento: this.segment,
      fraccion: this.fraction,
    };

    if (this.fixed()) {
      const old = points[this.index!];

      point.tipo = old.tipo;
      point.segmento = old.segmento;
      point.fraccion = old.fraccion;
    } else {
      if (
        !["PASO","CONTROL"].includes(point.tipo) ||
        point.fraccion === 1 ||
        this.position(point) <= 0 ||
        this.position(point) >= this.segments()
      ) {
        this.error.set("El punto intermedio debe estar dentro del recorrido.");
        return;
      }
    }

    if (
      points.some((p,i) =>
        i !== this.index &&
        this.position(p) === this.position(point)
      )
    ) {
      this.error.set("Ya existe un punto en esa posición del recorrido.");
      return;
    }

    if (this.index === null) {
      points.push(point);
    } else {
      points[this.index] = point;
    }

    points.sort((a,b) => this.position(a) - this.position(b));

    this.draft.set(points);
    this.newPoint();
    this.error.set("");
  }

  removePoint(index: number): void {
    if (
      !this.editing() || this.busy() || !this.canWrite() ||
      index <= 0 || index >= this.draft().length - 1
    ) return;

    this.draft.update(points => points.filter((_,i) => i !== index));
    this.newPoint();
  }

  pointPosition(p: CheckpointInput): Position {
    const a = this.route.geometria.coordinates[p.segmento - 1];
    const b = this.route.geometria.coordinates[p.segmento];

    if (!a || !b) return [0,0];

    return [
      a[0] + (b[0] - a[0]) * p.fraccion,
      a[1] + (b[1] - a[1]) * p.fraccion
    ];
  }

  xy(p: Position): Position {
    const points = this.route.geometria.coordinates;

    const west = Math.min(...points.map(v => v[0]));
    const east = Math.max(...points.map(v => v[0]));
    const south = Math.min(...points.map(v => v[1]));
    const north = Math.max(...points.map(v => v[1]));

    const scale = Math.min(
      736 / Math.max(east - west, 0.00000001),
      296 / Math.max(north - south, 0.00000001)
    );

    return [
      400 + (p[0] - (west + east) / 2) * scale,
      180 - (p[1] - (south + north) / 2) * scale
    ];
  }

  path(): string {
    return this.route.geometria.coordinates
      .map((p,i) => {
        const [x,y] = this.xy(p);
        return `${i ? "L" : "M"}${x},${y}`;
      }).join(" ");
  }

  segmentPath(): string {
    if (!this.segment || !this.validSegment(this.segment)) return "";

    const a = this.xy(this.route.geometria.coordinates[this.segment - 1]);
    const b = this.xy(this.route.geometria.coordinates[this.segment]);

    return `M${a[0]},${a[1]} L${b[0]},${b[1]}`;
  }

  mapClick(event: MouseEvent, element: Element): void {
    if (
      !(element instanceof SVGSVGElement) ||
      !this.editing() || this.busy() || this.fixed() ||
      !this.segment || !this.validSegment(this.segment)
    ) return;

    const matrix = element.getScreenCTM();
    if (!matrix) return;

    const p = element.createSVGPoint();
    p.x = event.clientX;
    p.y = event.clientY;

    const local = p.matrixTransform(matrix.inverse());

    const a = this.xy(this.route.geometria.coordinates[this.segment - 1]);
    const b = this.xy(this.route.geometria.coordinates[this.segment]);

    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const denominator = dx * dx + dy * dy;

    if (!denominator) return;

    const value =
      ((local.x - a[0]) * dx + (local.y - a[1]) * dy) /
      denominator;

    this.fraction = Number(
      Math.max(0, Math.min(0.999999999,value)).toFixed(9)
    );

    this.confirmed = false;
  }

  markers(): { point: CheckpointInput; coordinates: Position }[] {
    if (this.editing()) {
      return this.draft().map(point => ({
        point,
        coordinates: this.pointPosition(point)
      }));
    }

    return (this.displayed()?.puntos ?? []).map(point => ({
      point,
      coordinates: point.geometria.coordinates
    }));
  }

  color(type: CheckpointType): string {
    if (type === "INICIO") return "#15803d";
    if (type === "DESTINO") return "#b91c1c";
    if (type === "CONTROL") return "#611232";
    return "#0369a1";
  }

  async save(passwordInput: HTMLInputElement): Promise<void> {
    const password = passwordInput.value;
    passwordInput.value = "";

    if (
      !this.editing() || this.busy() || this.blocked() ||
      this.historical || !this.route.activa ||
      !this.canWrite() || !this.confirmed || !password
    ) return;

    const points = this.draft();

    if (
      points.length < 2 || points.length > 200 ||
      points.some(p => !this.validSegment(p.segmento))
    ) {
      this.error.set("Revisa los segmentos y los puntos del plan.");
      return;
    }

    const previous = this.current();
    const reason = this.reason.trim();

    if (previous && !reason) {
      this.error.set("La nueva revisión requiere un motivo.");
      return;
    }

    const input: CheckpointPlanInput = {
      id_version_ruta: this.route.id_version,
      id_plan_anterior: previous?.id_plan ?? null,
      motivo: previous ? reason : null,
      puntos: points.map(p => ({ ...p })),
    };

    const route = this.route.id_ruta;
    const generation = this.generation;
    const revision = this.context.revision;

    let sent = false;

    this.busy.set(true);
    this.confirmed = false;
    this.error.set("");
    this.notice.set("");

    try {
      await this.receive(this.auth.reauthenticate(password));

      if (
        !this.alive(generation) ||
        revision !== this.context.revision ||
        !this.canWrite()
      ) throw new Error();

      sent = true;

      const result = await this.receive(
        this.api.save(route,input)
      );

      if (!this.alive(generation)) return;

      if (
        result.data.id_ruta !== route ||
        result.data.id_version_ruta !== input.id_version_ruta ||
        result.data.id_plan_anterior !== input.id_plan_anterior ||
        !result.data.id_plan
      ) throw new Error();

      this.current.set(result.data);
      this.viewed.set(null);
      this.editing.set(false);
      this.draft.set([]);
      this.blocked.set(false);
      this.lockChange.emit(false);

      this.notice.set(
        `Revisión ${result.data.numero_revision} registrada.`
      );

      await this.readHistory(1,generation);
    } catch (error) {
      if (!this.alive(generation)) return;

      if (this.notice()) {
        this.error.set("Plan registrado. Actualiza la consulta histórica.");
      } else {
        this.error.set(this.message(error));

        if (
          sent &&
          (
            !(error instanceof HttpErrorResponse) ||
            ![401,403,422].includes(error.status)
          )
        ) {
          this.blocked.set(true);
          this.editing.set(false);
          this.draft.set([]);
          this.lockChange.emit(false);

          this.error.set(
            "Consulta el resultado vigente antes de intentar otra escritura."
          );
        }
      }
    } finally {
      if (this.alive(generation)) this.busy.set(false);
    }
  }
}