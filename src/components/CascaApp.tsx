"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { COOKIE_MENU } from "@/lib/menu";

const Ctx = createContext<{ recolhido: boolean; alternar: () => void }>({ recolhido: false, alternar: () => {} });
export const useEstadoMenu = () => useContext(Ctx);

/**
 * Casca da aplicação (mesma mecânica do Control Tower): guarda o estado do menu, aplica
 * `data-menu` para o conteúdo acompanhar a largura do menu e atende o atalho Ctrl/Cmd + B.
 */
export function CascaApp({ recolhidoInicial, children }: { recolhidoInicial: boolean; children: React.ReactNode }) {
  const [recolhido, setRecolhido] = useState(recolhidoInicial);
  const alternar = useCallback(
    () =>
      setRecolhido((r) => {
        const novo = !r;
        try {
          document.cookie = `${COOKIE_MENU}=${novo ? "rail" : "full"}; path=/; max-age=31536000; samesite=lax`;
        } catch {
          // sem cookies: vale só nesta sessão
        }
        return novo;
      }),
    [],
  );
  useEffect(() => {
    const aoTeclar = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === "b") {
        e.preventDefault();
        alternar();
      }
    };
    document.addEventListener("keydown", aoTeclar);
    return () => document.removeEventListener("keydown", aoTeclar);
  }, [alternar]);
  return (
    <Ctx.Provider value={{ recolhido, alternar }}>
      <div className="min-h-screen" data-menu={recolhido ? "rail" : "full"}>
        {children}
      </div>
    </Ctx.Provider>
  );
}
