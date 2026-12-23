import { PaginaUnidades } from "@/components/PaginaUnidades";

export const metadata = { title: "Centros de Distribuição" };

export default async function CDsPage({ searchParams }: { searchParams: Promise<{ editar?: string; novo?: string; ok?: string }> }) {
  const { editar, novo, ok } = await searchParams;
  return <PaginaUnidades tipo="CD" editar={editar} novo={novo} ok={ok} />;
}
