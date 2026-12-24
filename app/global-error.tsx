"use client";

import ErrorScreen from "@/components/site/ErrorScreen";
import "./globals.css";

export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="id" className="h-full">
      <body className="flex min-h-full items-center">
        <title>Terjadi gangguan | PR. Pagar Nusa PP. Darul Ma&apos;arif</title>
        <ErrorScreen error={error} retry={retry} />
      </body>
    </html>
  );
}
