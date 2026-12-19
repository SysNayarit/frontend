"use strict";

const fs = require("node:fs");
const path = require("node:path");
const ts = require("typescript");

const root = path.resolve(__dirname, "../..");
const app = path.join(root, "src/app");
const academic = path.join(app, "academico");

const features = [
  "docentes",
  "materias",
  "cadetes",
  "horarios",
  "evaluacion-docente",
];

function filesIn(directory) {
  if (!fs.existsSync(directory)) return [];

  const result = [];

  for (const entry of fs.readdirSync(directory, {
    withFileTypes: true,
  })) {
    const file = path.join(directory, entry.name);

    if (entry.isSymbolicLink()) continue;

    if (entry.isDirectory()) {
      result.push(...filesIn(file));
    } else if (
      entry.isFile() &&
      entry.name.endsWith(".ts") &&
      !entry.name.endsWith(".spec.ts") &&
      !entry.name.endsWith(".d.ts")
    ) {
      result.push(file);
    }
  }

  return result.sort();
}

function sourceFile(file, source) {
  return ts.createSourceFile(
    file,
    source,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TS
  );
}

function visit(node, callback) {
  callback(node);
  ts.forEachChild(node, child => visit(child, callback));
}

function checkedFeature(source, file, feature) {
  const ast = sourceFile(file, source);
  const violations = [];

  const relative = path.relative(
    path.join(academic, feature),
    file
  ).replaceAll("\\", "/");

  const dataAccess = relative.startsWith("data-access/");

  function checkImport(specifier, node) {
    if (
      !dataAccess &&
      specifier === "@angular/common/http"
    ) {
      const clause = node.importClause;

      const bindings = clause?.namedBindings;

      const errorTypeOnly =
        !clause?.name &&
        bindings &&
        ts.isNamedImports(bindings) &&
        bindings.elements.every(item =>
          (item.propertyName ?? item.name).text ===
            "HttpErrorResponse"
        );

      if (!errorTypeOnly) {
        violations.push("HTTP_FUERA_DE_DATA_ACCESS");
      }
    }

    if (
      !dataAccess &&
      (specifier === "axios" || specifier.startsWith("axios/"))
    ) {
      violations.push("TRANSPORTE_HTTP_FUERA_DE_DATA_ACCESS");
    }

    if (specifier.startsWith(".")) {
      const resolved = path.resolve(
        path.dirname(file),
        specifier
      );

      for (const other of features) {
        if (other === feature) continue;

        const target = path.join(academic, other);

        if (
          resolved === target ||
          resolved.startsWith(target + path.sep)
        ) {
          const publicApi = path.join(target, "public-api");

          if (
            resolved !== publicApi &&
            resolved !== publicApi + ".ts"
          ) {
            violations.push(
              "DEPENDENCIA_INTERMODULAR_INTERNA:" + other
            );
          }
        }
      }
    }
  }

  visit(ast, node => {
    if (
      (ts.isImportDeclaration(node) ||
       ts.isExportDeclaration(node)) &&
      node.moduleSpecifier &&
      ts.isStringLiteral(node.moduleSpecifier)
    ) {
      checkImport(node.moduleSpecifier.text, node);
    }

    if (ts.isCallExpression(node)) {
      const callee = node.expression;

      if (
        (callee.kind === ts.SyntaxKind.ImportKeyword ||
         (ts.isIdentifier(callee) && callee.text === "require")) &&
        node.arguments.length === 1 &&
        ts.isStringLiteral(node.arguments[0])
      ) {
        checkImport(node.arguments[0].text, node);
      }

      if (!dataAccess) {
        if (
          ts.isIdentifier(callee) &&
          callee.text === "fetch"
        ) {
          violations.push("FETCH_FUERA_DE_DATA_ACCESS");
        }

        if (
          ts.isPropertyAccessExpression(callee) &&
          callee.name.text === "fetch"
        ) {
          violations.push("FETCH_FUERA_DE_DATA_ACCESS");
        }
      }
    }

    if (
      !dataAccess &&
      ts.isNewExpression(node) &&
      ts.isIdentifier(node.expression) &&
      node.expression.text === "XMLHttpRequest"
    ) {
      violations.push("XHR_FUERA_DE_DATA_ACCESS");
    }
  });

  return [...new Set(violations)];
}

