import { signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { provideHttpClient } from "@angular/common/http";
import {
  HttpTestingController,
  provideHttpClientTesting,
} from "@angular/common/http/testing";
import {
  ActivatedRouteSnapshot,
  provideRouter,
  Router,
  RouterStateSnapshot,
  UrlTree,
} from "@angular/router";
import { firstValueFrom, Observable, of } from "rxjs";

import { routes } from "../app.routes";
import { provideInstitutionalAccess } from "../auth/infrastructure/public-access.providers";
import { ASPIRANTES_API_PROVIDERS } from "./infrastructure/aspirantes-api.providers";
import { ASPIRANTES_WORKSPACE_VIEW } from "./application/public-api/aspirantes-workspace.port";
import { AspirantesXlsxLocalPageComponent } from "./presentation/pages/aspirantes-xlsx-local-page.component";
import { authGuard } from "../auth/auth.guard";
import { AuthContextService } from "../auth/auth-context.service";
import { AuthService } from "../auth/auth.service";
import {
  academicOrganizationViewGuard,
  aspirantesInspectionGuard,
} from "../auth/permission.guard";
import { AcademicOrganizationPageComponent } from
  "../academico/presentation/pages/academic-organization-page.component";
import { MainNavigationComponent } from
  "../shell/presentation/organisms/main-navigation/main-navigation.component";

describe("Aspirantes dentro de Organizacion Academica", () => {
  const academicPermissions = [
    "academico.organizacion.ver",
    "academico.organizacion.registrar",
    "academico.organizacion.trasladar",
    "academico.formadores.ver",
    "academico.formadores.registrar",
    "academico.participantes.registrar",
  ];

  const admissionPermissions = [
    "aspirantes.inspeccionar_excel",
    "aspirantes.consultar_recepcion",
    "aspirantes.recibir_entregas",
    "aspirantes.aceptar_entregas",
    "aspirantes.consultar_aspirantes",
    "aspirantes.consultar_documentos",
    "aspirantes.descargar_documentos",
  ];

  const permissions = signal<string[]>([]);

  beforeEach(async () => {
    permissions.set([
      ...academicPermissions,
      ...admissionPermissions,
    ]);

    await TestBed.configureTestingModule({
      imports: [
        AcademicOrganizationPageComponent,
        MainNavigationComponent,
      ],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        ...provideInstitutionalAccess(),
        ...ASPIRANTES_API_PROVIDERS,
        { provide: ASPIRANTES_WORKSPACE_VIEW, useValue: AspirantesXlsxLocalPageComponent },
        {
          provide: AuthService,
          useValue: {},
        },
        {
          provide: AuthContextService,
          useValue: {
            hasPermission: (permission: string) =>
              permissions().includes(permission),
            refresh: () => of({
              permissions: permissions(),
            }),
          },
        },
      ],
    }).compileComponents();
  });

  afterEach(() => {
    TestBed.inject(HttpTestingController).verify();
  });

  function createOrganization() {
    const fixture = TestBed.createComponent(
      AcademicOrganizationPageComponent,
    );

    fixture.detectChanges();

    const http = TestBed.inject(HttpTestingController);

    for (const catalog of [
      "programas",
      "cohortes",
      "sedes",
      "grupos",
    ]) {
      const request = http.expectOne(
        `/api/academico/${catalog}?per_page=50`,
      );

      expect(request.request.method).toBe("GET");

      request.flush({
        data: [],
        meta: {
          total: 0,
          current_page: 1,
          last_page: 1,
        },
      });
    }

    fixture.detectChanges();

    return fixture;
  }

  it("muestra Aspirantes al Administrador Academico autorizado", () => {
    const fixture = createOrganization();
    const element = fixture.nativeElement as HTMLElement;

    expect(element.querySelector("h1")?.textContent)
      .toContain("Organización Académica");

    expect(
      element.querySelector("app-aspirantes-xlsx-local-page"),
    ).not.toBeNull();

    expect(
      element.querySelector("#aspirantes-recepcion-titulo")
        ?.textContent,
    ).toContain("Recepción y gestión de aspirantes");
  });

  it("no muestra Aspirantes cuando falta su permiso", () => {
    permissions.set([...academicPermissions]);

    const fixture = createOrganization();

    expect(
      fixture.nativeElement.querySelector(
        "app-aspirantes-xlsx-local-page",
      ),
    ).toBeNull();

    expect(fixture.componentInstance.cadetPageMode).toBe(false);
    expect(
      fixture.nativeElement.querySelector(
        '[data-testid="siga-cadet-excel-import"]',
      ),
    ).toBeNull();
  });

  it("retira Aspirantes cuando deja de existir el permiso efectivo", () => {
    const fixture = createOrganization();

    expect(
      fixture.nativeElement.querySelector(
        "app-aspirantes-xlsx-local-page",
      ),
    ).not.toBeNull();

    permissions.set([...academicPermissions]);
    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelector(
        "app-aspirantes-xlsx-local-page",
      ),
    ).toBeNull();
  });

  it("conserva las rutas y guardas institucionales existentes", async () => {
    const shell = routes.find(
      route => route.path === "" &&
        Array.isArray(route.children),
    );

    expect(shell?.canActivateChild).toEqual([authGuard]);

    const organization = shell?.children?.find(
      route => route.path === "academico/organizacion",
    );

    const admission = shell?.children?.find(
      route => route.path === "aspirantes",
    );

    const cadets = shell?.children?.find(
      route => route.path === "academico/organizacion/cadetes",
    );
    expect(cadets?.data).toEqual({ cadetPage: true });
    expect(cadets?.canActivate).toEqual([academicOrganizationViewGuard]);
    expect(await cadets?.loadComponent?.()).toBe(AcademicOrganizationPageComponent);

    expect(organization?.canActivate)
      .toEqual([academicOrganizationViewGuard]);

    expect(admission?.canActivate)
      .toEqual([aspirantesInspectionGuard]);

    expect(organization?.loadChildren).toBeDefined();
    expect(admission?.loadChildren).toBeDefined();
    const organizationChildren = await organization?.loadChildren?.();
    const admissionChildren = await admission?.loadChildren?.();
    expect(Array.isArray(organizationChildren)).toBe(true);
    expect(Array.isArray(admissionChildren)).toBe(true);
    if (!Array.isArray(organizationChildren) || !Array.isArray(admissionChildren)) {
      throw new Error("Composicion de rutas no disponible");
    }
    expect(organizationChildren[0]?.path).toBe("");
    expect(organizationChildren[0]?.component).toBe(AcademicOrganizationPageComponent);
    expect(organizationChildren[0]?.providers).toContainEqual({
      provide: ASPIRANTES_WORKSPACE_VIEW,
      useValue: AspirantesXlsxLocalPageComponent,
    });
    expect(organizationChildren[0]?.providers).toEqual(
      expect.arrayContaining(ASPIRANTES_API_PROVIDERS),
    );
    expect(admissionChildren[0]?.path).toBe("");
    expect(admissionChildren[0]?.component).toBe(AspirantesXlsxLocalPageComponent);
    expect(admissionChildren[0]?.providers).toEqual(
      expect.arrayContaining(ASPIRANTES_API_PROVIDERS),
    );
  });

  it("no duplica Aspirantes en el menu principal academico", () => {
    const fixture = TestBed.createComponent(
      MainNavigationComponent,
    );

    fixture.componentRef.setInput("workspace", "admin");

    fixture.componentRef.setInput(
      "permissions",
      permissions(),
    );

    fixture.detectChanges();

    const element = fixture.nativeElement as HTMLElement;

    expect(
      element.querySelector('a[href="/academico/organizacion"]'),
    ).not.toBeNull();

    const links = Array.from(
      element.querySelectorAll("a"),
    );

    expect(
      links.some(link => /aspirantes/i.test(
        link.getAttribute("href") ?? "",
      )),
    ).toBe(false);
  });

  it("la guarda directa revalida y rechaza permisos retirados", async () => {
    const router = TestBed.inject(Router);

    async function check(): Promise<boolean | UrlTree> {
      const result = TestBed.runInInjectionContext(() =>
        aspirantesInspectionGuard(
          {} as ActivatedRouteSnapshot,
          {} as RouterStateSnapshot,
        ),
      );

      return firstValueFrom(
        result as Observable<boolean | UrlTree>,
      );
    }

    expect(await check()).toBe(true);

    permissions.set([...academicPermissions]);

    const denied = await check();

    expect(denied instanceof UrlTree).toBe(true);

    expect(router.serializeUrl(denied as UrlTree))
      .toBe("/inicio");
  });
});
