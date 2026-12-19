import ts from "typescript";

import {
  readdirSync,
  readFileSync,
} from "node:fs";

import {
  dirname,
  extname,
  join,
  relative,
  resolve,
} from "node:path";

import { createHash } from "node:crypto";

export type Finding = {
  rule: string;
  source: string;
  target: string;
  count: number;
};

type Layer =
  | "Domain"
  | "Application"
  | "Infrastructure"
  | "Presentation"
  | "Composition";

type Location = {
  module: string;
  layer: Layer;
  legacy: boolean;
};

const allowed: Record<Layer, readonly Layer[]> = {
  Domain: ["Domain"],
  Application: ["Domain", "Application"],
  Infrastructure: [
    "Domain",
    "Application",
    "Infrastructure",
  ],
  Presentation: ["Application", "Presentation"],
  Composition: [
    "Domain",
    "Application",
    "Infrastructure",
    "Presentation",
    "Composition",
  ],
};

const slash = (value: string): string =>
  value.replace(/\\/g, "/");

export const helperPath =
  "src/app/shared/application/public-api/latest-remote-search.ts";

export function readSources(
  root: string,
): Record<string, string> {
  const result: Record<string, string> = {};

  function walk(directory: string): void {
    for (const item of readdirSync(directory, {
      withFileTypes: true,
    })) {
      const absolute = join(directory, item.name);

      if (item.isDirectory()) {
        walk(absolute);
        continue;
      }

      if (
        !item.isFile() ||
        !/\.(ts|mts|cts)$/.test(item.name) ||
        /\.(spec|test|d)\.(ts|mts|cts)$/.test(item.name)
      ) {
        continue;
      }

      result[slash(relative(root, absolute))] =
        readFileSync(absolute, "utf8");
    }
  }

  walk(join(root, "src"));

  if (Object.keys(result).length === 0) {
    throw new Error("Inventario TypeScript vacio");
  }

  return Object.fromEntries(
    Object.entries(result).sort(
      ([a], [b]) => a.localeCompare(b),
    ),
  );
}

export function inventory(
  sources: Record<string, string>,
): Record<string, string> {
  return Object.fromEntries(
    Object.entries(sources).map(([file, source]) => [
      file,
      createHash("sha256")
        .update(source, "utf8")
        .digest("hex"),
    ]),
  );
}

export function projectOptions(
  root: string,
): ts.CompilerOptions {
  const file = join(root, "tsconfig.app.json");

  const config = ts.readConfigFile(file, ts.sys.readFile);

  if (config.error) {
    throw new Error(
      ts.flattenDiagnosticMessageText(
        config.error.messageText,
        "\n",
      ),
    );
  }

  const parsed = ts.parseJsonConfigFileContent(
    config.config,
    ts.sys,
    root,
  );

  if (parsed.errors.length > 0) {
    throw new Error(
      parsed.errors.map((error) =>
        ts.flattenDiagnosticMessageText(
          error.messageText,
          "\n",
        ),
      ).join("\n"),
    );
  }

  return parsed.options;
}

function classify(file: string): Location {
  const parts = slash(file).split("/");

  if (parts[0] !== "src" || parts[1] !== "app") {
    return {
      module: "$root",
      layer: "Composition",
      legacy: false,
    };
  }

  if (parts.length === 3) {
    return {
      module: "$root",
      layer: file.endsWith(".component.ts")
        ? "Presentation"
        : "Composition",
      legacy: false,
    };
  }

  const module = parts[2];
  const folder = parts[3];

  if (
    parts.length === 4 &&
    folder === "public-api.ts"
  ) {
    return {
      module,
      layer: "Application",
      legacy: false,
    };
  }

  const layers: Record<string, Layer> = {
    domain: "Domain",
    application: "Application",
    infrastructure: "Infrastructure",
    "data-access": "Infrastructure",
    presentation: "Presentation",
  };

  if (
    parts.length >= 5 &&
    Object.hasOwn(layers, folder)
  ) {
    return {
      module,
      layer: layers[folder],
      legacy: false,
    };
  }

  return {
    module,
    layer: file.endsWith(".component.ts")
      ? "Presentation"
      : file.endsWith(".service.ts")
        ? "Infrastructure"
        : "Application",
    legacy: true,
  };
}

