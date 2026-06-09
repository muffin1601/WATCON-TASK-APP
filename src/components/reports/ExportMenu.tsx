"use client";

import { FileText, FileSpreadsheet, FileDown } from "lucide-react";
import { Button } from "@/components/ui/Button";
import styles from "./reports.module.css";

export function ExportMenu() {
  function download(format: "csv" | "xlsx" | "pdf") {
    window.location.href = `/api/reports/export?format=${format}`;
  }

  return (
    <div className={styles.exportMenu}>
      <Button variant="ghost" size="sm" onClick={() => download("csv")}>
        <FileText size={14} strokeWidth={1.75} /> CSV
      </Button>
      <Button variant="ghost" size="sm" onClick={() => download("xlsx")}>
        <FileSpreadsheet size={14} strokeWidth={1.75} /> Excel
      </Button>
      <Button variant="ghost" size="sm" onClick={() => download("pdf")}>
        <FileDown size={14} strokeWidth={1.75} /> PDF
      </Button>
    </div>
  );
}