function selfTest() {
  const base = path.join(
    academic,
    "docentes",
    "presentation",
    "page.ts"
  );

  const examples = [
    {
      source: "export class Page {}",
      file: base,
      rejected: false,
    },
    {
      source:
        'import { HttpClient } from "@angular/common/http";',
      file: base,
      rejected: true,
    },
    {
      source:
        'import { HttpErrorResponse } from "@angular/common/http";',
      file: base,
      rejected: false,
    },
    {
      source: 'fetch("/api/academico/docentes");',
      file: base,
      rejected: true,
    },
    {
      source:
        'import { HttpClient } from "@angular/common/http";',
      file: path.join(
        academic, "docentes", "data-access", "service.ts"
      ),
      rejected: false,
    },
    {
      source:
        'import { MateriasService } from "../../materias/data-access/service";',
      file: base,
      rejected: true,
    },
    {
      source:
        'import { Materias } from "../../materias/public-api";',
      file: base,
      rejected: false,
    },
  ];

  examples.forEach((example, index) => {
    const rejected = checkedFeature(
      example.source,
      example.file,
      "docentes"
    ).length > 0;

    if (rejected !== example.rejected) {
      throw new Error(
        "AUTOPRUEBA_ARQUITECTURA_ANGULAR_" + (index + 1)
      );
    }
  });

  console.log(
    "AUTOPRUEBAS_VERIFICADOR_ANGULAR=" + examples.length
  );
}

function hasLazyFeature(feature) {
  const target = path.join(academic, feature);
  const routes = filesIn(app).filter(file =>
    file.endsWith(".routes.ts")
  );

  return routes.some(file => {
    const ast = sourceFile(
      file,
      fs.readFileSync(file, "utf8")
    );

    let found = false;

    visit(ast, node => {
      if (
        ts.isPropertyAssignment(node) &&
        node.name &&
        (
          ts.isIdentifier(node.name) ||
          ts.isStringLiteral(node.name)
        ) &&
        node.name.text === "loadChildren"
      ) {
        visit(node.initializer, inner => {
          if (
            ts.isCallExpression(inner) &&
            inner.expression.kind ===
              ts.SyntaxKind.ImportKeyword &&
            inner.arguments.length === 1 &&
            ts.isStringLiteral(inner.arguments[0])
          ) {
            const resolved = path.resolve(
              path.dirname(file),
              inner.arguments[0].text
            );

            if (
              resolved.startsWith(target + path.sep) &&
              /\.routes(?:\.ts)?$/.test(resolved)
            ) {
              found = true;
            }
          }
        });
      }
    });

    return found;
  });
}

selfTest();

const pilot = process.argv.includes("--pilot");

const argument = process.argv.find(value =>
  value.startsWith("--require=")
);

const required = argument
  ? argument.slice("--require=".length).split(",")
  : ["docentes", "materias"];

if (
  !required.length ||
  required.some(feature => !features.includes(feature))
) {
  throw new Error("ALCANCE_MODULAR_INVALIDO");
}

let scanned = 0;
let violations = 0;
let missing = 0;

for (const feature of required) {
  const directory = path.join(academic, feature);
  const files = filesIn(directory);

  const services = filesIn(
    path.join(directory, "data-access")
  ).filter(file => file.endsWith(".service.ts"));

  const presentation = filesIn(
    path.join(directory, "presentation")
  );

  const lazy = hasLazyFeature(feature);

  const complete =
    files.length > 0 &&
    services.length > 0 &&
    presentation.length > 0 &&
    lazy;

  if (!complete) missing++;

  console.log(
    `FEATURE=${feature}|ARCHIVOS=${files.length}` +
    `|SERVICIOS=${services.length}` +
    `|LAZY_LOAD_CHILDREN=${lazy}` +
    `|ESTRUCTURA=${complete ? "PRESENTE" : "INCOMPLETA"}`
  );

  for (const file of files) {
    scanned++;

    const problems = checkedFeature(
      fs.readFileSync(file, "utf8"),
      file,
      feature
    );

    for (const problem of problems) {
      violations++;

      console.log(
        `INFRACCION=${path.relative(root, file)}|${problem}`
      );
    }
  }
}

let legacyHttp = 0;

const legacyFiles = filesIn(
  path.join(academic, "presentation")
);

for (const file of legacyFiles) {
  const ast = sourceFile(
    file,
    fs.readFileSync(file, "utf8")
  );

  let directHttp = false;

  visit(ast, node => {
    if (
      ts.isImportDeclaration(node) &&
      ts.isStringLiteral(node.moduleSpecifier) &&
      node.moduleSpecifier.text === "@angular/common/http"
    ) {
      const bindings = node.importClause?.namedBindings;

      if (
        bindings &&
        ts.isNamedImports(bindings) &&
        bindings.elements.some(item =>
          (item.propertyName ?? item.name).text === "HttpClient"
        )
      ) {
        directHttp = true;
      }
    }
  });

  if (directHttp) legacyHttp++;
}

console.log("LEGADO_ACADEMICO_HTTP_DIRECTO=" + legacyHttp);
console.log("ARCHIVOS_MODULARES_VERIFICADOS=" + scanned);
console.log("INFRACCIONES_FRONTEND=" + violations);
console.log("MODULOS_INCOMPLETOS_FRONTEND=" + missing);

if (violations > 0) {
  process.exit(1);
}

if (missing > 0 || scanned === 0) {
  console.log("CONFORMIDAD_ARQUITECTURA_FRONTEND=PENDIENTE");
  process.exit(pilot ? 0 : 2);
}

console.log("CONTROLES_ESTATICOS_FRONTEND=APROBADOS");
