"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import clsx from "clsx";
import { Boxes, Building2, ChevronDown, ChevronsLeft, ChevronsRight, KeyRound, Lock, Menu as MenuIcon, Network, Plus, Repeat, X } from "lucide-react";
import { itemAtivo, menuDoUsuario, type CDMenu, type ItemMenu, type UsuarioMenu } from "@/lib/menu";
import { ROTULO_PERFIL, tem } from "@/lib/permissoes";
import { BotaoSair } from "./BotaoSair";
import { BotaoTema, type Tema } from "./BotaoTema";
import { useEstadoMenu } from "./CascaApp";

const CHAVE_GRUPOS = "ctp_menu_grupos";
const iniciais = (n: string) =>
  n
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase();

function Marca() {
  return (
    <div className="flex items-center gap-3">
      <span className="fill-lima flex h-10 w-10 flex-none items-center justify-center rounded-2xl">
        <Boxes className="h-5 w-5" />
      </span>
      <div className="min-w-0">
        <p className="text-[13px] font-semibold leading-tight text-t1">Control Tower</p>
        <p className="text-[10px] font-semibold uppercase leading-snug tracking-[0.1em] text-t3">Gestão de Pallets PBR</p>
      </div>
    </div>
  );
}

/**
 * Menu lateral no padrão do Control Tower: títulos macro recolhíveis (preferência salva no
 * navegador), item ativo em lima, modo recolhido só com ícones (Ctrl+B) e itens filtrados
 * pela matriz de permissões do usuário e pelos módulos da unidade.
 */
