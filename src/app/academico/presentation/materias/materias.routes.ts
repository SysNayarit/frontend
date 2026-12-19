import { inject } from "@angular/core";
import { Routes, Router, CanActivateFn } from "@angular/router";
import { catchError, map, of } from "rxjs";
import { AUTHENTICATION_CONTRACT as AuthContextService } from "../../../auth/application/public-api/access-contracts";

const materiasGuard: CanActivateFn = () => {
  const context = inject(AuthContextService);
  const router = inject(Router);

  return context.refresh().pipe(
    map(user =>
      user.permissions.includes("academico.organizacion.ver") &&
      user.permissions.includes("academico.horarios.ver")
        ? true
        : router.parseUrl("/estado-acceso?tipo=permisos")
    ),
    catchError(() => of(router.parseUrl("/inicio"))),
  );
};

export const MATERIAS_ROUTES: Routes = [
  {
    path: "",
    canActivate: [materiasGuard],
    loadComponent: () =>
      import("./pages/materias-page.component")
        .then(m => m.MateriasPageComponent),
  },
];