import { Suspense } from "react";
import { Spinner } from "@/components/icons";
import View from "./View";

export const instant = false;

export default function Page() {
  return (
    <Suspense
      fallback={
        <div className="card flex items-center justify-center gap-2 p-10 text-ink/55">
          <Spinner /> Memuat data pendaftar…
        </div>
      }
    >
      <View />
    </Suspense>
  );
}
