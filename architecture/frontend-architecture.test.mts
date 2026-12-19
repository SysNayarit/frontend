import { describe, expect, it } from "vitest";

import {
  readFileSync,
} from "node:fs";

import {
  resolve,
} from "node:path";

import {
  fileURLToPath,
} from "node:url";

import {
  differences,
  helperPath,
  inspectSources,
  projectOptions,
  readSources,
} from "./frontend-inspector.mts";

import {
  createLatestRemoteSearch,
} from "../src/app/shared/application/public-api/latest-remote-search.ts";

const localRoot = fileURLToPath(
  new URL("../", import.meta.url),
);

const projectRoot =
  process.env["SIGA_ARQ_FRONTEND_ROOT"]
  ?? localRoot;

const check = (
  sources: Record<string, string>,
) => inspectSources(sources, projectRoot);

const text = (
  sources: Record<string, string>,
) => JSON.stringify(check(sources));

function deferred<T>() {
  let resolvePromise!: (value: T) => void;
  let rejectPromise!: (error: unknown) => void;

  const promise = new Promise<T>((resolve, reject) => {
    resolvePromise = resolve;
    rejectPromise = reject;
  });

  return {
    promise,
    resolve: resolvePromise,
    reject: rejectPromise,
  };
}

describe("Arquitectura institucional Angular", () => {
  it("conserva la linea base arquitectonica congelada", () => {
    const baseline = JSON.parse(
      readFileSync(
        resolve(
          localRoot,
          "architecture/frontend-baseline.json",
        ),
        "utf8",
      ),
    );

    expect(baseline.checkpoint).toBe(
      "CID-SIGA-ARQ-FRONTEND-20261217-001",
    );

    for (const entry of baseline.entries) {
      expect(entry.owner).toBeTruthy();
      expect(entry.reason).toBeTruthy();
      expect(entry.retirement).toBeTruthy();
    }

    const sources = readSources(projectRoot);

    // Durante la preparacion el helper vive
    // exclusivamente en el directorio temporal.
    if (
      process.env["SIGA_ARQ_FRONTEND_ROOT"] &&
      !Object.hasOwn(sources, helperPath)
    ) {
      sources[helperPath] = readFileSync(
        resolve(localRoot, helperPath),
        "utf8",
      );
    }

    expect(
      Object.hasOwn(sources, helperPath),
    ).toBe(true);

    const actual = inspectSources(
      sources,
      projectRoot,
      projectOptions(projectRoot),
    );

    expect(
      differences(actual, baseline.entries),
    ).toEqual([]);
  }, 120_000);

  it("acepta dependencias modulares permitidas", () => {
    expect(check({
      "src/app/alpha/domain/model.ts":
        "export class Model {}",

      "src/app/alpha/application/actions/list.ts":
        "import { Model } from '../../domain/model'; export const list = () => new Model();",

      "src/app/alpha/presentation/page.component.ts":
        "import { list } from '../application/actions/list'; export class PageComponent { value = list(); }",
    })).toEqual([]);
  });

  it("rechaza contratos privados y capas prohibidas", () => {
    const result = text({
      "src/app/beta/domain/private.ts":
        "export class Secret {}",

      "src/app/beta/infrastructure/repository.ts":
        "export class Repository {}",

      "src/app/alpha/application/task.ts":
        "import { Secret } from '../../beta/domain/private'; export class Task { value?: Secret; }",

      "src/app/beta/presentation/page.component.ts":
        "import { Repository } from '../infrastructure/repository'; export class PageComponent { repo = new Repository(); }",
    });

    expect(result).toContain("CONTRATO_PRIVADO");
    expect(result).toContain("CAPA_PROHIBIDA");
  });

  it("rechaza Angular y navegador dentro de Domain", () => {
    const result = text({
      "src/app/alpha/domain/model.ts":
        "import { Injectable } from '@angular/core'; export class Model { read() { return localStorage.getItem('x'); } }",
    });

    expect(result).toContain("FRAMEWORK_DOMAIN");
    expect(result).toContain("NAVEGADOR_DOMAIN");
  });

  it("detecta ciclos entre contratos publicos", () => {
    const result = text({
      "src/app/alpha/application/public-api.ts":
        "import type { B } from '../../beta/application/public-api'; export interface A { other: B; }",

      "src/app/beta/application/public-api.ts":
        "import type { A } from '../../alpha/application/public-api'; export interface B { other: A; }",
    });

    expect(result).toContain("CICLO:");
  });

  it("impide HTTP directo incluso con aliases", () => {
    const result = text({
      "src/app/alpha/presentation/page.component.ts":
        "import { HttpClient as Client } from '@angular/common/http'; export class PageComponent { client?: Client; load() { return fetch('/example'); } }",
    });

    expect(result).toContain("HTTP_DIRECTO:HttpClient");
    expect(result).toContain("HTTP_DIRECTO:fetch");
  });

  it("distingue rutas diferidas y rutas eager", () => {
    const page = {
      "src/app/alpha/presentation/page.component.ts":
        "export class PageComponent {}",
    };

    const lazy = check({
      ...page,
      "src/app/app.routes.ts":
        "export const routes = [{ path: 'alpha', loadComponent: () => import('./alpha/presentation/page.component').then(m => m.PageComponent) }];",
    });

    expect(lazy).toEqual([]);

    const eager = text({
      ...page,
      "src/app/app.routes.ts":
        "import { PageComponent } from './alpha/presentation/page.component'; export const routes = [{ path: 'alpha', component: PageComponent }];",
    });

    expect(eager).toContain("RUTA_NO_DIFERIDA");
  });

  it("detecta componentes no standalone y NgModules", () => {
    const result = text({
      "src/app/alpha/presentation/page.component.ts":
        "import { Component as View, NgModule } from '@angular/core'; @View({ standalone: false, template: '' }) export class PageComponent {} @NgModule({}) export class LegacyModule {}",
    });

    expect(result).toContain(
      "COMPONENTE_NO_STANDALONE",
    );

    expect(result).toContain(
      "NGMODULE_NUEVO_O_LEGACY",
    );
  });

  it("identifica busquedas asincronas sin proteccion", () => {
    const unsafe = text({
      "src/app/alpha/presentation/page.component.ts":
        "export class PageComponent { async search() { return await Promise.resolve([]); } }",
    });

    expect(unsafe).toContain(
      "BUSQUEDA_ASINCRONA_POR_VERIFICAR",
    );

    const protectedResult = text({
      "src/app/alpha/presentation/page.component.ts":
        "import { switchMap as latest, of } from 'rxjs'; export class PageComponent { search() { return of('x').pipe(latest(q => of(q))).subscribe(); } }",
    });

    expect(protectedResult).not.toContain(
      "BUSQUEDA_ASINCRONA_POR_VERIFICAR",
    );
  });

  it("impide nuevas excepciones en la linea base", () => {
    const entry = {
      rule: "ARQ-02",
      source: "example.ts",
      target: "CONTRATO_PRIVADO",
      count: 1,
    };

    expect(
      differences([entry], [entry]),
    ).toEqual([]);

    expect(
      differences([{ ...entry, count: 2 }], [entry]),
    ).not.toEqual([]);

    expect(
      differences([entry], []),
    ).not.toEqual([]);

    expect(
      differences([], [entry])[0],
    ).toContain("EXCEPCION_OBSOLETA");
  });
});