function publicApi(file: string): boolean {
  return /^src\/app\/[^/]+\/(?:public-api\.ts|application\/public-api(?:\/.+|\.ts))$/
    .test(file);
}

function nameText(
  value: ts.Node | undefined,
): string | undefined {
  if (
    value &&
    (
      ts.isIdentifier(value) ||
      ts.isStringLiteralLike(value) ||
      ts.isNumericLiteral(value)
    )
  ) {
    return value.text;
  }

  return undefined;
}

function walk(
  node: ts.Node,
  visitor: (node: ts.Node) => void,
): void {
  visitor(node);
  ts.forEachChild(node, (child) =>
    walk(child, visitor),
  );
}

function callable(
  node: ts.Node,
): node is
  | ts.MethodDeclaration
  | ts.FunctionDeclaration
  | ts.FunctionExpression
  | ts.ArrowFunction {
  return (
    ts.isMethodDeclaration(node) ||
    ts.isFunctionDeclaration(node) ||
    ts.isFunctionExpression(node) ||
    ts.isArrowFunction(node)
  );
}

function reachable(
  graph: Map<string, Set<string>>,
  from: string,
  to: string,
): boolean {
  const pending = [from];
  const seen = new Set<string>();

  while (pending.length > 0) {
    const current = pending.pop()!;

    if (current === to) return true;
    if (seen.has(current)) continue;

    seen.add(current);

    for (const next of graph.get(current) ?? []) {
      pending.push(next);
    }
  }

  return false;
}

