import { provideHttpClient } from "@angular/common/http";
import {
  HttpTestingController,
  provideHttpClientTesting,
} from "@angular/common/http/testing";
import { signal } from "@angular/core";
import { ComponentFixture, TestBed } from "@angular/core/testing";
import { provideRouter } from "@angular/router";
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
} from "vitest";

import { AuthContextService } from "../../../auth/auth-context.service";
import { AuthenticatedUser } from "../../../auth/auth.models";
import { InstitutionalAssistantPageComponent } from "./institutional-assistant-page.component";

describe("InstitutionalAssistantPageComponent", () => {
  const actor: AuthenticatedUser = {
    id: 101,
    id_persona: "persona-prueba",
    name: "Prueba",
    email: "prueba@example.invalid",
    email_verified_at: null,
    created_at: "",
    updated_at: "",
    person: null,
    permissions: ["academico.cadete.contexto.ver"],
  };

  let fixture: ComponentFixture<InstitutionalAssistantPageComponent>;
  let component: InstitutionalAssistantPageComponent;
  let http: HttpTestingController;
  let user: ReturnType<typeof signal<AuthenticatedUser | null>>;

  beforeEach(async () => {
    user = signal<AuthenticatedUser | null>(actor);

    await TestBed.configureTestingModule({
      imports: [InstitutionalAssistantPageComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: AuthContextService,
          useValue: { user, revision: 0 },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(InstitutionalAssistantPageComponent);
    component = fixture.componentInstance;
    http = TestBed.inject(HttpTestingController);

    fixture.detectChanges();
  });

  afterEach(() => {
    http.verify();
    fixture.destroy();
  });

  it("sends only the message and displays institutional results", () => {
    component.send("Mis evaluaciones");

    const request = http.expectOne("/api/asistente/consultar");

    expect(request.request.method).toBe("POST");
    expect(request.request.body).toEqual({
      mensaje: "Mis evaluaciones",
    });

    request.flush({
      estado: "RESUELTA",
      intencion: "MIS_EVALUACIONES",
      respuesta: "Tienes una evaluacion.",
      data: {
        resultados: 1,
        evaluaciones: [{
          id_asignacion: "prueba",
          materia: "Materia A",
          docente: "Docente A",
          estado: "DISPONIBLE",
          apertura_evaluacion: null,
          cierre_evaluacion: null,
        }],
      },
    });

    fixture.detectChanges();

    expect(component.pending()).toBe(false);
    expect(component.turns()[0].items[0].materia).toBe("Materia A");
    expect(fixture.nativeElement.textContent).toContain("Docente A");
  });

  it("does not submit empty or excessive messages", () => {
    component.send("   ");
    component.send("x".repeat(301));

    http.expectNone("/api/asistente/consultar");

    expect(component.turns()).toEqual([]);
  });

  it("allows chat while the backend enforces academic permissions", () => {
    user.set({ ...actor, permissions: [] });
    fixture.detectChanges();
    component.send("Mis evaluaciones");
    http.expectOne("/api/asistente/consultar").flush(
      {}, { status: 403, statusText: "Forbidden" }
    );
    expect(component.authorized()).toBe(true);
    expect(component.turns()[0].answer).toContain("No tienes permiso");
  });

  it("reports unavailable institutional data without inventing results", () => {
    component.send("Mis evaluaciones");

    http.expectOne("/api/asistente/consultar").flush(
      {},
      { status: 503, statusText: "Unavailable" },
    );

    expect(component.pending()).toBe(false);
    expect(component.turns()[0].items).toEqual([]);
    expect(component.turns()[0].answer).toContain("no esta disponible");
  });

  it("clears the conversation when the authenticated identity changes", () => {
    component.send("Mis evaluaciones");

    http.expectOne("/api/asistente/consultar").flush({
      estado: "RESUELTA",
      respuesta: "Resultado privado.",
      data: { resultados: 0, evaluaciones: [] },
    });

    expect(component.turns().length).toBe(1);

    user.set({ ...actor, id: 102 });

    fixture.detectChanges();

    expect(component.turns()).toEqual([]);
    expect(fixture.nativeElement.textContent).not.toContain(
      "Resultado privado.",
    );
  });

  it("prevents duplicate submissions while a request is pending", () => {
    component.send("Mis evaluaciones");
    component.send("Mis evaluaciones");

    const request = http.expectOne("/api/asistente/consultar");

    request.flush({
      estado: "NO_RECONOCIDA",
      respuesta: "Consulta no reconocida.",
      data: null,
    });

    expect(component.turns().length).toBe(1);
    expect(component.pending()).toBe(false);
  });
});
