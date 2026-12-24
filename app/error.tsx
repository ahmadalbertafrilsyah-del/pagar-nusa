"use client";

import ErrorScreen from "@/components/site/ErrorScreen";

export default function RootError({ error, retry }: { error: unknown; retry: () => void }) {
  return (
    <main className="flex flex-1 items-center">
      <ErrorScreen error={error} retry={retry} />
    </main>
  );
}
