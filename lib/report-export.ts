import { buildDaily, buildHourly, buildSummary, buildTopMenu, paidOrdersBetween } from "./reports";
import type { Database } from "./types";

export interface ReportExportData {
  restaurant: { name: string; address: string; phone: string };
  periode: { from: string; to: string };
  summary: ReturnType<typeof buildSummary>;
  daily: ReturnType<typeof buildDaily>;
  hourly: ReturnType<typeof buildHourly>;
  top_menu: ReturnType<typeof buildTopMenu>;
  orders: {
    nomor: string;
    waktu: string;
    meja: string;
    metode: string;
    total: number;
  }[];
}

export function buildReportExport(db: Database, from: string, to: string): ReportExportData {
  const paid = paidOrdersBetween(db, from, to)
    .slice()
    .sort((a, b) => (a.paidAt ?? "").localeCompare(b.paidAt ?? ""));

  return {
    restaurant: {
      name: db.restaurant.name,
      address: db.restaurant.address,
      phone: db.restaurant.phone,
    },
    periode: { from, to },
    summary: buildSummary(db, from, to),
    daily: buildDaily(db, from, to),
    hourly: buildHourly(db, from, to),
    top_menu: buildTopMenu(db, from, to, 10),
    orders: paid.map((order) => ({
      nomor: order.number,
      waktu: formatDateTimeId(order.paidAt ?? order.createdAt),
      meja: order.tableNumber,
      metode: order.payment.method === "QRIS" ? "QRIS" : "Tunai",
      total: order.total,
    })),
  };
}

