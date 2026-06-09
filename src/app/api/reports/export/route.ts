import type { NextRequest } from "next/server";
import { requireSession, ApiError } from "@/lib/api";
import { getTaskReportRows, type TaskReportRow } from "@/features/reports/service";

export const runtime = "nodejs";

const COLUMNS: { key: keyof TaskReportRow; label: string }[] = [
  { key: "title", label: "Task" },
  { key: "department", label: "Department" },
  { key: "assignees", label: "Assignees" },
  { key: "priority", label: "Priority" },
  { key: "status", label: "Status" },
  { key: "startDate", label: "Start" },
  { key: "dueDate", label: "Due" },
  { key: "completionDate", label: "Completed" },
];

function csvEscape(v: string): string {
  if (/[",\n]/.test(v)) return `"${v.replace(/"/g, '""')}"`;
  return v;
}

function toCsv(rows: TaskReportRow[]): string {
  const header = COLUMNS.map((c) => c.label).join(",");
  const lines = rows.map((r) =>
    COLUMNS.map((c) => csvEscape(String(r[c.key] ?? ""))).join(","),
  );
  return [header, ...lines].join("\n");
}

async function toXlsx(rows: TaskReportRow[]): Promise<Buffer> {
  const ExcelJS = (await import("exceljs")).default;
  const wb = new ExcelJS.Workbook();
  wb.creator = "Watcon Task Manager";
  const ws = wb.addWorksheet("Task Report");
  ws.columns = COLUMNS.map((c) => ({
    header: c.label,
    key: c.key,
    width: c.key === "title" ? 40 : 18,
  }));
  ws.getRow(1).font = { bold: true };
  rows.forEach((r) => ws.addRow(r));
  const buf = await wb.xlsx.writeBuffer();
  return Buffer.from(buf);
}

async function toPdf(rows: TaskReportRow[]): Promise<Buffer> {
  const { jsPDF } = await import("jspdf");
  const autoTable = (await import("jspdf-autotable")).default;
  const doc = new jsPDF({ orientation: "landscape" });
  doc.setFontSize(14);
  doc.text("Watcon Task Manager — Task Report", 14, 16);
  doc.setFontSize(9);
  doc.text(new Date().toISOString().slice(0, 10), 14, 22);
  autoTable(doc, {
    startY: 26,
    head: [COLUMNS.map((c) => c.label)],
    body: rows.map((r) => COLUMNS.map((c) => String(r[c.key] ?? ""))),
    styles: { fontSize: 8, cellPadding: 2 },
    headStyles: { fillColor: [10, 10, 10] },
    theme: "grid",
  });
  return Buffer.from(doc.output("arraybuffer"));
}

export async function GET(req: NextRequest) {
  try {
    const ctx = await requireSession();
    const format = req.nextUrl.searchParams.get("format") ?? "csv";
    const rows = await getTaskReportRows(ctx);
    const stamp = new Date().toISOString().slice(0, 10);

    if (format === "csv") {
      return new Response(toCsv(rows), {
        headers: {
          "content-type": "text/csv; charset=utf-8",
          "content-disposition": `attachment; filename="task-report-${stamp}.csv"`,
        },
      });
    }
    if (format === "xlsx") {
      const buf = await toXlsx(rows);
      return new Response(new Uint8Array(buf), {
        headers: {
          "content-type":
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
          "content-disposition": `attachment; filename="task-report-${stamp}.xlsx"`,
        },
      });
    }
    if (format === "pdf") {
      const buf = await toPdf(rows);
      return new Response(new Uint8Array(buf), {
        headers: {
          "content-type": "application/pdf",
          "content-disposition": `attachment; filename="task-report-${stamp}.pdf"`,
        },
      });
    }
    return new Response(JSON.stringify({ error: "Unknown format" }), {
      status: 400,
      headers: { "content-type": "application/json" },
    });
  } catch (err) {
    const status = err instanceof ApiError ? err.status : 500;
    const message = err instanceof Error ? err.message : "Export failed";
    return new Response(JSON.stringify({ error: message }), {
      status,
      headers: { "content-type": "application/json" },
    });
  }
}