export function inspectSources(
  sources: Record<string, string>,
  root = process.cwd(),
  options: ts.CompilerOptions = {},
): Finding[] {
  const findings = new Map<string, Finding>();

  const graph = new Map<string, Set<string>>();

  const edges = new Map<
    string,
    { source: string; from: string; to: string }
  >();

  const files = new Map(
    Object.keys(sources).map((file) => [
      slash(resolve(root, file)).toLowerCase(),
      file,
    ]),
  );

  function add(
    rule: string,
    source: string,
    target: string,
  ): void {
    const key = JSON.stringify([
      rule, source, target,
    ]);

    const previous = findings.get(key);

    if (previous) {
      previous.count++;
    } else {
      findings.set(key, {
        rule, source, target, count: 1,
      });
    }
  }

  function resolveLocal(
    file: string,
    specifier: string,
  ): string | undefined {
    const absolute = resolve(root, file);

    if (specifier.startsWith(".")) {
      const raw = resolve(
        dirname(absolute),
        specifier,
      );

      const base = raw.replace(
        /\.(js|mjs|cjs)$/,
        "",
      );

      const candidates = [
        raw,
        base + ".ts",
        base + ".mts",
        base + ".cts",
        join(raw, "index.ts"),
        join(raw, "public-api.ts"),
      ];

      for (const candidate of candidates) {
        const found = files.get(
          slash(candidate).toLowerCase(),
        );

        if (found) return found;
      }
    }

    const resolved = ts.resolveModuleName(
      specifier,
      absolute,
      options,
      ts.sys,
    ).resolvedModule;

    if (!resolved) return undefined;

    return files.get(
      slash(resolved.resolvedFileName).toLowerCase(),
    );
  }

  for (const file of Object.keys(sources).sort()) {
    const current = classify(file);

    if (current.legacy) {
      add("ARQ-01", file, "UBICACION_LEGACY");
    }

    const sf = ts.createSourceFile(
      file,
      sources[file],
      ts.ScriptTarget.Latest,
      true,
      ts.ScriptKind.TS,
    );

    const parseDiagnostics = (
      sf as ts.SourceFile & {
        parseDiagnostics?: readonly ts.Diagnostic[];
      }
    ).parseDiagnostics ?? [];

    if (parseDiagnostics.length > 0) {
      throw new Error(
        "Error sintactico en " + file,
      );
    }

    const componentAliases =
      new Set<string>();

    const moduleAliases =
      new Set<string>();

    const angularCoreNamespaces =
      new Set<string>();

    const switchMapAliases =
      new Set<string>();

    const helperAliases =
      new Set<string>();

    const guardedReceivers =
      new Set<string>();

    let isComponent =
      file.endsWith(".component.ts");

    function inLazyRoute(node: ts.Node): boolean {
      let parent = node.parent;

      while (parent && parent !== sf) {
        if (
          ts.isPropertyAssignment(parent) &&
          ["loadComponent", "loadChildren"].includes(
            nameText(parent.name) ?? "",
          )
        ) {
          return true;
        }

        parent = parent.parent;
      }

      return false;
    }

    function dependency(
      specifier: string,
      node: ts.Node,
      dynamic = false,
    ): void {
      if (
        current.layer === "Domain" &&
        /^(?:@angular(?:\/|$)|rxjs(?:\/|$)|axios(?:\/|$))/
          .test(specifier)
      ) {
        add(
          "ARQ-03",
          file,
          "FRAMEWORK_DOMAIN:" + specifier,
        );
      }

      const targetFile = resolveLocal(
        file,
        specifier,
      );

      if (!targetFile) {
        if (
          specifier.startsWith(".") &&
          !/\.(html|css|scss|svg|json|png|jpg|webp|woff2?)$/
            .test(specifier)
        ) {
          add(
            "ARQ-02",
            file,
            "DEPENDENCIA_LOCAL_NO_RESUELTA:" +
              specifier,
          );
        }

        return;
      }

      const target = classify(targetFile);

      if (!allowed[current.layer].includes(
        target.layer,
      )) {
        add(
          "ARQ-02",
          file,
          "CAPA_PROHIBIDA:" + targetFile,
        );
      }

      if (current.module === target.module) {
        return;
      }

      const composition =
        current.module === "$root" &&
        (
          (
            dynamic &&
            inLazyRoute(node)
          ) ||
          (
            !dynamic &&
            ["auth", "shell", "core", "shared"]
              .includes(target.module)
          )
        );

      if (
        !composition &&
        !publicApi(targetFile)
      ) {
        add(
          "ARQ-02",
          file,
          "CONTRATO_PRIVADO:" + targetFile,
        );
      }

      if (
        current.module !== "$root" &&
        target.module !== "$root"
      ) {
        if (!graph.has(current.module)) {
          graph.set(
            current.module,
            new Set<string>(),
          );
        }

        graph.get(current.module)!
          .add(target.module);

        const key = JSON.stringify([
          file,
          current.module,
          target.module,
        ]);

        edges.set(key, {
          source: file,
          from: current.module,
          to: target.module,
        });
      }
    }

    // Descubrimiento de aliases de importaciones.
    walk(sf, (node) => {
      if (
        !ts.isImportDeclaration(node) ||
        !ts.isStringLiteralLike(node.moduleSpecifier)
      ) {
        return;
      }

      const spec = node.moduleSpecifier.text;
      const bindings =
        node.importClause?.namedBindings;

      if (
        bindings &&
        ts.isNamespaceImport(bindings) &&
        spec === "@angular/core"
      ) {
        angularCoreNamespaces.add(
          bindings.name.text,
        );
      }

      if (
        !bindings ||
        !ts.isNamedImports(bindings)
      ) {
        return;
      }

      for (const item of bindings.elements) {
        const imported =
          (item.propertyName ?? item.name).text;

        const alias = item.name.text;

        if (spec === "@angular/core") {
          if (imported === "Component") {
            componentAliases.add(alias);
          }

          if (imported === "NgModule") {
            moduleAliases.add(alias);
          }
        }

        if (
          /^rxjs(?:\/|$)/.test(spec) &&
          imported === "switchMap"
        ) {
          switchMapAliases.add(alias);
        }

        const targetFile = resolveLocal(
          file,
          spec,
        );

        if (
          targetFile === helperPath &&
          imported === "createLatestRemoteSearch"
        ) {
          helperAliases.add(alias);
        }
      }
    });

    function angularDecorator(
      expression: ts.Expression,
      kind: "Component" | "NgModule",
    ): boolean {
      const aliases =
        kind === "Component"
          ? componentAliases
          : moduleAliases;

      if (ts.isIdentifier(expression)) {
        return aliases.has(expression.text);
      }

      return (
        ts.isPropertyAccessExpression(expression) &&
        ts.isIdentifier(expression.expression) &&
        angularCoreNamespaces.has(
          expression.expression.text,
        ) &&
        expression.name.text === kind
      );
    }

    walk(sf, (node) => {
      if (!ts.isDecorator(node)) return;

      if (!ts.isCallExpression(node.expression)) {
        return;
      }

      const call = node.expression;

      if (angularDecorator(
        call.expression,
        "NgModule",
      )) {
        add("ARQ-01", file, "NGMODULE_NUEVO_O_LEGACY");
      }

      if (!angularDecorator(
        call.expression,
        "Component",
      )) {
        return;
      }

      isComponent = true;

      const metadata = call.arguments[0];

      if (
        metadata &&
        ts.isObjectLiteralExpression(metadata)
      ) {
        for (const property of metadata.properties) {
          if (
            ts.isPropertyAssignment(property) &&
            nameText(property.name) === "standalone" &&
            property.initializer.kind ===
              ts.SyntaxKind.FalseKeyword
          ) {
            add(
              "ARQ-01",
              file,
              "COMPONENTE_NO_STANDALONE",
            );
          }
        }
      }
    });

    const presentation =
      current.layer === "Presentation" ||
      isComponent;

    walk(sf, (node) => {
      if (
        ts.isVariableDeclaration(node) ||
        ts.isPropertyDeclaration(node)
      ) {
        const initialized = node.initializer;

        if (
          initialized &&
          ts.isCallExpression(initialized) &&
          ts.isIdentifier(initialized.expression) &&
          helperAliases.has(
            initialized.expression.text,
          )
        ) {
          const name = nameText(node.name);

          if (name) guardedReceivers.add(name);
        }
      }

      if (
        ts.isImportDeclaration(node) ||
        ts.isExportDeclaration(node)
      ) {
        const specifier = node.moduleSpecifier;

        if (
          !specifier ||
          !ts.isStringLiteralLike(specifier)
        ) {
          return;
        }

        dependency(specifier.text, node);

        if (
          presentation &&
          ts.isImportDeclaration(node)
        ) {
          if (specifier.text === "axios") {
            add(
              "ARQ-05",
              file,
              "HTTP_DIRECTO:axios",
            );
          }

          if (
            specifier.text === "@angular/common/http"
          ) {
            const bindings =
              node.importClause?.namedBindings;

            if (
              bindings &&
              ts.isNamespaceImport(bindings)
            ) {
              add(
                "ARQ-05",
                file,
                "HTTP_DIRECTO:namespace-http",
              );
            }

            if (
              bindings &&
              ts.isNamedImports(bindings)
            ) {
              for (const item of bindings.elements) {
                const name =
                  (item.propertyName ?? item.name)
                    .text;

                if (
                  [
                    "HttpClient",
                    "HttpBackend",
                    "HttpHandler",
                    "HttpXhrBackend",
                  ].includes(name)
                ) {
                  add(
                    "ARQ-05",
                    file,
                    "HTTP_DIRECTO:" + name,
                  );
                }
              }
            }
          }
        }
      }

      if (
        ts.isImportEqualsDeclaration(node) &&
        ts.isExternalModuleReference(
          node.moduleReference,
        ) &&
        node.moduleReference.expression &&
        ts.isStringLiteralLike(
          node.moduleReference.expression,
        )
      ) {
        dependency(
          node.moduleReference.expression.text,
          node,
        );
      }

      if (
        ts.isImportTypeNode(node) &&
        ts.isLiteralTypeNode(node.argument) &&
        ts.isStringLiteralLike(
          node.argument.literal,
        )
      ) {
        dependency(
          node.argument.literal.text,
          node,
        );
      }

      if (ts.isCallExpression(node)) {
        const expr = node.expression;

        if (
          expr.kind ===
          ts.SyntaxKind.ImportKeyword
        ) {
          const arg = node.arguments[0];

          if (arg && ts.isStringLiteralLike(arg)) {
            dependency(arg.text, node, true);
          } else {
            add(
              "ARQ-02",
              file,
              "IMPORTACION_DINAMICA_NO_ANALIZABLE",
            );
          }
        }

        if (
          ts.isIdentifier(expr) &&
          expr.text === "require"
        ) {
          const arg = node.arguments[0];

          if (arg && ts.isStringLiteralLike(arg)) {
            dependency(arg.text, node);

            if (
              presentation &&
              [
                "@angular/common/http",
                "axios",
              ].includes(arg.text)
            ) {
              add(
                "ARQ-05",
                file,
                "HTTP_DIRECTO:" + arg.text,
              );
            }
          }
        }

        if (
          presentation &&
          (
            (
              ts.isIdentifier(expr) &&
              expr.text === "fetch"
            ) ||
            (
              ts.isPropertyAccessExpression(expr) &&
              expr.name.text === "fetch" &&
              ts.isIdentifier(expr.expression) &&
              ["window", "globalThis"]
                .includes(expr.expression.text)
            )
          )
        ) {
          add("ARQ-05", file, "HTTP_DIRECTO:fetch");
        }
      }

      if (
        presentation &&
        ts.isNewExpression(node) &&
        ts.isIdentifier(node.expression) &&
        node.expression.text === "XMLHttpRequest"
      ) {
        add(
          "ARQ-05",
          file,
          "HTTP_DIRECTO:XMLHttpRequest",
        );
      }

      if (
        current.layer === "Domain" &&
        ts.isIdentifier(node) &&
        [
          "window",
          "document",
          "navigator",
          "localStorage",
          "sessionStorage",
          "fetch",
          "XMLHttpRequest",
        ].includes(node.text)
      ) {
        add(
          "ARQ-03",
          file,
          "NAVEGADOR_DOMAIN:" + node.text,
        );
      }
    });

    // Carga diferida en la composicion principal.
    if (
      current.module === "$root" &&
      /\.(routes|routing)\.ts$/.test(file)
    ) {
      walk(sf, (node) => {
        if (!ts.isObjectLiteralExpression(node)) {
          return;
        }

        const props = node.properties.filter(
          ts.isPropertyAssignment,
        );

        const routePath = props.find(
          (property) =>
            nameText(property.name) === "path",
        );

        if (
          !routePath ||
          !ts.isStringLiteralLike(
            routePath.initializer,
          )
        ) {
          return;
        }

        const url = routePath.initializer.text;

        const component = props.find(
          (property) =>
            nameText(property.name) === "component",
        );

        if (
          component &&
          !["", "acceso", "estado-acceso", "inicio"]
            .includes(url)
        ) {
          add(
            "ARQ-06",
            file,
            "RUTA_NO_DIFERIDA:" + url,
          );
        }

        for (const property of props) {
          if (
            !["loadComponent", "loadChildren"]
              .includes(
                nameText(property.name) ?? "",
              )
          ) {
            continue;
          }

          let hasImport = false;

          walk(property.initializer, (child) => {
            if (
              ts.isCallExpression(child) &&
              child.expression.kind ===
                ts.SyntaxKind.ImportKeyword &&
              child.arguments[0] &&
              ts.isStringLiteralLike(
                child.arguments[0],
              )
            ) {
              hasImport = true;
            }
          });

          if (!hasImport) {
            add(
              "ARQ-06",
              file,
              "CARGA_DIFERIDA_NO_DEMOSTRADA:" + url,
            );
          }
        }
      });
    }

    // Deteccion conservadora de busquedas asincronas.
    if (
      presentation ||
      current.layer === "Application"
    ) {
      walk(sf, (node) => {
        if (!callable(node) || !node.body) {
          return;
        }

        const body = node.body;

        const member = "name" in node
          ? node.name
          : undefined;

        const inferredName =
          nameText(member) ??
          (
            node.parent &&
            (
              ts.isVariableDeclaration(node.parent) ||
              ts.isPropertyDeclaration(node.parent)
            )
              ? nameText(node.parent.name)
              : undefined
          );

        if (
          !inferredName ||
          !/search|buscar|busqueda|búsqueda|lookup|query|filtrar|filter/i
            .test(inferredName)
        ) {
          return;
        }

        let asynchronous = false;
        let protectedSearch = false;

        function scanBody(child: ts.Node): void {
          // Una funcion anidada no pertenece al
          // flujo directo de la funcion exterior.
          if (
            child !== body &&
            callable(child)
          ) {
            return;
          }

          if (ts.isAwaitExpression(child)) {
            asynchronous = true;
          }

          if (
            ts.isCallExpression(child) &&
            ts.isPropertyAccessExpression(
              child.expression,
            )
          ) {
            const call = child.expression;
            const method = call.name.text;

            if (
              ["subscribe", "then", "run"]
                .includes(method)
            ) {
              asynchronous = true;
            }

            if (method === "pipe") {
              for (const arg of child.arguments) {
                if (
                  ts.isCallExpression(arg) &&
                  ts.isIdentifier(arg.expression) &&
                  switchMapAliases.has(
                    arg.expression.text,
                  )
                ) {
                  protectedSearch = true;
                }
              }
            }

            if (method === "run") {
              const receiver =
                ts.isIdentifier(call.expression)
                  ? call.expression.text
                  : ts.isPropertyAccessExpression(
                      call.expression,
                    ) &&
                    call.expression.expression.kind ===
                      ts.SyntaxKind.ThisKeyword
                    ? call.expression.name.text
                    : undefined;

              if (
                receiver &&
                guardedReceivers.has(receiver)
              ) {
                protectedSearch = true;
              }
            }
          }

          ts.forEachChild(child, scanBody);
        }

        scanBody(body);

        if (
          asynchronous &&
          !protectedSearch
        ) {
          add(
            "ARQ-07",
            file,
            "BUSQUEDA_ASINCRONA_POR_VERIFICAR:" +
              inferredName,
          );
        }
      });
    }
  }

  for (const edge of edges.values()) {
    if (reachable(
      graph,
      edge.to,
      edge.from,
    )) {
      add(
        "ARQ-01",
        edge.source,
        "CICLO:" + edge.from + "->" + edge.to,
      );
    }
  }

  return [...findings.values()].sort(
    (a, b) =>
      JSON.stringify([
        a.rule, a.source, a.target,
      ]).localeCompare(
        JSON.stringify([
          b.rule, b.source, b.target,
        ]),
      ),
  );
}

export function differences(
  actual: Finding[],
  baseline: Finding[],
): string[] {
  function index(entries: Finding[]) {
    const result = new Map<string, number>();

    for (const entry of entries) {
      const key = JSON.stringify([
        entry.rule,
        entry.source,
        entry.target,
      ]);

      if (
        result.has(key) ||
        !Number.isInteger(entry.count) ||
        entry.count < 1
      ) {
        throw new Error("Linea base invalida");
      }

      result.set(key, entry.count);
    }

    return result;
  }

  const current = index(actual);
  const permitted = index(baseline);

  const errors: string[] = [];

  for (const [key, count] of current) {
    if (count > (permitted.get(key) ?? 0)) {
      errors.push("VIOLACION_NUEVA:" + key);
    }
  }

  for (const [key, count] of permitted) {
    if ((current.get(key) ?? 0) < count) {
      errors.push("EXCEPCION_OBSOLETA:" + key);
    }
  }

  return errors;
}