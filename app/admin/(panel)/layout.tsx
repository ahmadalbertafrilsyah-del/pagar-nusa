import AdminShell from "@/components/admin/AdminShell";

export const instant = false;

export default function PanelLayout({ children }: LayoutProps<"/admin">) {
  return <AdminShell>{children}</AdminShell>;
}