function formatDateTimeId(iso: string): string {
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

function formatRupiah(value: number): string {
  return `Rp ${new Intl.NumberFormat("id-ID").format(Math.round(value))}`;
}

function formatNumber(value: number): string {
  return new Intl.NumberFormat("id-ID").format(Math.round(value));
}

function formatDateKey(value: string): string {
  return /^\d{8}$/.test(value)
    ? `${value.slice(0, 4)}-${value.slice(4, 6)}-${value.slice(6, 8)}`
    : value;
}

/* ------------------------------------------------------------------ */
/* Excel (.xlsx)                                                       */
/* ------------------------------------------------------------------ */

function xmlEscape(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buffer: Buffer): number {
  let crc = 0xffffffff;
  for (let i = 0; i < buffer.length; i += 1) {
    crc = CRC_TABLE[(crc ^ buffer[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

interface ZipEntry {
  name: string;
  data: Buffer;
}

/** ZIP writer sederhana (store / tanpa kompresi) untuk menghasilkan file .xlsx. */
function createZip(entries: ZipEntry[]): Buffer {
  const localParts: Buffer[] = [];
  const centralParts: Buffer[] = [];
  let offset = 0;

  for (const entry of entries) {
    const name = Buffer.from(entry.name, "utf8");
    const crc = crc32(entry.data);
    const size = entry.data.length;

    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0x0800, 6);
    local.writeUInt16LE(0, 8);
    local.writeUInt16LE(0, 10);
    local.writeUInt16LE(0x21, 12);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(size, 18);
    local.writeUInt32LE(size, 22);
    local.writeUInt16LE(name.length, 26);
    local.writeUInt16LE(0, 28);
    localParts.push(local, name, entry.data);

    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(0x0800, 8);
    central.writeUInt16LE(0, 10);
    central.writeUInt16LE(0, 12);
    central.writeUInt16LE(0x21, 14);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(size, 20);
    central.writeUInt32LE(size, 24);
    central.writeUInt16LE(name.length, 28);
    central.writeUInt16LE(0, 30);
    central.writeUInt16LE(0, 32);
    central.writeUInt16LE(0, 34);
    central.writeUInt16LE(0, 36);
    central.writeUInt32LE(0, 38);
    central.writeUInt32LE(offset, 42);
    centralParts.push(central, name);

    offset += local.length + name.length + size;
  }

  const centralBuf = Buffer.concat(centralParts);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(centralBuf.length, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  return Buffer.concat([...localParts, centralBuf, eocd]);
}

const XLSX_CONTENT_TYPES = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
  <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
</Types>`;

const XLSX_ROOT_RELS = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`;

const XLSX_WORKBOOK = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets>
    <sheet name="Laporan" sheetId="1" r:id="rId1"/>
  </sheets>
</workbook>`;

const XLSX_WORKBOOK_RELS = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`;

const XLSX_STYLES = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <numFmts count="1">
    <numFmt numFmtId="164" formatCode="&quot;Rp&quot;\\ #,##0"/>
  </numFmts>
  <fonts count="3">
    <font><sz val="11"/><name val="Calibri"/></font>
    <font><b/><sz val="11"/><name val="Calibri"/></font>
    <font><b/><sz val="16"/><color rgb="FF1F2937"/><name val="Calibri"/></font>
  </fonts>
  <fills count="3">
    <fill><patternFill patternType="none"/></fill>
    <fill><patternFill patternType="gray125"/></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFFDE7CE"/><bgColor indexed="64"/></patternFill></fill>
  </fills>
  <borders count="2">
    <border><left/><right/><top/><bottom/><diagonal/></border>
    <border>
      <left style="thin"><color rgb="FFE5E7EB"/></left>
      <right style="thin"><color rgb="FFE5E7EB"/></right>
      <top style="thin"><color rgb="FFE5E7EB"/></top>
      <bottom style="thin"><color rgb="FFE5E7EB"/></bottom>
      <diagonal/>
    </border>
  </borders>
  <cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
  <cellXfs count="6">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
    <xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/>
    <xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1"/>
    <xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1"/>
    <xf numFmtId="164" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1"/>
    <xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1"/>
  </cellXfs>
</styleSheet>`;

const STYLE = {
  default: 0,
  bold: 1,
  title: 2,
  header: 3,
  money: 4,
  text: 5,
};

interface CellSpec {
  value: string | number;
  style?: number;
}

function columnLetter(index: number): string {
  let result = "";
  let value = index;
  while (value > 0) {
    const remainder = (value - 1) % 26;
    result = String.fromCharCode(65 + remainder) + result;
    value = Math.floor((value - 1) / 26);
  }
  return result;
}

function buildSheetXml(data: ReportExportData): string {
  const rows: string[] = [];
  let rowNumber = 0;

  function addRow(cells: (CellSpec | null)[]) {
    rowNumber += 1;
    const cellsXml = cells
      .map((cell, index) => {
        if (!cell) return "";
        const ref = `${columnLetter(index + 1)}${rowNumber}`;
        if (typeof cell.value === "number") {
          return `<c r="${ref}" s="${cell.style ?? STYLE.default}"><v>${cell.value}</v></c>`;
        }
        return `<c r="${ref}" s="${cell.style ?? STYLE.default}" t="inlineStr"><is><t xml:space="preserve">${xmlEscape(
          cell.value,
        )}</t></is></c>`;
      })
      .join("");
    rows.push(`<row r="${rowNumber}">${cellsXml}</row>`);
  }

  addRow([{ value: `Laporan Penjualan — ${data.restaurant.name}`, style: STYLE.title }]);
  addRow([
    {
      value: `Periode ${data.periode.from} s/d ${data.periode.to} (Asia/Jakarta)`,
      style: STYLE.default,
    },
  ]);
  addRow([]);

  addRow([{ value: "RINGKASAN", style: STYLE.bold }]);
  addRow([
    { value: "Omzet", style: STYLE.bold },
    { value: data.summary.omzet, style: STYLE.money },
  ]);
  addRow([
    { value: "Pesanan Lunas", style: STYLE.bold },
    { value: data.summary.jumlah_pesanan, style: STYLE.text },
  ]);
  addRow([
    { value: "Rata-rata / Pesanan", style: STYLE.bold },
    { value: data.summary.rata_rata, style: STYLE.money },
  ]);
  addRow([
    { value: "QRIS", style: STYLE.bold },
    { value: data.summary.metode.QRIS.jumlah, style: STYLE.text },
    { value: data.summary.metode.QRIS.total, style: STYLE.money },
  ]);
  addRow([
    { value: "Tunai", style: STYLE.bold },
    { value: data.summary.metode.CASH.jumlah, style: STYLE.text },
    { value: data.summary.metode.CASH.total, style: STYLE.money },
  ]);
  addRow([]);

  addRow([{ value: "OMZET HARIAN", style: STYLE.bold }]);
  addRow([
    { value: "Tanggal", style: STYLE.header },
    { value: "Omzet", style: STYLE.header },
    { value: "Pesanan", style: STYLE.header },
  ]);
  if (data.daily.length === 0) {
    addRow([
      { value: "-", style: STYLE.text },
      { value: 0, style: STYLE.money },
      { value: 0, style: STYLE.text },
    ]);
  } else {
    for (const entry of data.daily) {
      addRow([
        { value: formatDateKey(entry.tanggal), style: STYLE.text },
        { value: entry.omzet, style: STYLE.money },
        { value: entry.pesanan, style: STYLE.text },
      ]);
    }
  }
  addRow([]);

  addRow([{ value: "JAM RAMAI", style: STYLE.bold }]);
  addRow([
    { value: "Jam", style: STYLE.header },
    { value: "Jumlah Pesanan", style: STYLE.header },
  ]);
  if (data.hourly.length === 0) {
    addRow([
      { value: "-", style: STYLE.text },
      { value: 0, style: STYLE.text },
    ]);
  } else {
    for (const entry of data.hourly) {
      addRow([
        { value: `${String(entry.jam).padStart(2, "0")}:00`, style: STYLE.text },
        { value: entry.jumlah_pesanan, style: STYLE.text },
      ]);
    }
  }
  addRow([]);

  addRow([{ value: "MENU TERLARIS", style: STYLE.bold }]);
  addRow([
    { value: "Menu", style: STYLE.header },
    { value: "Qty", style: STYLE.header },
    { value: "Omzet", style: STYLE.header },
  ]);
  if (data.top_menu.length === 0) {
    addRow([
      { value: "-", style: STYLE.text },
      { value: 0, style: STYLE.text },
      { value: 0, style: STYLE.money },
    ]);
  } else {
    for (const entry of data.top_menu) {
      addRow([
        { value: entry.name, style: STYLE.text },
        { value: entry.qty, style: STYLE.text },
        { value: entry.omzet, style: STYLE.money },
      ]);
    }
  }
  addRow([]);

  addRow([{ value: "RINCIAN PESANAN", style: STYLE.bold }]);
  addRow([
    { value: "No", style: STYLE.header },
    { value: "Nomor", style: STYLE.header },
    { value: "Waktu", style: STYLE.header },
    { value: "Meja", style: STYLE.header },
    { value: "Metode", style: STYLE.header },
    { value: "Total", style: STYLE.header },
  ]);
  if (data.orders.length === 0) {
    addRow([
      { value: "-", style: STYLE.text },
      { value: "", style: STYLE.text },
      { value: "", style: STYLE.text },
      { value: "", style: STYLE.text },
      { value: "", style: STYLE.text },
      { value: 0, style: STYLE.money },
    ]);
  } else {
    data.orders.forEach((order, index) => {
      addRow([
        { value: index + 1, style: STYLE.text },
        { value: order.nomor, style: STYLE.text },
        { value: order.waktu, style: STYLE.text },
        { value: order.meja, style: STYLE.text },
        { value: order.metode, style: STYLE.text },
        { value: order.total, style: STYLE.money },
      ]);
    });
  }

  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <cols>
    <col min="1" max="1" width="30" customWidth="1"/>
    <col min="2" max="2" width="18" customWidth="1"/>
    <col min="3" max="3" width="18" customWidth="1"/>
    <col min="4" max="4" width="18" customWidth="1"/>
    <col min="5" max="5" width="12" customWidth="1"/>
    <col min="6" max="6" width="16" customWidth="1"/>
  </cols>
  <sheetData>${rows.join("")}</sheetData>
</worksheet>`;
}

export function buildReportXlsx(data: ReportExportData): Buffer {
  const files: ZipEntry[] = [
    { name: "[Content_Types].xml", data: Buffer.from(XLSX_CONTENT_TYPES, "utf8") },
    { name: "_rels/.rels", data: Buffer.from(XLSX_ROOT_RELS, "utf8") },
    { name: "xl/workbook.xml", data: Buffer.from(XLSX_WORKBOOK, "utf8") },
    { name: "xl/_rels/workbook.xml.rels", data: Buffer.from(XLSX_WORKBOOK_RELS, "utf8") },
    { name: "xl/styles.xml", data: Buffer.from(XLSX_STYLES, "utf8") },
    { name: "xl/worksheets/sheet1.xml", data: Buffer.from(buildSheetXml(data), "utf8") },
  ];
  return createZip(files);
}

/* ------------------------------------------------------------------ */
/* PDF                                                                 */
/* ------------------------------------------------------------------ */

const PAGE_WIDTH = 595.28;
const PAGE_HEIGHT = 841.89;
const PAGE_MARGIN = 40;
const CONTENT_WIDTH = PAGE_WIDTH - PAGE_MARGIN * 2;
const PAGE_BOTTOM = 52;

type Rgb = [number, number, number];

function pdfSafe(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[–—−]/g, "-")
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/…/g, "...")
    .replace(/·/g, "-")
    .replace(/[^\x20-\x7e\xa0-\xff]/g, "");
}

function escapePdf(value: string): string {
  return pdfSafe(value)
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)")
    .replace(/\r/g, "")
    .replace(/\n/g, " ");
}

function num(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(2);
}

function pdfText(
  x: number,
  y: number,
  value: string,
  font: "F1" | "F2",
  size: number,
  color: Rgb = [0.1, 0.1, 0.1],
): string {
  return `${num(color[0])} ${num(color[1])} ${num(color[2])} rg BT /${font} ${num(
    size,
  )} Tf 1 0 0 1 ${num(x)} ${num(y)} Tm (${escapePdf(value)}) Tj ET`;
}

function pdfTextRight(
  right: number,
  y: number,
  value: string,
  font: "F1" | "F2",
  size: number,
  color: Rgb = [0.1, 0.1, 0.1],
): string {
  const width = estimateWidth(value, size, font === "F2");
  return pdfText(right - width, y, value, font, size, color);
}

function estimateWidth(value: string, size: number, bold = false): number {
  return pdfSafe(value).length * size * (bold ? 0.56 : 0.52);
}

function pdfLine(x1: number, y1: number, x2: number, y2: number, width: number, color: Rgb): string {
  return `${num(color[0])} ${num(color[1])} ${num(color[2])} RG ${num(width)} w ${num(
    x1,
  )} ${num(y1)} m ${num(x2)} ${num(y2)} l S`;
}

function pdfFill(x: number, y: number, width: number, height: number, color: Rgb): string {
  return `${num(color[0])} ${num(color[1])} ${num(color[2])} rg ${num(x)} ${num(y)} ${num(
    width,
  )} ${num(height)} re f`;
}

interface PdfColumn {
  label: string;
  width: number;
  align?: "left" | "right";
}

class PdfReport {
  private pages: string[][] = [];
  private current: string[] = [];
  private y = PAGE_HEIGHT - PAGE_MARGIN;
  private pageNumber = 0;

  constructor(private readonly headerTitle: string) {
    this.newPage();
  }

  private newPage() {
    this.current = [];
    this.pages.push(this.current);
    this.pageNumber += 1;
    this.y = PAGE_HEIGHT - PAGE_MARGIN;

    this.current.push(
      pdfText(
        PAGE_MARGIN,
        PAGE_HEIGHT - 30,
        this.headerTitle,
        "F2",
        8.5,
        [0.45, 0.45, 0.45],
      ),
    );
    this.current.push(
      pdfLine(
        PAGE_MARGIN,
        PAGE_HEIGHT - 36,
        PAGE_WIDTH - PAGE_MARGIN,
        PAGE_HEIGHT - 36,
        0.6,
        [0.82, 0.82, 0.82],
      ),
    );
    this.y = PAGE_HEIGHT - 58;
  }

  private ensure(height: number) {
    if (this.y - height < PAGE_BOTTOM) this.newPage();
  }

  title(text: string, subtitle?: string) {
    this.ensure(56);
    this.current.push(pdfText(PAGE_MARGIN, this.y, text, "F2", 18));
    this.y -= 20;
    if (subtitle) {
      this.current.push(pdfText(PAGE_MARGIN, this.y, subtitle, "F1", 10, [0.35, 0.35, 0.35]));
      this.y -= 14;
    }
    this.current.push(
      pdfLine(PAGE_MARGIN, this.y, PAGE_WIDTH - PAGE_MARGIN, this.y, 1.2, [0.85, 0.8, 0.74]),
    );
    this.y -= 16;
  }

  heading(text: string) {
    this.ensure(34);
    this.y -= 4;
    this.current.push(pdfText(PAGE_MARGIN, this.y, text, "F2", 12.5));
    this.y -= 7;
    this.current.push(
      pdfLine(PAGE_MARGIN, this.y, PAGE_WIDTH - PAGE_MARGIN, this.y, 0.8, [0.88, 0.85, 0.82]),
    );
    this.y -= 12;
  }

  paragraph(text: string, size = 10, color: Rgb = [0.35, 0.35, 0.35]) {
    this.ensure(size + 6);
    this.current.push(pdfText(PAGE_MARGIN, this.y, text, "F1", size, color));
    this.y -= size + 5;
  }

  labelValue(label: string, value: string) {
    this.ensure(17);
    this.current.push(pdfText(PAGE_MARGIN, this.y, label, "F1", 10, [0.32, 0.32, 0.32]));
    this.current.push(pdfTextRight(PAGE_WIDTH - PAGE_MARGIN, this.y, value, "F2", 10));
    this.y -= 17;
  }

  table(columns: PdfColumn[], rows: (string | number)[][]) {
    const xPositions: number[] = [];
    let cursor = PAGE_MARGIN;
    for (const column of columns) {
      xPositions.push(cursor);
      cursor += column.width;
    }

    const drawHeader = () => {
      this.current.push(pdfFill(PAGE_MARGIN, this.y - 5, CONTENT_WIDTH, 17, [0.96, 0.94, 0.91]));
      columns.forEach((column, index) => {
        const x = xPositions[index];
        if (column.align === "right") {
          this.current.push(
            pdfTextRight(x + column.width - 6, this.y, column.label, "F2", 9, [0.25, 0.25, 0.25]),
          );
        } else {
          this.current.push(
            pdfText(x + 4, this.y, column.label, "F2", 9, [0.25, 0.25, 0.25]),
          );
        }
      });
      this.y -= 19;
    };

    this.ensure(36);
    drawHeader();

    if (rows.length === 0) {
      this.ensure(15);
      this.current.push(pdfText(PAGE_MARGIN + 4, this.y, "-", "F1", 9, [0.55, 0.55, 0.55]));
      this.y -= 14;
    }

    rows.forEach((row, rowIndex) => {
      if (this.y - 15 < PAGE_BOTTOM) {
        this.newPage();
        drawHeader();
      }
      if (rowIndex % 2 === 1) {
        this.current.push(pdfFill(PAGE_MARGIN, this.y - 4, CONTENT_WIDTH, 14, [0.985, 0.98, 0.975]));
      }
      columns.forEach((column, index) => {
        const x = xPositions[index];
        const raw = row[index] ?? "";
        let text: string;
        if (typeof raw === "number") {
          text = column.align === "right" ? formatNumber(raw) : String(raw);
        } else {
          text = raw;
        }
        const maxChars = Math.max(3, Math.floor(column.width / (9 * 0.52)));
        if (text.length > maxChars) text = `${text.slice(0, maxChars - 1)}…`;
        if (column.align === "right") {
          this.current.push(pdfTextRight(x + column.width - 6, this.y, text, "F1", 9));
        } else {
          this.current.push(pdfText(x + 4, this.y, text, "F1", 9));
        }
      });
      this.y -= 15;
    });

    this.y -= 6;
  }

  finish(): Buffer {
    const total = this.pages.length;
    this.pages.forEach((page, index) => {
      page.push(
        pdfLine(
          PAGE_MARGIN,
          40,
          PAGE_WIDTH - PAGE_MARGIN,
          40,
          0.6,
          [0.84, 0.84, 0.84],
        ),
      );
      page.push(
        pdfText(
          PAGE_MARGIN,
          28,
          `${formatDateId(this.dateStamp)} · Asia/Jakarta`,
          "F1",
          8,
          [0.5, 0.5, 0.5],
        ),
      );
      page.push(
        pdfTextRight(
          PAGE_WIDTH - PAGE_MARGIN,
          28,
          `Halaman ${index + 1} / ${total}`,
          "F1",
          8,
          [0.5, 0.5, 0.5],
        ),
      );
    });

    return assemblePdf(this.pages);
  }

  private dateStamp = new Date().toISOString();
}

function formatDateId(iso: string): string {
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(new Date(iso));
}

function assemblePdf(pages: string[][]): Buffer {
  const pageCount = pages.length;
  const firstPageObject = 3;
  const regularFontObject = firstPageObject + pageCount * 2;
  const boldFontObject = regularFontObject + 1;
  const objects: string[] = [];
  const kids: string[] = [];

  objects[1] = "<< /Type /Catalog /Pages 2 0 R >>";

  pages.forEach((content, index) => {
    const pageObject = firstPageObject + index * 2;
    const contentObject = pageObject + 1;
    const stream = content.join("\n");
    objects[pageObject] =
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${num(PAGE_WIDTH)} ${num(PAGE_HEIGHT)}] ` +
      `/Resources << /Font << /F1 ${regularFontObject} 0 R /F2 ${boldFontObject} 0 R >> >> ` +
      `/Contents ${contentObject} 0 R >>`;
    objects[contentObject] =
      `<< /Length ${Buffer.byteLength(stream, "latin1")} >>\nstream\n${stream}\nendstream`;
    kids.push(`${pageObject} 0 R`);
  });

  objects[2] = `<< /Type /Pages /Kids [${kids.join(" ")}] /Count ${pageCount} >>`;
  objects[regularFontObject] =
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>";
  objects[boldFontObject] =
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>";

  let output = "%PDF-1.4\n";
  const offsets: number[] = [];
  for (let index = 1; index < objects.length; index += 1) {
    offsets[index] = Buffer.byteLength(output, "latin1");
    output += `${index} 0 obj\n${objects[index]}\nendobj\n`;
  }

  const xrefOffset = Buffer.byteLength(output, "latin1");
  output += `xref\n0 ${objects.length}\n0000000000 65535 f \n`;
  for (let index = 1; index < objects.length; index += 1) {
    output += `${String(offsets[index]).padStart(10, "0")} 00000 n \n`;
  }
  output += `trailer\n<< /Size ${objects.length} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;

  return Buffer.from(output, "latin1");
}

export function buildReportPdf(data: ReportExportData): Buffer {
  const report = new PdfReport(`Laporan Penjualan · ${data.restaurant.name}`);

  report.title(
    data.restaurant.name,
    [data.restaurant.address, data.restaurant.phone].filter(Boolean).join(" · "),
  );
  report.paragraph(
    `Laporan Penjualan · Periode ${data.periode.from} s/d ${data.periode.to}`,
    11,
    [0.2, 0.2, 0.2],
  );

  report.heading("Ringkasan");
  report.labelValue("Omzet", formatRupiah(data.summary.omzet));
  report.labelValue("Pesanan Lunas", `${formatNumber(data.summary.jumlah_pesanan)} pesanan`);
  report.labelValue("Rata-rata / Pesanan", formatRupiah(data.summary.rata_rata));
  report.labelValue(
    `QRIS (${formatNumber(data.summary.metode.QRIS.jumlah)} pesanan)`,
    formatRupiah(data.summary.metode.QRIS.total),
  );
  report.labelValue(
    `Tunai (${formatNumber(data.summary.metode.CASH.jumlah)} pesanan)`,
    formatRupiah(data.summary.metode.CASH.total),
  );

  report.heading("Omzet Harian");
  report.table(
    [
      { label: "Tanggal", width: 220 },
      { label: "Omzet", width: 170, align: "right" },
      { label: "Pesanan", width: CONTENT_WIDTH - 390, align: "right" },
    ],
    data.daily.map((entry) => [formatDateKey(entry.tanggal), formatRupiah(entry.omzet), entry.pesanan]),
  );

  report.heading("Jam Ramai");
  report.table(
    [
      { label: "Jam", width: 260 },
      { label: "Jumlah Pesanan", width: CONTENT_WIDTH - 260, align: "right" },
    ],
    data.hourly.map((entry) => [`${String(entry.jam).padStart(2, "0")}:00`, entry.jumlah_pesanan]),
  );

  report.heading("Menu Terlaris");
  report.table(
    [
      { label: "Menu", width: 300 },
      { label: "Qty", width: 80, align: "right" },
      { label: "Omzet", width: CONTENT_WIDTH - 380, align: "right" },
    ],
    data.top_menu.map((entry) => [entry.name, entry.qty, formatRupiah(entry.omzet)]),
  );

  report.heading("Rincian Pesanan Lunas");
  report.table(
    [
      { label: "No", width: 30 },
      { label: "Nomor", width: 130 },
      { label: "Waktu", width: 135 },
      { label: "Meja", width: 50 },
      { label: "Metode", width: 55 },
      { label: "Total", width: CONTENT_WIDTH - 400, align: "right" },
    ],
    data.orders.map((order, index) => [
      index + 1,
      order.nomor,
      order.waktu,
      order.meja,
      order.metode,
      formatRupiah(order.total),
    ]),
  );

  return report.finish();
}

export function reportFileName(from: string, to: string, extension: "xlsx" | "pdf"): string {
  const safe = (value: string) => value.replace(/[^0-9a-zA-Z-]/g, "");
  return `laporan-${safe(from)}-${safe(to)}.${extension}`;
}
