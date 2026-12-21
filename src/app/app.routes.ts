import type { PersonEditorPort } from "./personas/application/public-api/person-editor.port";
import { aspirantesInspectionGuard, institutionalAssistantGuard, workforceViewGuard, workforceAssignmentsGuard, workforceGeofencesGuard, workforceRoutesGuard, workforceMonitoringGuard } from "./auth/permission.guard";
import { Routes } from "@angular/router";
import { academicTrainersViewGuard } from "./auth/permission.guard";
import { AccessStatusPageComponent } from "./auth/access-status-page.component";

import { authGuard } from "./auth/auth.guard";
import { LoginPageComponent } from "./auth/login-page.component";
import {
  personasImportGuard,
  personasViewGuard,
  perfilesViewGuard,
  usuariosViewGuard,
} from "./auth/permission.guard";
import { academicOrganizationViewGuard } from "./auth/permission.guard";
import { credentialQrValidateGuard } from "./auth/permission.guard";
import { credentialManagementGuard } from "./auth/permission.guard";
import { HomeComponent } from "./home.component";

import { AuthenticatedLayoutComponent } from "./shell/presentation/templates/authenticated-layout/authenticated-layout.component";
import { PersonImportPageComponent } from "./personas/presentation/pages/person-import-page/person-import-page.component";
import { PersonasPageComponent } from "./personas/presentation/pages/personas-page/personas-page.component";