describe("Proteccion de busquedas remotas", () => {
  it("aplica la respuesta reciente y descarta la antigua", async () => {
    const gate = createLatestRemoteSearch<string, string>();

    const old = deferred<string>();
    const recent = deferred<string>();

    const values: string[] = [];

    const first = gate.run(
      "old",
      () => old.promise,
      (value) => values.push(value),
      () => undefined,
    );

    const second = gate.run(
      "recent",
      () => recent.promise,
      (value) => values.push(value),
      () => undefined,
    );

    recent.resolve("resultado reciente");

    expect(await second).toBe("applied");

    old.resolve("resultado antiguo");

    expect(await first).toBe("obsolete");

    expect(values).toEqual([
      "resultado reciente",
    ]);
  });

  it("descarta errores de solicitudes obsoletas", async () => {
    const gate = createLatestRemoteSearch<string, string>();

    const old = deferred<string>();
    const errors: unknown[] = [];

    const first = gate.run(
      "old",
      () => old.promise,
      () => undefined,
      (error) => errors.push(error),
    );

    await gate.run(
      "recent",
      async () => "correcto",
      () => undefined,
      (error) => errors.push(error),
    );

    old.reject(new Error("antiguo"));

    expect(await first).toBe("obsolete");
    expect(errors).toEqual([]);
  });

  it("invalida una busqueda pendiente", async () => {
    const gate = createLatestRemoteSearch<string, string>();

    const pending = deferred<string>();
    const values: string[] = [];

    const result = gate.run(
      "query",
      () => pending.promise,
      (value) => values.push(value),
      () => undefined,
    );

    gate.invalidate();

    pending.resolve("obsolete");

    expect(await result).toBe("obsolete");
    expect(values).toEqual([]);
  });

  it("entrega errores de la solicitud vigente", async () => {
    const gate = createLatestRemoteSearch<string, string>();

    const errors: unknown[] = [];
    const failure = new Error("vigente");

    const result = await gate.run(
      "query",
      async () => {
        throw failure;
      },
      () => undefined,
      (error) => errors.push(error),
    );

    expect(result).toBe("error");
    expect(errors).toEqual([failure]);
  });

  it("mantiene independientes diferentes buscadores", async () => {
    const a = createLatestRemoteSearch<string, string>();
    const b = createLatestRemoteSearch<string, string>();

    const pending = deferred<string>();
    const values: string[] = [];

    const first = a.run(
      "a",
      () => pending.promise,
      (value) => values.push(value),
      () => undefined,
    );

    await b.run(
      "b",
      async () => "b",
      (value) => values.push(value),
      () => undefined,
    );

    pending.resolve("a");

    expect(await first).toBe("applied");

    expect(values).toEqual(["b", "a"]);
  });
});