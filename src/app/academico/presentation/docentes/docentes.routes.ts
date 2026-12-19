import { Routes } from "@angular/router";

export const DOCENTES_ROUTES: Routes = [
  {
    path: "consulta",
    loadComponent: () =>
      import("./pages/academic-formadores-consulta-page.component")
        .then(m => m.AcademicFormadoresConsultaPageComponent),
  },
  {
    path: "",
    pathMatch: "full",
    loadComponent: () =>
      import("./pages/academic-trainers-page.component")
        .then(m => m.AcademicTrainersPageComponent),
  },
];
