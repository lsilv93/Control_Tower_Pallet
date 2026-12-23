"use client";

import { usePathname } from "next/navigation";
import { itemAtivo } from "@/lib/menu";

/** Indicação de onde o usuário está ("MACRO › Tela"), como no Control Tower. Não aparece no Painel. */
export function Breadcrumb() {
  const caminho = usePathname() ?? "/";
  if (caminho === "/") return null;
  const achado = itemAtivo(caminho);
  if (!achado) return null;
  const Icone = achado.item.icone;
  return (
    <div data-testid="breadcrumb" aria-label="Você está em" className="mb-4 flex items-center gap-2 text-[12px] font-semibold print:hidden">
      <Icone className="h-[15px] w-[15px] text-lima" aria-hidden />
      <span className="uppercase tracking-[0.1em] text-t3">{achado.macro.titulo}</span>
      <span aria-hidden className="text-t4">›</span>
      <span className="text-t1">{achado.item.rotulo}</span>
    </div>
  );
}
