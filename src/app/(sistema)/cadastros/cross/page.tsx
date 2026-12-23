import { PaginaUnidades } from "@/components/PaginaUnidades";

export const metadata = { title: "Pontos de Cross" };

export default async function CrossPage({ searchParams }: { searchParams: Promise<{ editar?: string; novo?: string; ok?: string }> }) {
  const { editar, novo, ok } = await searchParams;
  return <PaginaUnidades tipo="CROSS" editar={editar} novo={novo} ok={ok} />;
}
