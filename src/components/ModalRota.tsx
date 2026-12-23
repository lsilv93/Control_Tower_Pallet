"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { X } from "lucide-react";

/**
 * Janela (modal) ligada à rota, no padrão do Control Tower: aberta por `?novo=1` ou
 * `?editar=id`; fechar (×, Esc ou clique fora) volta para `fechar` sem perder a lista.
 */
export function ModalRota({ titulo, fechar, largo, children }: { titulo: string; fechar: string; largo?: boolean; children: React.ReactNode }) {
  const router = useRouter();
  useEffect(() => {
    const aoTeclar = (e: KeyboardEvent) => {
      if (e.key === "Escape") router.push(fechar, { scroll: false });
    };
    document.addEventListener("keydown", aoTeclar);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", aoTeclar);
      document.body.style.overflow = overflow;
    };
  }, [fechar, router]);
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#000814]/70 p-3"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) router.push(fechar, { scroll: false });
      }}
      data-testid="modal-cadastro"
    >
      <div role="dialog" aria-modal="true" aria-label={titulo} className={`card max-h-[92vh] w-full overflow-y-auto p-5 sm:p-6 ${largo ? "max-w-3xl" : "max-w-lg"}`}>
        <div className="mb-5 flex items-center justify-between gap-3">
          <h2 className="text-[14px] font-semibold text-t1">{titulo}</h2>
          <button type="button" onClick={() => router.push(fechar, { scroll: false })} className="btn-icone !h-9 !w-9" aria-label="Fechar">
            <X className="h-4 w-4" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
