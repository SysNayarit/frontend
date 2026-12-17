import {
  Component, ChangeDetectionStrategy, DestroyRef, OnInit,
  computed, inject, signal,
} from "@angular/core";
import { FormsModule } from "@angular/forms";
import { WorkforceRouteCheckpointsComponent } from "./workforce-route-checkpoints.component";
import { HttpErrorResponse } from "@angular/common/http";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { Observable, firstValueFrom } from "rxjs";

import { AuthService } from "../../../auth/auth.service";
import { AuthContextService } from "../../../auth/auth-context.service";
import { WorkforcePage } from "../../data-access/workforce.service";
import {
  WorkforceAssignmentsService, WorkforceUnit,
} from "../../data-access/workforce-assignments.service";
import {
  RouteGeometry, RouteMovement, RouteRecord,
  RouteState, RouteSummary, RouteVersionInput,
  Position, WorkforceRoutesService,
} from "../../data-access/workforce-routes.service";

@Component({
  selector: "app-workforce-routes-page",
  standalone: true,
  imports: [FormsModule, WorkforceRouteCheckpointsComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: "./workforce-routes-page.component.html",
})
export class WorkforceRoutesPageComponent implements OnInit {
  private readonly api = inject(WorkforceRoutesService);
  private readonly unitsApi = inject(WorkforceAssignmentsService);
  private readonly auth = inject(AuthService);
  private readonly context = inject(AuthContextService);
  private readonly destroyRef = inject(DestroyRef);

  readonly page = signal<WorkforcePage<RouteSummary> | null>(null);
  readonly units = signal<WorkforcePage<WorkforceUnit> | null>(null);
  readonly history = signal<WorkforcePage<RouteRecord> | null>(null);
  readonly selected = signal<RouteRecord | null>(null);
  readonly historical = signal<RouteRecord | null>(null);

  readonly busy = signal(false);
  readonly checkpointLocked = signal(false);

  readonly canCheckpoints = computed(() =>
    this.context.hasPermission("estado_fuerza.ver") &&
    this.context.hasPermission("estado_fuerza.rutas.ver") &&
    this.context.hasPermission("estado_fuerza.rutas.puntos.ver")
  );

  readonly canCheckpointHistory = computed(() =>
    this.context.hasPermission("estado_fuerza.rutas.puntos.historial.ver")
  );
  readonly notice = signal("");
  readonly error = signal("");
  readonly blocked = signal(false);
  readonly mode = signal<RouteMovement | null>(null);

  readonly canManage = computed(() =>
    this.context.hasPermission("estado_fuerza.ver") &&
    this.context.hasPermission("estado_fuerza.rutas.ver") &&
    this.context.hasPermission("estado_fuerza.rutas.administrar") &&
    this.context.hasPermission("estado_fuerza.unidades.ver")
  );

  readonly canHistory = computed(() =>
    this.context.hasPermission("estado_fuerza.rutas.historial.ver")
  );

  readonly canUnits = computed(() =>
    this.context.hasPermission("estado_fuerza.unidades.ver")
  );

  readonly geometryMode = computed(() =>
    this.mode() === "CREACION" || this.mode() === "MODIFICACION"
  );

  search = "";
  state: RouteState = "TODAS";
  unitFilter = "";
  unitSearch = "";

  code = "";
  name = "";
  description = "";
  unitId = "";
  reason = "";
  confirmed = false;

  geojson = "";
  pointLon: number | null = null;
  pointLat: number | null = null;
  vertexNumber: number | null = 1;

  centerLon: number | null = -102;
  centerLat: number | null = 23;

  readonly draft = signal<Position[]>([]);

  readonly view = signal({ lon: -102, lat: 23, span: 38 });

  readonly bounds = computed(() => {
    const v = this.view();
    const height = Math.min(180, v.span * 0.6);

    return {
      west: v.lon - v.span / 2,
      east: v.lon + v.span / 2,
      south: v.lat - height / 2,
      north: v.lat + height / 2,
    };
  });

  readonly visiblePoints = computed<Position[]>(() => {
    if (this.geometryMode()) return this.draft();

    const record = this.historical() ?? this.selected();
    return record?.geometria.coordinates ?? [];
  });

  readonly vertexCount = computed(() => this.draft().length);
  readonly routePath = computed(() => this.linePath(this.visiblePoints()));

  readonly startPoint = computed(() => this.visiblePoints()[0] ?? null);

  readonly endPoint = computed(() => {
    const points = this.visiblePoints();
    return points.length ? points[points.length - 1] : null;
  });

  readonly displayedRecord = computed(() =>
    this.historical() ?? this.selected()
  );

  readonly longitudeGrid = computed(() => {
    const b = this.bounds();

    return this.ticks(b.west, b.east).map(value => ({
      value: this.coordinateLabel(value),
      pixel: this.xy([value, 0])[0],
    }));
  });

  readonly latitudeGrid = computed(() => {
    const b = this.bounds();

    return this.ticks(b.south, b.north).map(value => ({
      value: this.coordinateLabel(value),
      pixel: this.xy([0, value])[1],
    }));
  });

  ngOnInit(): void {
    void this.run(async () => {
      await this.readList(1);

      if (this.canUnits()) {
        await this.readUnits(1);
      }
    });
  }

  private receive<T>(source: Observable<T>): Promise<T> {
    return firstValueFrom(
      source.pipe(takeUntilDestroyed(this.destroyRef))
    );
  }

  private async run(task: () => Promise<void>): Promise<void> {
    if (this.busy() || this.checkpointLocked() || this.destroyRef.destroyed) return;

    this.busy.set(true);
    this.error.set("");
    this.notice.set("");

    try {
      await task();
    } catch (failure: unknown) {
      if (this.destroyRef.destroyed) return;

      if (this.notice()) {
        this.error.set(
          "La operación fue confirmada. Actualiza la consulta pendiente."
        );
      } else if (failure instanceof HttpErrorResponse) {
        this.error.set(
          failure.status === 409
            ? "La versión o el código ya cambió. Actualiza antes de reintentar."
            : failure.status === 403
              ? "No cuentas con los permisos institucionales requeridos."
              : failure.status === 422
                ? "Revisa la geometría, la unidad, los datos y la reautenticación."
                : failure.status === 401
                  ? "La sesión ya no está disponible."
                  : "No se confirmó el resultado. Consulta el catálogo antes de repetir."
        );
      } else {
        this.error.set("No fue posible completar la operación.");
      }
    } finally {
      if (!this.destroyRef.destroyed) this.busy.set(false);
    }
  }

  private async readList(page: number): Promise<void> {
    this.page.set(
      await this.receive(
        this.api.list(this.search, this.state, page, this.unitFilter)
      )
    );

    if (!this.mode() && this.blocked()) {
      const current = this.selected();

      if (current) {
        const refreshed = await this.receive(this.api.detail(current.id_ruta));
        this.selected.set(refreshed.data);
        this.historical.set(null);
        this.history.set(null);
        this.fitMap();

        if (this.canHistory()) await this.readHistory(1);
      }

      this.blocked.set(false);
    }
  }

  private async readUnits(page: number): Promise<void> {
    this.units.set(
      await this.receive(this.unitsApi.units(this.unitSearch, page))
    );
  }

  private async readHistory(page: number): Promise<void> {
    const record = this.selected();

    if (!record || !this.canHistory()) {
      this.history.set(null);
      return;
    }

    this.history.set(
      await this.receive(this.api.history(record.id_ruta, page))
    );
  }

  loadList(page = 1): void {
    if (this.mode()) return;
    void this.run(() => this.readList(page));
  }

  loadUnits(page = 1): void {
    if (!this.canUnits()) return;
    void this.run(() => this.readUnits(page));
  }

  loadHistory(page = 1): void {
    if (this.mode()) return;
    void this.run(() => this.readHistory(page));
  }

  select(record: RouteSummary): void {
    if (this.mode() || this.busy() || this.checkpointLocked()) return;

    void this.run(async () => {
      this.selected.set(null);
      this.historical.set(null);
      this.history.set(null);

      const result = await this.receive(
        this.api.detail(record.id_ruta)
      );

      this.selected.set(result.data);
      this.fitMap();

      if (this.canHistory()) await this.readHistory(1);
    });
  }

  showHistorical(record: RouteRecord): void {
    if (this.busy() || this.mode() || this.checkpointLocked() || !this.canHistory()) return;

    this.historical.set(record);
    this.fitMap();
  }

  showCurrent(): void {
    if (this.busy() || this.mode()) return;
    this.historical.set(null);
    this.fitMap();
  }

  beginCreate(): void {
    if (this.busy() || this.checkpointLocked() || !this.canManage() || this.blocked()) return;

    this.selected.set(null);
    this.history.set(null);
    this.historical.set(null);
    this.mode.set("CREACION");
    this.code = "";
    this.name = "";
    this.description = "";
    this.unitId = "";
    this.reason = "";
    this.confirmed = false;

    this.draft.set([]);
    this.geojson = "";
    this.notice.set("");
    this.error.set("");
  }

  beginVersion(
    movement: "MODIFICACION" | "DESACTIVACION" | "REACTIVACION"
  ): void {
    const current = this.selected();

    if (
      !current || this.historical() || this.busy() || this.checkpointLocked() ||
      !this.canManage() || this.blocked()
    ) return;

    if (movement === "REACTIVACION" ? current.activa : !current.activa) {
      return;
    }

    this.mode.set(movement);
    this.code = current.codigo;
    this.name = current.nombre;
    this.description = current.descripcion ?? "";
    this.unitId = current.id_unidad;
    this.reason = "";
    this.confirmed = false;
    this.draft.set(this.copyPoints(current.geometria));
    this.geojson = "";
    this.error.set("");
    this.notice.set("");
    this.fitMap();
  }

  cancel(): void {
    if (this.busy()) return;

    this.mode.set(null);
    this.confirmed = false;
    this.reason = "";
    this.geojson = "";
    this.draft.set([]);
    this.historical.set(null);
    this.fitMap();
  }

  unitInPage(id: string): boolean {
    return this.units()?.data.some(
      unit => unit.id_unidad === id && unit.activa
    ) ?? false;
  }

  unitName(id: string): string {
    const unit = this.units()?.data.find(u => u.id_unidad === id);

    return unit ? `${unit.codigo} — ${unit.nombre}` : id;
  }

  private copyPoints(geometry: RouteGeometry): Position[] {
    return geometry.coordinates.map(point => [
      point[0], point[1]
    ] as Position);
  }

  formatLength(value: number): string {
    const metres = Number(value);

    if (!Number.isFinite(metres) || metres < 0) {
      return "No disponible";
    }

    return metres >= 1000
      ? `${(metres / 1000).toLocaleString("es-MX", {
          maximumFractionDigits: 3
        })} km`
      : `${metres.toLocaleString("es-MX", {
          maximumFractionDigits: 2
        })} m`;
  }

  xy(point: Position): Position {
    const b = this.bounds();

    return [
      900 * (point[0] - b.west) / (b.east - b.west),
      540 * (b.north - point[1]) / (b.north - b.south),
    ];
  }

  private linePath(points: Position[]): string {
    return points.map((point, index) => {
      const [x, y] = this.xy(point);

      return `${index === 0 ? "M" : "L"}${x.toFixed(3)},${y.toFixed(3)}`;
    }).join(" ");
  }

  private ticks(min: number, max: number): number[] {
    const target = (max - min) / 5;
    const power = Math.pow(10, Math.floor(Math.log10(target)));
    const step = [1, 2, 5, 10]
      .map(n => n * power)
      .find(n => n >= target) ?? 10 * power;

    const result: number[] = [];

    for (
      let value = Math.ceil(min / step) * step;
      value <= max + step * 0.000001 && result.length < 20;
      value += step
    ) {
      result.push(value);
    }

    return result;
  }

  coordinateLabel(value: number): string {
    return Number(value.toFixed(8)).toString();
  }

  private setView(lon: number, lat: number, span: number): void {
    const width = Math.max(0.00001, Math.min(360, span));
    const height = Math.min(180, width * 0.6);

    const x = Math.max(
      -180 + width / 2,
      Math.min(180 - width / 2, lon)
    );

    const y = Math.max(
      -90 + height / 2,
      Math.min(90 - height / 2, lat)
    );

    this.view.set({ lon: x, lat: y, span: width });
    this.centerLon = x;
    this.centerLat = y;
  }

  centerMap(): void {
    if (!this.validPoint(this.centerLon, this.centerLat)) {
      this.error.set("Centro geográfico fuera de los límites WGS 84.");
      return;
    }

    this.setView(this.centerLon!, this.centerLat!, this.view().span);
  }

  zoom(factor: number): void {
    const v = this.view();
    this.setView(v.lon, v.lat, v.span * factor);
  }

  moveMap(x: number, y: number): void {
    const v = this.view();
    this.setView(
      v.lon + x * v.span * 0.25,
      v.lat + y * Math.min(180, v.span * 0.6) * 0.25,
      v.span
    );
  }

  fitMap(): void {
    const points = this.visiblePoints();

    if (!points.length) return;

    const west = Math.min(...points.map(p => p[0]));
    const east = Math.max(...points.map(p => p[0]));
    const south = Math.min(...points.map(p => p[1]));
    const north = Math.max(...points.map(p => p[1]));

    const span = Math.max(
      (east - west) * 1.25,
      (north - south) * 1.25 / 0.6,
      0.00005
    );

    this.setView(
      (west + east) / 2,
      (south + north) / 2,
      span
    );
  }

  private validPoint(
    lon: number | null,
    lat: number | null
  ): boolean {
    return lon !== null && lat !== null &&
      Number.isFinite(lon) && Number.isFinite(lat) &&
      lon >= -180 && lon <= 180 &&
      lat >= -90 && lat <= 90;
  }

  mapClick(event: MouseEvent, map: Element): void {
    if (!(map instanceof SVGSVGElement)) return;
    if (!this.geometryMode() || this.busy() || !this.canManage()) return;

    const matrix = map.getScreenCTM();

    if (!matrix) return;

    const point = map.createSVGPoint();
    point.x = event.clientX;
    point.y = event.clientY;

    const local = point.matrixTransform(matrix.inverse());

    if (local.x < 0 || local.x > 900 || local.y < 0 || local.y > 540) {
      return;
    }

    const b = this.bounds();

    this.pointLon = Number(
      (b.west + local.x / 900 * (b.east - b.west)).toFixed(8)
    );

    this.pointLat = Number(
      (b.north - local.y / 540 * (b.north - b.south)).toFixed(8)
    );

    this.addPoint();
  }

  addPoint(): void {
    this.changePoint("add");
  }

  replacePoint(): void {
    this.changePoint("replace");
  }

  removePoint(): void {
    this.changePoint("remove");
  }

  reverseDirection(): void {
    if (!this.geometryMode() || this.busy() || !this.canManage()) return;

    this.draft.update(points => [...points].reverse());
    this.vertexNumber = 1;
    this.confirmed = false;
    this.error.set("");

    if (this.draft().length) this.selectVertex(0);
  }

  private changePoint(operation: "add" | "replace" | "remove"): void {
    if (!this.geometryMode() || this.busy() || !this.canManage()) return;

    if (
      operation !== "remove" &&
      !this.validPoint(this.pointLon, this.pointLat)
    ) {
      this.error.set("Introduce longitud y latitud validas.");
      return;
    }

    const points = this.draft().map(point => [
      point[0], point[1]
    ] as Position);

    const index = (this.vertexNumber ?? 0) - 1;

    if (operation === "add") {
      if (points.length >= 10000) {
        this.error.set("Limite de 10000 vertices alcanzado.");
        return;
      }

      points.push([this.pointLon!, this.pointLat!]);
      this.vertexNumber = points.length;
    } else {
      if (!Number.isInteger(index) || index < 0 || index >= points.length) {
        this.error.set("Selecciona un numero de vertice existente.");
        return;
      }

      if (operation === "remove") {
        points.splice(index, 1);
        this.vertexNumber = Math.max(1, Math.min(index + 1, points.length));
      } else {
        points[index] = [this.pointLon!, this.pointLat!];
      }
    }

    this.draft.set(points);
    this.confirmed = false;
    this.error.set("");
  }

  selectVertex(index: number): void {
    if (this.busy() || !this.geometryMode()) return;

    const point = this.draft()[index];
    if (!point) return;

    this.vertexNumber = index + 1;
    this.pointLon = point[0];
    this.pointLat = point[1];
  }

  importGeometry(): void {
    if (!this.geometryMode() || this.busy() || !this.canManage()) return;

    try {
      if (this.geojson.length > 2000000) throw new Error();

      const raw = JSON.parse(this.geojson) as {
        type?: unknown;
        coordinates?: unknown;
      };

      if (
        raw === null ||
        typeof raw !== "object" ||
        Array.isArray(raw) ||
        Object.keys(raw).some(key => !["type", "coordinates"].includes(key)) ||
        raw.type !== "LineString" ||
        !Array.isArray(raw.coordinates) ||
        raw.coordinates.length < 2 ||
        raw.coordinates.length > 10000
      ) {
        throw new Error();
      }

      const points: Position[] = [];

      for (const point of raw.coordinates) {
        if (
          !Array.isArray(point) ||
          point.length !== 2 ||
          typeof point[0] !== "number" ||
          typeof point[1] !== "number" ||
          !this.validPoint(point[0], point[1])
        ) {
          throw new Error();
        }

        points.push([point[0], point[1]]);
      }

      const first = points[0];

      if (!points.some(point =>
        point[0] !== first[0] || point[1] !== first[1]
      )) {
        throw new Error();
      }

      this.draft.set(points);
      this.vertexNumber = 1;
      this.confirmed = false;
      this.geojson = "";
      this.error.set("");
      this.selectVertex(0);
      this.fitMap();
    } catch {
      this.error.set(
        "GeoJSON invalido. Usa LineString 2D, entre 2 y 10000 vertices y coordenadas WGS 84."
      );
    }
  }

  private buildGeometry(): RouteGeometry {
    const points = this.draft();

    if (
      points.length < 2 ||
      points.length > 10000 ||
      points.some(point => !this.validPoint(point[0], point[1]))
    ) {
      throw new Error("Recorrido incompleto.");
    }

    const first = points[0];

    if (!points.some(point =>
      point[0] !== first[0] || point[1] !== first[1]
    )) {
      throw new Error("Recorrido sin desplazamiento.");
    }

    return {
      type: "LineString",
      coordinates: points.map(point => [
        point[0], point[1]
      ] as Position),
    };
  }

  save(passwordInput: HTMLInputElement): void {
    const password = passwordInput.value;
    passwordInput.value = "";

    const mode = this.mode();
    const current = this.selected();

    if (
      !mode || this.busy() || this.blocked() ||
      !this.canManage() || !this.confirmed || !password
    ) {
      this.error.set("Confirma la operación con tu contraseña SIGA.");
      return;
    }

    const code = this.code.trim().toUpperCase();
    const name = this.name.trim();
    const description = this.description.trim() || null;
    const reason = this.reason.trim();
    const unit = this.unitId;

    let geometry: RouteGeometry | undefined;

    if (this.geometryMode()) {
      if (!name || !unit || (mode === "CREACION" && !code)) {
        this.error.set("Completa el código, nombre y unidad institucional.");
        return;
      }

      try {
        geometry = this.buildGeometry();
      } catch {
        this.error.set("Completa un recorrido con al menos dos vertices y desplazamiento.");
        return;
      }
    }

    if (mode !== "CREACION" && (!current || !reason)) {
      this.error.set("La nueva versión requiere un motivo.");
      return;
    }

    this.confirmed = false;

    void this.run(async () => {
      const revision = this.context.revision;

      await this.receive(this.auth.reauthenticate(password));

      if (
        this.destroyRef.destroyed ||
        revision !== this.context.revision ||
        !this.canManage()
      ) {
        throw new Error("Contexto de acceso modificado.");
      }

      this.blocked.set(true);

      let record: RouteRecord;

      if (mode === "CREACION") {
        const result = await this.receive(this.api.create({
          codigo: code,
          id_unidad: unit,
          nombre: name,
          descripcion: description,
          geometria: geometry!,
        }));

        record = result.data;
      } else {
        const previous = current!;

        const input: RouteVersionInput = mode === "MODIFICACION"
          ? {
              id_version_anterior: previous.id_version,
              tipo_movimiento: mode,
              motivo: reason,
              id_unidad: unit,
              nombre: name,
              descripcion: description,
              geometria: geometry!,
            }
          : {
              id_version_anterior: previous.id_version,
              tipo_movimiento: mode,
              motivo: reason,
            };

        const result = await this.receive(
          this.api.version(previous.id_ruta, input)
        );

        record = result.data;

        if (
          record.id_ruta !== previous.id_ruta ||
          record.id_version_anterior !== previous.id_version
        ) {
          throw new Error("Identidad de versión no confirmada.");
        }
      }

      if (!record?.id_version || record.tipo_movimiento !== mode) {
        throw new Error("Resultado no confirmado.");
      }

      this.mode.set(null);
      this.selected.set(record);
      this.historical.set(null);
      this.history.set(null);
      this.blocked.set(false);
      this.reason = "";
      this.geojson = "";

      this.notice.set(
        `${record.codigo}: versión ${record.numero_version} registrada.`
      );

      this.search = record.codigo;
      this.state = "TODAS";
      this.unitFilter = "";

      this.fitMap();
      await this.readList(1);

      if (this.canHistory()) await this.readHistory(1);
    });
  }
}
