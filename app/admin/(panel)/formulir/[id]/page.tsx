import { Suspense } from "react";
import { Spinner } from "@/components/icons";
import Editor from "./Editor";

export const instant = false;

export default function Page() {
  return (
    <Suspense
      fallback={
        <div className="card flex items-center justify-center gap-2 p-10 text-ink/55">
          <Spinner /> Memuat formulir…
        </div>
      }
    >
      <Editor />
    </Suspense>
  );
}
