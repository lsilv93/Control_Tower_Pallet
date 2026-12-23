"use client";

import { useEffect, useRef, useState } from "react";
import { Search } from "lucide-react";

/**
 * Busca e contador da listagem (padrão do Control Tower): filtra as linhas da tabela pelo
 * texto digitado, sem recarregar a tela, e mostra "N registro(s)".
 */
export function BuscaTabela({ children, placeholder = "Buscar…" }: { children: React.ReactNode; placeholder?: string }) {
  const caixa = useRef<HTMLDivElement>(null);
  const [termo, setTermo] = useState("");
  const [qtd, setQtd] = useState<{ visiveis: number; total: number } | null>(null);

  useEffect(() => {
    const linhas = Array.from(caixa.current?.querySelectorAll<HTMLTableRowElement>("tbody tr") ?? []);
    const t = termo
      .trim()
      .toLocaleLowerCase("pt-BR")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");
    let visiveis = 0;
    for (const tr of linhas) {
      const texto = (tr.textContent ?? "").toLocaleLowerCase("pt-BR").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
      const mostra = !t || texto.includes(t);
      tr.hidden = !mostra;
      if (mostra) visiveis++;
    }
    setQtd({ visiveis, total: linhas.length });
  }, [termo, children]);

  return (
    <div ref={caixa}>
      <div className="relative mb-4 max-w-sm print:hidden">
        <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-t4" aria-hidden />
        <input type="search" className="input !pl-10" placeholder={placeholder} value={termo} onChange={(e) => setTermo(e.target.value)} aria-label="Buscar na lista" data-testid="busca-tabela" />
      </div>
      {children}
      {qtd && (
        <p className="mt-3 text-[11px] text-t4" data-testid="contador-registros">
          {qtd.visiveis === qtd.total ? `${qtd.total} registro(s)` : `${qtd.visiveis} de ${qtd.total} registro(s)`}
        </p>
      )}
    </div>
  );
}
