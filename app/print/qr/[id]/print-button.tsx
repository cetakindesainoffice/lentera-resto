"use client";

import { Printer } from "lucide-react";

export function PrintQrButton() {
  return (
    <button onClick={() => window.print()} className="btn-primary">
      <Printer size={15} /> Cetak QR
    </button>
  );
}
