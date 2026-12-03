/**
 * SIGA C79-07-02B-13B: prevalidacion homologada con contrato PHP de XLSX FICTICIOS en navegador.
 * Solo lectura local; no fetch, HttpClient, almacenamiento ni transmision de filas.
 * NO sustituye AspiranteXlsxPreflightInspector ni AspiranteExcelInspector (Laravel).
 * Contrato acotado: XLSX OOXML ordinario, un solo sheet, hojas de texto;
 * casos no soportados se rechazan sin aceptar falsos positivos.
 */

export const COLUMNAS_ASPIRANTES: readonly string[] = [
  "Folio", "Nombre(s)", "Primer Apellido", "Segundo Apellido", "CURP",
  "RFC con homoclave", "Teléfono Local", "Celular", "Correo", "Alterno",
];

export interface ObservacionLocal {
  readonly fila: number;
  readonly campo: string;
  readonly codigo: string;
}

export interface ResultadoXlsxLocal {
  readonly estructuraCorrecta: boolean;
  readonly integro: boolean;
  readonly filasRevisadas: number;
  readonly observaciones: readonly ObservacionLocal[];
  readonly observacionesOmitidas: number;
  readonly mensaje: string;
}

const NS_SHEET = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
const NS_REL = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const NS_PKG = "http://schemas.openxmlformats.org/package/2006/relationships";
const MAX_ARCHIVO = 5 * 1024 * 1024;
const MAX_XML = 8 * 1024 * 1024;
const MAX_ENTRADAS_ZIP = 250;
const MAX_FILAS = 1000;
const MAX_FILAS_FISICAS = 2000;
const MAX_OBSERVACIONES = 100;

class ArchivoInvalido extends Error { }

/** C79-13B: excepciones de clasificacion, no incluyen contenido de celdas. */
class ColumnasInvalidas extends ArchivoInvalido { }
class CeldaNoTextual extends ArchivoInvalido {
  constructor(readonly fila: number, readonly campo: string) {
    super("Se encontro una celda que no es texto en la plantilla.");
  }
}

// PHP trim() por defecto elimina estos caracteres, no todos los espacios Unicode.
function recortarComoPhp(valor: string): string {
  return valor.replace(/^[ \n\r\t\v\0]+|[ \n\r\t\v\0]+$/g, "");
}

// PHP strtoupper() sin extensiones de locale convierte letras ASCII.
function mayusculasComoPhp(valor: string): string {
  return valor.replace(/[a-z]/g, (letra) => letra.toUpperCase());
}

function errorArchivo(mensaje: string): never {
  throw new ArchivoInvalido(mensaje);
}

function leerXml(texto: string): Document {
  const documento = new DOMParser().parseFromString(texto, "application/xml");
  if (documento.getElementsByTagName("parsererror").length > 0) {
    return errorArchivo("El archivo contiene XML no válido.");
  }
  return documento;
}

function descendientes(nodo: Document | Element, nombre: string, ns = NS_SHEET): Element[] {
  return Array.from(nodo.getElementsByTagNameNS(ns, nombre));
}

function hijo(nodo: Element, nombre: string): Element | null {
  for (const item of Array.from(nodo.children)) {
    if (item.localName === nombre && item.namespaceURI === NS_SHEET) return item;
  }
  return null;
}

