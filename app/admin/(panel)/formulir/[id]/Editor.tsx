"use client";

import { useParams } from "next/navigation";
import FormulirEditor from "@/components/admin/FormulirEditor";

export default function Editor() {
  const { id } = useParams<{ id: string }>();
  const formId = decodeURIComponent(id);
  return <FormulirEditor key={formId} id={formId} />;
}