export function Menu({
  usuario,
  cd,
  pendencias = 0,
  podeTrocarCD,
  tema,
}: {
  usuario: UsuarioMenu;
  cd: CDMenu | null;
  /** Ocorrências aguardando resposta de uma das unidades do usuário (badge no menu). */
  pendencias?: number;
  podeTrocarCD: boolean;
  tema: Tema;
}) {
  const pathname = usePathname() ?? "/";
  const { recolhido: rail, alternar } = useEstadoMenu();
  const [aberto, setAberto] = useState(false);
  const macros = useMemo(() => menuDoUsuario(usuario, cd), [usuario, cd]);
  const ativo = itemAtivo(pathname, macros);
  const macroAtivo = ativo?.macro.id;

  const [grupos, setGrupos] = useState<Record<string, boolean>>({});
  useEffect(() => {
    try {
      const salvo = JSON.parse(window.localStorage.getItem(CHAVE_GRUPOS) || "null");
      if (salvo && typeof salvo === "object") setGrupos(salvo);
    } catch {
      // sem preferências salvas
    }
  }, []);
  // Ao entrar numa tela, o macro dela abre.
  useEffect(() => {
    if (macroAtivo) setGrupos((g) => (g[macroAtivo] === true ? g : { ...g, [macroAtivo]: true }));
  }, [macroAtivo]);
  const grupoAberto = (id: string) => grupos[id] ?? (id === "geral" || id === macroAtivo);
  const alternarGrupo = (id: string) =>
    setGrupos((g) => {
      const novo = { ...g, [id]: !grupoAberto(id) };
      try {
        window.localStorage.setItem(CHAVE_GRUPOS, JSON.stringify(novo));
      } catch {
        // armazenamento indisponível: vale só nesta tela
      }
      return novo;
    });

  const link = (i: ItemMenu) => {
    const on = ativo?.item.href === i.href;
    const Icone = i.icone;
    return (
      <Link
        key={i.href}
        href={i.href}
        onClick={() => setAberto(false)}
        aria-current={on ? "page" : undefined}
        aria-label={i.rotulo}
        title={rail ? i.rotulo : undefined}
        data-menu-item={i.href}
        className={clsx(
          "group relative flex min-h-[40px] items-center gap-3 rounded-2xl px-3 text-[12.5px] font-semibold transition-[background,color,box-shadow] duration-200",
          rail && "lg:justify-center lg:px-0",
          on ? "fill-lima" : "text-t2 hover:bg-lima/[.09] hover:text-t1",
        )}
      >
        <Icone className={clsx("h-[18px] w-[18px] flex-none", !on && "text-t3 transition-colors group-hover:text-lima")} />
        <span className={clsx("min-w-0 flex-1 truncate", rail && "lg:hidden")}>{i.rotulo}</span>
        {i.href === "/ocorrencias" && pendencias > 0 && (
          <span
            className={clsx(
              "num rounded-full bg-erro px-2 py-0.5 text-[10px] font-bold text-white",
              rail && "lg:absolute lg:-right-1 lg:-top-1 lg:px-1.5",
            )}
            data-testid="badge-ocorrencias"
            title="Ocorrências aguardando sua ação"
          >
            {pendencias}
          </span>
        )}
      </Link>
    );
  };

  const botaoIcone = "flex h-10 w-10 items-center justify-center rounded-full text-t2 transition hover:bg-lima/[.09] hover:text-lima";
  const rotuloRecolher = rail ? "Expandir menu" : "Recolher menu";
  const escopo = usuario.global
    ? "Acesso a todas as unidades"
    : podeTrocarCD
      ? "Várias unidades vinculadas"
      : usuario.unidade.tipo === "CROSS"
        ? "Ponto de Cross"
        : "Visão da unidade";

  return (
    <>
      {/* Celular / tablet: barra superior com a marca e o botão do menu */}
      <header className="card-sm sticky top-3 z-[41] mx-[14px] mt-3 flex items-center justify-between gap-3 px-4 py-3 lg:hidden">
        <div className="flex min-w-0 items-center gap-2.5 text-[13px] font-semibold text-t1">
          <span className="fill-lima flex h-9 w-9 flex-none items-center justify-center rounded-2xl">
            <Boxes className="h-4 w-4" />
          </span>
          <span className="flex min-w-0 flex-col leading-tight">
            <span className="truncate">Control Tower Pallet</span>
            {cd && <span className="num text-[10px] font-medium text-lima">{cd.tipo === "CROSS" ? "Cross" : "CD"} {cd.codigo}</span>}
          </span>
        </div>
        <button className="btn-secondary btn-sm" onClick={() => setAberto(!aberto)} aria-expanded={aberto} aria-label={aberto ? "Fechar menu" : "Abrir menu"}>
          {aberto ? <X className="h-4 w-4" /> : <MenuIcon className="h-4 w-4" />}
          {aberto ? "Fechar" : "Menu"}
        </button>
      </header>

      <aside
        data-testid="sidebar"
        data-collapsed={rail}
        aria-label="Navegação lateral"
        className={clsx(
          "fixed z-40 p-3 lg:inset-y-0 lg:left-0 lg:block lg:transition-[width] lg:duration-200",
          aberto ? "inset-x-0 bottom-0 top-[76px] block" : "hidden",
          rail ? "lg:w-[92px]" : "lg:w-[268px]",
        )}
      >
        <div className={clsx("card flex h-full flex-col overflow-hidden px-3 pb-3 pt-4", rail && "lg:px-2.5")}>
          {/* topo: marca + recolher (desktop) */}
          <div className={clsx("mb-3 hidden items-start justify-between gap-2 px-1 lg:flex", rail && "lg:flex-col lg:items-center")}>
            {rail ? (
              <span className="fill-lima flex h-10 w-10 items-center justify-center rounded-2xl" aria-hidden title="Control Tower · Gestão de Pallets PBR">
                <Boxes className="h-5 w-5" />
              </span>
            ) : (
              <Marca />
            )}
            <button
              type="button"
              data-testid="menu-toggle"
              onClick={alternar}
              aria-label={rotuloRecolher}
              aria-pressed={rail}
              title={`${rotuloRecolher} (Ctrl+B)`}
              className={clsx(botaoIcone, "poco !rounded-full")}
            >
              {rail ? <ChevronsRight className="h-[18px] w-[18px]" /> : <ChevronsLeft className="h-[18px] w-[18px]" />}
            </button>
          </div>

          <div className={clsx("pb-3", rail && "lg:hidden")}>
            <CDAtivo cd={cd} podeTrocar={podeTrocarCD} global={usuario.global} onNavegar={() => setAberto(false)} />
          </div>
          {rail && (
            <div className="hidden justify-center pb-3 lg:flex">
              <Link
                href={podeTrocarCD || !cd ? "/selecionar-cd?trocar=1" : "/"}
                className="poco flex h-10 w-10 items-center justify-center !rounded-2xl text-lima"
                title={cd ? `${cd.tipo === "CROSS" ? "Ponto de Cross" : "CD"} de operação: ${cd.codigo} · ${cd.nome}` : "Nenhuma unidade de operação"}
                aria-label={cd ? `Unidade de operação ${cd.codigo}` : "Escolher unidade de operação"}
              >
                {cd?.tipo === "CROSS" ? <Network className="h-4 w-4" /> : <Building2 className="h-4 w-4" />}
              </Link>
            </div>
          )}

          {tem(usuario, "compras") && usuario.global && (
            <div className="pb-3">
              <Link
                href="/pallets/adicionar"
                onClick={() => setAberto(false)}
                title={rail ? "Compra de Pallets" : undefined}
                aria-label="Compra de Pallets"
                className={clsx(
                  "w-full",
                  pathname.startsWith("/pallets") ? "btn-secondary !text-lima" : "btn-primary",
                  rail && "lg:!px-0",
                )}
              >
                <Plus className="h-4 w-4 flex-none" /> <span className={clsx(rail && "lg:hidden")}>Compra de Pallets</span>
              </Link>
            </div>
          )}

          <nav className="-mx-1 min-h-0 flex-1 overflow-y-auto px-1" aria-label="Menu principal">
            {macros.map((m, idx) => {
              const fechado = !grupoAberto(m.id) && !rail;
              return (
                <div key={m.id} className={idx ? "mt-2 border-t pt-2" : ""} style={idx ? { borderColor: "var(--groove)" } : undefined} data-macro={m.id}>
                  <button
                    type="button"
                    onClick={() => alternarGrupo(m.id)}
                    aria-expanded={!fechado}
                    aria-controls={`macro-${m.id}`}
                    className={clsx(
                      "flex min-h-[32px] w-full items-center justify-between rounded-xl px-3 text-[10.5px] font-bold uppercase tracking-[0.1em] text-t3 transition-colors hover:text-t1",
                      rail && "lg:hidden",
                    )}
                  >
                    <span>{m.titulo}</span>
                    <ChevronDown className={clsx("h-3.5 w-3.5 transition-transform duration-200", fechado && "-rotate-90")} />
                  </button>
                  <div id={`macro-${m.id}`} className="grid transition-[grid-template-rows] duration-200" style={{ gridTemplateRows: fechado ? "0fr" : "1fr" }}>
                    <div className="overflow-hidden">
                      <div
                        className="space-y-0.5 py-0.5"
                        style={{ visibility: fechado ? "hidden" : "visible", transition: `visibility 0s linear ${fechado ? ".2s" : "0s"}` }}
                        {...(fechado ? { inert: true } : {})}
                      >
                        {m.itens.map(link)}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </nav>

          {/* rodapé completo */}
          <div className={clsx("mt-2 shrink-0 space-y-2.5 px-1 pt-3", rail && "lg:hidden")} style={{ borderTop: "1px solid var(--groove)" }}>
            <div className="flex items-center gap-3">
              <span aria-hidden className="poco flex h-9 w-9 flex-none items-center justify-center !rounded-full text-[12px] font-bold text-t1">
                {iniciais(usuario.nome)}
              </span>
              <div className="min-w-0">
                <p className="truncate text-[12.5px] font-semibold text-t1">{usuario.nome}</p>
                <p className="truncate text-[10px] uppercase tracking-[0.1em] text-t3">
                  {usuario.login} · {ROTULO_PERFIL[usuario.perfil]}
                </p>
                <p className="truncate text-[10px] text-t4" data-testid="escopo-usuario">{escopo}</p>
              </div>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10.5px] font-bold uppercase tracking-[0.1em] text-t3">Aparência</span>
              <BotaoTema inicial={tema} />
            </div>
            <div className="flex items-center justify-between gap-2">
              <Link href="/conta" onClick={() => setAberto(false)} className="inline-flex items-center gap-1.5 whitespace-nowrap text-[11.5px] font-semibold text-t3 transition-colors hover:text-lima">
                <KeyRound className="h-[15px] w-[15px]" /> Alterar minha senha
              </Link>
              <BotaoSair variante="pequeno" />
            </div>
          </div>

          {/* rodapé recolhido: só ícones */}
          <div className={clsx("mt-3 hidden shrink-0 flex-col items-center gap-1 pt-3", rail && "lg:flex")} style={{ borderTop: "1px solid var(--groove)" }}>
            <span
              role="img"
              title={`${usuario.nome} · ${ROTULO_PERFIL[usuario.perfil]}`}
              aria-label={`${usuario.nome}, ${ROTULO_PERFIL[usuario.perfil]}`}
              className="poco mb-1 flex h-10 w-10 items-center justify-center !rounded-full text-[12px] font-bold text-t1"
            >
              {iniciais(usuario.nome)}
            </span>
            <BotaoTema inicial={tema} />
            <Link href="/conta" className={botaoIcone} aria-label="Alterar minha senha" title="Alterar minha senha">
              <KeyRound className="h-[18px] w-[18px]" />
            </Link>
            <BotaoSair />
          </div>
        </div>
      </aside>

      {aberto && <div className="fixed inset-0 z-30 bg-[#000814]/60 lg:hidden" onClick={() => setAberto(false)} />}
    </>
  );
}

/** Unidade de operação: fixa (cadeado) para usuários regionais; visão global pode trocar. */
function CDAtivo({ cd, podeTrocar, global, onNavegar }: { cd: CDMenu | null; podeTrocar: boolean; global: boolean; onNavegar: () => void }) {
  if (!cd) {
    return (
      <Link href="/selecionar-cd" onClick={onNavegar} className="poco-erro flex items-center gap-2 px-4 py-3 text-[11px] font-semibold text-erro-claro">
        <Building2 className="h-4 w-4" /> Nenhuma unidade de operação
      </Link>
    );
  }
  return (
    <div className="poco flex items-center gap-3 px-4 py-3" data-testid="cd-ativo">
      {cd.tipo === "CROSS" ? <Network className="h-4 w-4 flex-none text-lima" /> : <Building2 className="h-4 w-4 flex-none text-lima" />}
      <div className="min-w-0 flex-1">
        <p className="text-[10px] uppercase tracking-[0.12em] text-t4">{cd.tipo === "CROSS" ? "Ponto de Cross" : cd.hub ? "CD Hub" : "CD"} de operação</p>
        <p className="truncate text-[12px] font-semibold text-t1" title={cd.nome}>
          <span className="num">{cd.codigo}</span> · {cd.nome}
        </p>
      </div>
      {podeTrocar ? (
        <Link href="/selecionar-cd?trocar=1" onClick={onNavegar} className="btn-icone !h-8 !w-8" title="Trocar unidade" aria-label="Trocar unidade">
          <Repeat className="h-4 w-4" />
        </Link>
      ) : (
        <span title={global ? "Única unidade ativa" : "Seu usuário opera somente nesta unidade"} aria-label="Unidade fixa">
          <Lock className="h-3.5 w-3.5 text-t4" />
        </span>
      )}
    </div>
  );
}