function crc32(data: Uint8Array): number {
  let crc = 0xffffffff;
  for (const b of data) {
    crc ^= b;
    for (let j = 0; j < 8; j++) {
      crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

interface EntradaZip {
  readonly nombre: string;
  readonly metodo: number;
  readonly comprimido: number;
  readonly original: number;
  readonly crc: number;
  readonly offset: number;
}

/** Lee exclusivamente las partes XML necesarias, nunca extrae archivos en disco. */
class LectorZip {
  private readonly bytes: Uint8Array;
  private readonly view: DataView;
  private readonly entradas = new Map<string, EntradaZip>();

  constructor(buffer: ArrayBuffer) {
    this.bytes = new Uint8Array(buffer);
    this.view = new DataView(buffer);
    this.indexar();
  }

  existe(nombre: string): boolean { return this.entradas.has(nombre); }

  private u16(p: number): number {
    if (p < 0 || p + 2 > this.bytes.length) return errorArchivo("Archivo ZIP incompleto.");
    return this.view.getUint16(p, true);
  }

  private u32(p: number): number {
    if (p < 0 || p + 4 > this.bytes.length) return errorArchivo("Archivo ZIP incompleto.");
    return this.view.getUint32(p, true);
  }

  private indexar(): void {
    // Fin de directorio ZIP; no admite ZIP multidisco, ZIP64 ni cifrado.
    let pos = -1;
    const desde = Math.max(0, this.bytes.length - 65557);
    for (let i = this.bytes.length - 22; i >= desde; i--) {
      if (this.u32(i) === 0x06054b50 && i + 22 + this.u16(i + 20) === this.bytes.length) {
        pos = i;
        break;
      }
    }
    if (pos < 0) errorArchivo("No se reconoce como Excel XLSX válido.");
    const cantidad = this.u16(pos + 10);
    const tamanoDir = this.u32(pos + 12);
    const comienzoDir = this.u32(pos + 16);
    if (this.u16(pos + 4) !== 0 || this.u16(pos + 6) !== 0 ||
      cantidad !== this.u16(pos + 8) || cantidad > MAX_ENTRADAS_ZIP ||
      cantidad === 0xffff || comienzoDir === 0xffffffff || tamanoDir === 0xffffffff ||
      comienzoDir + tamanoDir > pos) {
      errorArchivo("El XLSX utiliza una estructura ZIP no admitida.");
    }
    let p = comienzoDir;
    for (let i = 0; i < cantidad; i++) {
      if (this.u32(p) !== 0x02014b50) errorArchivo("Directorio ZIP incorrecto.");
      const banderas = this.u16(p + 8);
      const metodo = this.u16(p + 10);
      const crc = this.u32(p + 16);
      const comprimido = this.u32(p + 20);
      const original = this.u32(p + 24);
      const largoNombre = this.u16(p + 28);
      const extra = this.u16(p + 30);
      const comentario = this.u16(p + 32);
      const offset = this.u32(p + 42);
      const fin = p + 46 + largoNombre + extra + comentario;
      if (fin > comienzoDir + tamanoDir || (banderas & 1) !== 0 ||
        (metodo !== 0 && metodo !== 8) || original > MAX_XML ||
        comprimido > MAX_ARCHIVO || original === 0xffffffff || comprimido === 0xffffffff ||
        offset === 0xffffffff) {
        errorArchivo("El XLSX incluye una parte comprimida no admitida.");
      }
      const nombre = new TextDecoder("utf-8", { fatal: true })
        .decode(this.bytes.subarray(p + 46, p + 46 + largoNombre));
      if (nombre.startsWith("/") || nombre.includes("\\") ||
        nombre.split("/").some((seccion) => seccion === "..") ||
        this.entradas.has(nombre)) {
        errorArchivo("El XLSX contiene rutas internas no admitidas.");
      }
      this.entradas.set(nombre, { nombre, metodo, comprimido, original, crc, offset });
      p = fin;
    }
    if (p !== comienzoDir + tamanoDir) errorArchivo("Directorio ZIP incompleto.");
  }

  async texto(nombre: string): Promise<string> {
    const e = this.entradas.get(nombre);
    if (!e) errorArchivo("Falta una parte necesaria del archivo Excel.");
    const p = e.offset;
    if (this.u32(p) !== 0x04034b50) errorArchivo("Cabecera ZIP no válida.");
    const inicio = p + 30 + this.u16(p + 26) + this.u16(p + 28);
    if (inicio + e.comprimido > this.bytes.length) errorArchivo("Parte ZIP truncada.");
    const comprimidos = this.bytes.subarray(inicio, inicio + e.comprimido);
    let descomprimidos: Uint8Array;
    if (e.metodo === 0) {
      descomprimidos = comprimidos;
    } else {
      if (typeof DecompressionStream === "undefined") {
        errorArchivo("Este navegador no permite leer archivos XLSX comprimidos.");
      }
      try {
        const flujo = new Blob([new Uint8Array(comprimidos)])
          .stream().pipeThrough(new DecompressionStream("deflate-raw"));
        descomprimidos = new Uint8Array(await new Response(flujo).arrayBuffer());
      } catch {
        return errorArchivo("No fue posible descomprimir el Excel.");
      }
    }
    if (descomprimidos.length !== e.original || descomprimidos.length > MAX_XML ||
      crc32(descomprimidos) !== e.crc) {
      errorArchivo("Una parte del Excel no supera la verificación de integridad.");
    }
    try {
      return new TextDecoder("utf-8", { fatal: true }).decode(descomprimidos);
    } catch {
      return errorArchivo("El Excel contiene texto XML no válido.");
    }
  }
}

function objetivoHoja(objetivo: string): string {
  if (objetivo.startsWith("/") && objetivo.startsWith("/xl/")) {
    return objetivo.substring(1);
  }
  if (objetivo.startsWith("/") || objetivo.includes("\\")) {
    errorArchivo("La ubicación de la hoja no es válida.");
  }
  const partes = ["xl"];
  for (const paso of objetivo.split("/")) {
    if (paso === "." || paso === "") continue;
    if (paso === "..") {
      if (partes.length <= 1) errorArchivo("Ruta de hoja fuera de xl.");
      partes.pop();
    } else {
      partes.push(paso);
    }
  }
  return partes.join("/");
}

function textoCelda(
  celda: Element, compartidos: readonly string[], fila: number, columna: number,
): string | null {
  if (hijo(celda, "f")) errorArchivo("El Excel contiene fórmulas; no se permiten.");
  const tipo = celda.getAttribute("t") ?? "n";
  const v = hijo(celda, "v")?.textContent ?? "";
  if (tipo === "inlineStr") {
    const is = hijo(celda, "is");
    return is ? descendientes(is, "t").map((x) => x.textContent ?? "").join("") : "";
  }
  if (tipo === "s") {
    const n = Number(v);
    if (!Number.isSafeInteger(n) || n < 0 || n >= compartidos.length) {
      errorArchivo("Índice de texto compartido no válido.");
    }
    return compartidos[n];
  }
  if (tipo === "str") return v;
  if (tipo === "n" && v === "" && celda.children.length === 0) return "";
  if (tipo === "n" && v === "" && !hijo(celda, "is")) return "";
  // Laravel 08R conserva VALOR_NO_TEXTO solo en datos de las columnas A-J.
  // En encabezados y fuera de plantilla devuelve LECTURA_XLSX_INVALIDA.
  if (fila >= 2 && columna >= 0 && columna < COLUMNAS_ASPIRANTES.length) {
    throw new CeldaNoTextual(fila, COLUMNAS_ASPIRANTES[columna]);
  }
  errorArchivo("El Excel contiene celdas que no son texto.");
}

function indiceColumna(ref: string): number {
  const match = /^([A-Z]{1,3})([1-9][0-9]*)$/.exec(ref);
  if (!match) return errorArchivo("Referencia de celda no válida.");
  let columna = 0;
  for (const char of match[1]) columna = columna * 26 + (char.charCodeAt(0) - 64);
  return columna - 1;
}

/**
 * Realiza lectura de estructura y validación básica del contrato Excel.
 * Nunca expone valores de celdas en el resultado: únicamente fila, campo y código.
 */
export async function inspeccionarExcelLocal(archivo: File): Promise<ResultadoXlsxLocal> {
  let filasRevisadas = 0;
  const observaciones: ObservacionLocal[] = [];
  let omitidas = 0;
  let estructuraCorrecta = false;
  const agregar = (fila: number, campo: string, codigo: string): void => {
    if (observaciones.length < MAX_OBSERVACIONES) observaciones.push({ fila, campo, codigo });
    else omitidas++;
  };

  try {
    if (!/\.xlsx$/i.test(archivo.name) || archivo.size <= 0 || archivo.size > MAX_ARCHIVO) {
      errorArchivo("Selecciona un .xlsx ficticio de hasta 5 MiB.");
    }
    const zip = new LectorZip(await archivo.arrayBuffer());
    if (!zip.existe("[Content_Types].xml") || !zip.existe("xl/workbook.xml") ||
      !zip.existe("xl/_rels/workbook.xml.rels")) {
      errorArchivo("El archivo no tiene la estructura XLSX requerida.");
    }
    // Se analiza también [Content_Types] para descartar archivos ZIP arbitrarios.
    leerXml(await zip.texto("[Content_Types].xml"));
    const workbook = leerXml(await zip.texto("xl/workbook.xml"));
    const hojas = descendientes(workbook, "sheet");
    if (hojas.length !== 1) errorArchivo("El XLSX debe contener exactamente una hoja, incluso si está oculta.");
    const id = hojas[0].getAttributeNS(NS_REL, "id") ?? hojas[0].getAttribute("r:id");
    if (!id) errorArchivo("No se localizó la referencia de la hoja.");
    const relaciones = leerXml(await zip.texto("xl/_rels/workbook.xml.rels"));
    const relacion = descendientes(relaciones, "Relationship", NS_PKG)
      .find((r) => r.getAttribute("Id") === id);
    if (!relacion || relacion.getAttribute("TargetMode") === "External" ||
      !relacion.getAttribute("Type")?.endsWith("/worksheet")) {
      errorArchivo("Referencia de hoja no admitida.");
    }
    const target = relacion.getAttribute("Target");
    if (!target) errorArchivo("El Excel no especifica hoja de datos.");
    const documento = leerXml(await zip.texto(objetivoHoja(target)));
    const compartidos: string[] = [];
    if (zip.existe("xl/sharedStrings.xml")) {
      const xml = leerXml(await zip.texto("xl/sharedStrings.xml"));
      for (const item of descendientes(xml, "si")) {
        compartidos.push(descendientes(item, "t").map((x) => x.textContent ?? "").join(""));
      }
    }
    const renglones = descendientes(documento, "row");
    if (renglones.length > MAX_FILAS_FISICAS + 1) errorArchivo("El ejemplo supera el límite local de 2000 filas.");
    // Preflight como Laravel: las formulas y los tipos nativos se comprueban
    // sobre toda la hoja ANTES de evaluar los datos, sus duplicados o encabezados.
    for (const renglon of renglones) {
      const numero = Number(renglon.getAttribute("r"));
      for (const celda of Array.from(renglon.children).filter(
        (x) => x.localName === "c" && x.namespaceURI === NS_SHEET,
      )) {
        const columna = indiceColumna(celda.getAttribute("r") ?? "");
        textoCelda(celda, compartidos, numero, columna);
      }
    }
    let encabezados: string[] | null = null;
    let filaPrevia = 0;
    const vistos: Record<string, Set<string>> = {
      "Folio": new Set<string>(), "CURP": new Set<string>(), "RFC con homoclave": new Set<string>(),
    };
    for (const renglon of renglones) {
      const numero = Number(renglon.getAttribute("r"));
      if (!Number.isSafeInteger(numero) || numero <= filaPrevia || numero > 1048576) {
        errorArchivo("La numeración física de filas es inválida.");
      }
      filaPrevia = numero;
      const celdas = new Map<number, string>();
      for (const c of Array.from(renglon.children).filter((x) => x.localName === "c" && x.namespaceURI === NS_SHEET)) {
        const ref = c.getAttribute("r") ?? "";
        const columna = indiceColumna(ref);
        const parteFila = Number(ref.replace(/^[A-Z]+/, ""));
        if (parteFila !== numero || columna < 0 || columna >= 16384 || celdas.has(columna)) {
          errorArchivo("El Excel contiene referencias de celdas inconsistentes.");
        }
        // Las formulas y tipos numéricos se rechazan incluso fuera de la plantilla.
        const texto = textoCelda(c, compartidos, numero, columna);
        celdas.set(columna, texto ?? "");
      }
      if (numero === 1) {
        encabezados = COLUMNAS_ASPIRANTES.map((_, idx) => recortarComoPhp(celdas.get(idx) ?? ""));
        if (encabezados.some((h, idx) => h !== COLUMNAS_ASPIRANTES[idx]) ||
          Array.from(celdas.entries()).some(([col, valor]) => col >= 10 && recortarComoPhp(valor) !== "")) {
          throw new ColumnasInvalidas("Los diez encabezados no coinciden con la plantilla de Reclutamiento.");
        }
        continue;
      }
      if (numero < 2) errorArchivo("Fila de encabezados no válida.");
      if (Array.from(celdas.values()).every((valor) => recortarComoPhp(valor) === "")) continue;
      if (!encabezados) errorArchivo("Falta la fila de diez encabezados.");
      // El lector Laravel rechaza datos fuera de las diez columnas como
      // LECTURA_XLSX_INVALIDA, no como una incidencia COLUMNA_EXTRA.
      if (Array.from(celdas.entries()).some(
        ([col, valor]) => col >= COLUMNAS_ASPIRANTES.length && recortarComoPhp(valor) !== "",
      )) {
        errorArchivo("Los datos XLSX exceden las columnas declaradas.");
      }
      filasRevisadas++;
      if (filasRevisadas > MAX_FILAS) errorArchivo("El ejemplo supera 1000 filas útiles.");
      const valores = COLUMNAS_ASPIRANTES.map((campo, idx) => {
        const original = celdas.get(idx) ?? "";
        const limpio = recortarComoPhp(original);
        if (limpio === "") agregar(numero, campo, "OBLIGATORIO");
        return { original, limpio };
      });
      const folio = valores[0];
      if (folio.limpio !== "") {
        if (folio.limpio !== folio.original || !/^[A-Z0-9]+$/.test(folio.limpio)) {
          agregar(numero, "Folio", "FOLIO_INVALIDO");
        } else if (vistos["Folio"].has(folio.limpio)) {
          agregar(numero, "Folio", "DUPLICADO_EXCEL");
        } else {
          vistos["Folio"].add(folio.limpio);
        }
      }
      for (const [col, longitud] of [[4, 18], [5, 13]] as const) {
        const campo = COLUMNAS_ASPIRANTES[col];
        const identificador = valores[col].limpio;
        if (identificador === "") continue;
        if (new TextEncoder().encode(mayusculasComoPhp(identificador)).length !== longitud) {
          agregar(numero, campo, "LONGITUD_INVALIDA");
        } else if (vistos[campo].has(mayusculasComoPhp(identificador))) {
          agregar(numero, campo, "DUPLICADO_EXCEL");
        } else {
          vistos[campo].add(mayusculasComoPhp(identificador));
        }
      }
    }
    if (!encabezados) errorArchivo("No se encontró la fila de encabezados.");
    if (filasRevisadas === 0) agregar(0, "Excel", "SIN_FILAS");
    estructuraCorrecta = true;
    return {
      estructuraCorrecta, integro: observaciones.length === 0 && omitidas === 0,
      filasRevisadas, observaciones, observacionesOmitidas: omitidas,
      mensaje: observaciones.length === 0 ?
        "Sin observaciones en los controles locales aplicados." :
        "Se encontraron observaciones; no se considera entrega aceptada.",
    };
  } catch (e) {
    const mensaje = e instanceof ArchivoInvalido ? e.message :
      "No fue posible revisar este formato XLSX de manera segura.";
    const observacion: ObservacionLocal = e instanceof CeldaNoTextual ?
      { fila: e.fila, campo: e.campo, codigo: "VALOR_NO_TEXTO" } :
      e instanceof ColumnasInvalidas ?
        { fila: 0, campo: "Excel", codigo: "COLUMNAS_EXCEL_INVALIDAS" } :
        { fila: 0, campo: "Excel", codigo: "LECTURA_XLSX_INVALIDA" };
    return {
      estructuraCorrecta: false, integro: false, filasRevisadas: 0,
      observaciones: [observacion],
      observacionesOmitidas: 0, mensaje,
    };
  }
}
