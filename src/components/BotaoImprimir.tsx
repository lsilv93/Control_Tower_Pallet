"use client";

import { Printer } from "lucide-react";

/** Impressão / PDF limpo da tela (o CSS de impressão esconde menu, filtros e botões). */
export function BotaoImprimir({ rotulo = "Imprimir / PDF" }: { rotulo?: string }) {
  return (
    <button type="button" className="btn-secondary" onClick={() => window.print()} data-testid="botao-imprimir" title="Imprimir ou salvar em PDF só o conteúdo da tela">
      <Printer className="h-4 w-4" /> {rotulo}
    </button>
  );
}