export const routes: Routes = [
  {
    path: "",
    pathMatch: "full",
    redirectTo: "acceso",
  },
  {
    path: "acceso",
    component: LoginPageComponent,
  },
  {
    path: "estado-acceso",
    component: AccessStatusPageComponent,
  },
  {
    path: "",
    component: AuthenticatedLayoutComponent,
    canActivateChild: [authGuard],
    children: [
      {
        path: "aspirantes",
        loadChildren: async () => {
          const [view, adapter] = await Promise.all([
            import("./aspirantes/presentation/pages/aspirantes-xlsx-local-page.component"),
            import("./aspirantes/infrastructure/aspirantes-api.providers"),
          ]);
          return [{
            path: "",
            component: view.AspirantesXlsxLocalPageComponent,
            providers: [...adapter.ASPIRANTES_API_PROVIDERS],
          }] satisfies Routes;
        },
        canActivate: [aspirantesInspectionGuard],
      },
      {
        path: "asistente",
        loadComponent: () =>
          import("./asistente/presentation/pages/institutional-assistant-page.component")
            .then(m => m.InstitutionalAssistantPageComponent),
        canActivate: [institutionalAssistantGuard],
      },
      {
        path: "academico/mis-evaluaciones-docente",
        loadComponent: () =>
          import("./academico/presentation/pages/academic-trainer-evaluation-page.component").then(
            module => module.AcademicTrainerEvaluationPageComponent,
          ),
        canActivate: [authGuard],
      },
      {
        path: "estado-fuerza/personal",
        loadComponent: () =>
          import("./estado-fuerza/presentation/pages/workforce-members-page.component")
            .then(m => m.WorkforceMembersPageComponent),
        canActivate: [workforceViewGuard],
      },
      {
        path: "estado-fuerza/adscripciones",
        loadComponent: () =>
          import("./estado-fuerza/presentation/pages/workforce-assignments-page.component")
            .then(m => m.WorkforceAssignmentsPageComponent),
        canActivate: [workforceAssignmentsGuard],
      },
      {
        path: "estado-fuerza/geocercas",
        loadComponent: () =>
          import("./estado-fuerza/presentation/pages/workforce-geofences-page.component")
            .then(m => m.WorkforceGeofencesPageComponent),
        canActivate: [workforceGeofencesGuard],
      },
      {
        path: "estado-fuerza/rutas",
        loadComponent: () =>
          import("./estado-fuerza/presentation/pages/workforce-routes-page.component")
            .then(m => m.WorkforceRoutesPageComponent),
        canActivate: [workforceRoutesGuard],
      },

      {
        path: "estado-fuerza/monitoreo",
        loadComponent: () =>
          import("./estado-fuerza/presentation/pages/workforce-monitoring-page.component")
            .then(m => m.WorkforceMonitoringPageComponent),
        canActivate: [workforceMonitoringGuard],
      },
      {
        path: "eventos/gestion",
        loadComponent: () =>
          import("./eventos/presentation/pages/event-management-page.component")
            .then(m => m.EventManagementPageComponent),
        canActivate: [authGuard],
      },
      {
        path: "eventos/:evento/inscripciones",
        loadComponent: () =>
          import("./eventos/presentation/pages/event-registrations-page.component")
            .then(m => m.EventRegistrationsPageComponent),
        canActivate: [authGuard],
      },
      {
        path: "credenciales/institucionales/emitir",
        loadComponent: () =>
          import("./credenciales/presentation/pages/institutional-credential-issue-page.component")
            .then(m => m.InstitutionalCredentialIssuePageComponent),
        canActivate: [credentialManagementGuard],
      },
      { path: "credenciales/qr/generar", loadComponent: () => import("./credenciales/presentation/pages/credential-qr-generator-page.component").then(m => m.CredentialQrGeneratorPageComponent), canActivate: [credentialManagementGuard] },
      {
        path: "credenciales/qr/validar",
        loadComponent: () =>
          import("./credenciales/presentation/pages/credential-qr-validator-page.component").then(
            (module) => module.CredentialQrValidatorPageComponent,
          ),
        canActivate: [credentialQrValidateGuard],
      },
      {
        path: "academico/evaluacion-docente/preparacion",
        loadComponent: () =>
          import("./academico/presentation/pages/academic-teacher-evaluation-readiness-page.component").then(
            (module) => module.AcademicTeacherEvaluationReadinessPageComponent,
          ),
        canActivate: [
          academicOrganizationViewGuard,
          academicTrainersViewGuard,
        ],
      },
      {
        path: "academico/evaluacion-docente",
        redirectTo: "academico/mi-contexto",
      },
      {
        path: "academico/formadores",
        loadChildren: async () => {
      const [routes, adapter, people, users, form, editor, panel] = await Promise.all([
        (() =>
          import("./academico/presentation/docentes/docentes.routes").then(
            (module) => module.DOCENTES_ROUTES,
          ))(),
        import("./academico/infrastructure/docentes/docentes.service"),
        import("./personas/application/public-api/person-editor.port"),
        import("./usuarios/application/public-api/access-panel.port"),
        import("./personas/presentation/forms/person-form"),
        import("./personas/presentation/organisms/persona-edit-form/persona-edit-form.component"),
        import("./usuarios/presentation/organisms/user-access-panel/user-access-panel.component"),
      ]);
      return routes.map(route => ({
        ...route,
        providers: [
          ...(route.providers ?? []),
          adapter.DOCENTES_CONTRACT_PROVIDER,
          { provide: people.PERSON_EDITOR, useValue: form satisfies PersonEditorPort },
          { provide: people.PERSON_EDITOR_VIEW, useValue: editor.PersonaEditFormComponent },
          { provide: users.ACCESS_PANEL_VIEW, useValue: panel.UserAccessPanelComponent },
        ],
      }));
    },
        canActivate: [academicTrainersViewGuard],
      },
      {
        path: "academico/mi-contexto",
        loadComponent: () =>
          import("./academico/presentation/pages/cadet-context-evaluation-page.component").then(
            (module) => module.CadetContextEvaluationPageComponent,
          ),
      },
      {
        path: "academico/materias",
        canActivate: [academicOrganizationViewGuard],
        loadChildren: async () => {
      const [routes, adapter] = await Promise.all([
        (() =>
          import("./academico/presentation/materias/materias.routes")
            .then(m => m.MATERIAS_ROUTES))(),
        import("./academico/infrastructure/materias/materias.service"),
      ]);
      return routes.map(route => ({
        ...route,
        providers: [
          ...(route.providers ?? []),
          adapter.MATERIAS_CONTRACT_PROVIDER,
        ],
      }));
    },
      },
      {
        path: "academico/importaciones/materias",
        loadComponent: () =>
          import("./academico/presentation/pages/academic-bulk-catalog-preview-page.component").then(
            (module) => module.AcademicBulkCatalogPreviewPageComponent,
          ),
        canActivate: [academicOrganizationViewGuard],
        data: { catalogo: "materias" },
      },
      {
        path: "academico/importaciones/formadores",
        loadComponent: () =>
          import("./academico/presentation/pages/academic-bulk-catalog-preview-page.component").then(
            (module) => module.AcademicBulkCatalogPreviewPageComponent,
          ),
        canActivate: [academicTrainersViewGuard],
        data: { catalogo: "formadores" },
      },
      {
        path: "academico/organizacion/horarios",
        loadComponent: () =>
          import("./academico/presentation/pages/academic-class-schedule-page.component").then(
            (module) => module.AcademicClassSchedulePageComponent,
          ),
        canActivate: [academicOrganizationViewGuard],
      },
      {
        path: "academico/organizacion/cadetes",
        loadComponent: () =>
          import("./academico/presentation/pages/academic-organization-page.component")
            .then(m => m.AcademicOrganizationPageComponent),
        canActivate: [academicOrganizationViewGuard],
        data: { cadetPage: true },
      },
      {
        path: "academico/organizacion",
        loadChildren: async () => {
          const [page, workspace, view, adapter] = await Promise.all([
            import("./academico/presentation/pages/academic-organization-page.component"),
            import("./aspirantes/application/public-api/aspirantes-workspace.port"),
            import("./aspirantes/presentation/pages/aspirantes-xlsx-local-page.component"),
            import("./aspirantes/infrastructure/aspirantes-api.providers"),
          ]);
          return [{
            path: "",
            component: page.AcademicOrganizationPageComponent,
            providers: [
              ...adapter.ASPIRANTES_API_PROVIDERS,
              { provide: workspace.ASPIRANTES_WORKSPACE_VIEW, useValue: view.AspirantesXlsxLocalPageComponent },
            ],
          }] satisfies Routes;
        },
        canActivate: [academicOrganizationViewGuard],
      },
      {
        path: "inicio",
        component: HomeComponent,
      },
      {
        path: "usuarios/perfiles-permisos",
        loadComponent: () =>
          import("./usuarios/presentation/pages/profiles-permissions-page/profiles-permissions-page.component").then(
            (module) => module.ProfilesPermissionsPageComponent,
          ),
        canActivate: [perfilesViewGuard],
      },
      {
        path: "usuarios/roles/masivo",
        loadComponent: () =>
          import("./usuarios/presentation/pages/bulk-role-assignment-page/bulk-role-assignment-page.component").then(
            (module) => module.BulkRoleAssignmentPageComponent,
          ),
        canActivate: [usuariosViewGuard],
      },
      {
        path: "usuarios/registro",
        loadComponent: () =>
          import("./usuarios/presentation/pages/user-registration-page/user-registration-page.component").then(
            (module) => module.UserRegistrationPageComponent,
          ),
        canActivate: [usuariosViewGuard],
      },
      {
        path: "usuarios/menu",
        loadComponent: () =>
          import("./usuarios/presentation/pages/users-management-page/users-management-page.component").then(
            (module) => module.UsersManagementPageComponent,
          ),
        canActivate: [usuariosViewGuard],
      },
      {
        path: "usuarios",
        loadComponent: () =>
          import("./usuarios/presentation/pages/users-page/users-page.component").then(
            (module) => module.UsersPageComponent,
          ),
        canActivate: [usuariosViewGuard],
      },
      {
        path: "personas/importaciones",
        component: PersonImportPageComponent,
        canActivate: [personasImportGuard],
      },
      {
        path: "personas",
        component: PersonasPageComponent,
        canActivate: [personasViewGuard],
      },
    ],
  },
  {
    path: "**",
    redirectTo: "acceso",
  },
];
