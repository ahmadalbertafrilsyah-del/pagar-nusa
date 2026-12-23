/** Animasi masuk halus setiap berpindah halaman. */
export default function PublicTemplate({ children }: { children: React.ReactNode }) {
  return <div className="animate-rise">{children}</div>;
}
