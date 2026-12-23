"use client";

import { useState } from "react";
import clsx from "clsx";
import { GRUPOS_PERMISSAO, PERMISSOES, PERMISSOES_CROSS, TELAS_EXCLUSIVAS_ADMIN, type Perfil, type Permissao } from "@/lib/permissoes";

const TODAS = PERMISSOES.map((p) => p.chave) as Permissao[];

/**
 * Perfil + matriz de permissões por tela, no padrão do Control Tower: telas agrupadas como no
 * menu, contador por grupo, marcar/desmarcar grupo e atalhos. MASTER e ADMIN têm todas as
 * telas (caixas travadas); para OPERADOR o administrador marca tela a tela. As chaves
 * enviadas (`permissoes`) são as mesmas já gravadas nos usuários existentes.
 */
export function CamposPermissao({
  perfilInicial,
  permissoesIniciais,
  podeMaster,
}: {
  perfilInicial: Perfil;
  permissoesIniciais: string[];
  podeMaster: boolean;
}) {
  const [perfil, setPerfil] = useState<Perfil>(perfilInicial);
  const [marcadas, setMarcadas] = useState<Set<string>>(new Set(permissoesIniciais));
  const total = perfil !== "OPERADOR";

  const definir = (chaves: Iterable<string>) => setMarcadas(new Set(chaves));
  const alternar = (chave: string) =>
    setMarcadas((s) => {
      const n = new Set(s);
      if (n.has(chave)) n.delete(chave);
      else n.add(chave);
      return n;
    });
  const chavesDo = (g: string) => PERMISSOES.filter((p) => p.grupo === g).map((p) => p.chave as string);
  const marcarGrupo = (g: string, ligar: boolean) => {
    const ks = chavesDo(g);
    setMarcadas((s) => {
      const n = new Set(s);
      ks.forEach((k) => (ligar ? n.add(k) : n.delete(k)));
      return n;
    });
  };
  const qtd = total ? TODAS.length : TODAS.filter((k) => marcadas.has(k)).length;

  return (
    <>
      <div>
        <label className="label" htmlFor="perfil">Perfil de acesso *</label>
        <select id="perfil" name="perfil" className="input" value={perfil} onChange={(e) => setPerfil(e.target.value as Perfil)}>
          <option value="OPERADOR">Operador (permissões por tela)</option>
          <option value="ADMIN">Administrador (todas as telas, visão Nível Brasil)</option>
          {(podeMaster || perfilInicial === "MASTER") && <option value="MASTER">Master (tudo + configurações das unidades)</option>}
        </select>
      </div>

      <fieldset className="space-y-3" data-testid="matriz-permissoes">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <legend className="secao">Permissões de acesso às telas</legend>
          <span className="num text-[11px] text-t3" data-testid="contador-permissoes">
            {qtd}/{TODAS.length} telas liberadas
          </span>
        </div>

        {total ? (
          <p className="poco p-4 text-[12px] text-t2">
            O perfil <b className="text-t1">{perfil === "MASTER" ? "Master" : "Administrador"}</b> tem acesso a <b className="text-t1">todas as telas</b>
            {perfil === "MASTER"
              ? ", inclusive as configurações das unidades (Hub e módulo de fornecedores), e é quem gerencia as permissões."
              : ", inclusive inclusão e remoção manual de saldo e o cadastro de usuários e permissões."}
          </p>
        ) : (
          <p className="text-[11px] text-t4">Somente as telas marcadas ficam disponíveis no menu e nas rotas deste usuário.</p>
        )}

        <div className={clsx("poco space-y-4 p-4", total && "opacity-60")}>
          {GRUPOS_PERMISSAO.map((g) => {
            const itens = PERMISSOES.filter((p) => p.grupo === g);
            const exclusivas = TELAS_EXCLUSIVAS_ADMIN.filter((t) => t.grupo === g);
            const n = total ? itens.length : itens.filter((p) => marcadas.has(p.chave)).length;
            return (
              <div key={g} className="space-y-2" data-testid={`perm-grupo-${g}`}>
                <div className="label !mb-1 flex flex-wrap items-center gap-2">
                  <span>{g}</span>
                  <span className="text-[10px] font-normal normal-case tracking-normal text-t4">
                    {n}/{itens.length} marcadas
                  </span>
                  {!total && (
                    <>
                      <button type="button" className="pill text-t2 hover:text-lima" onClick={() => marcarGrupo(g, true)} aria-label={`Marcar todas de ${g}`}>
                        Marcar grupo
                      </button>
                      <button type="button" className="pill text-t3 hover:text-t1" onClick={() => marcarGrupo(g, false)} aria-label={`Desmarcar todas de ${g}`}>
                        Desmarcar grupo
                      </button>
                    </>
                  )}
                </div>
                <div className="grid gap-x-4 gap-y-1 sm:grid-cols-2">
                  {itens.map((p) => {
                    const foraCross = !PERMISSOES_CROSS.includes(p.chave);
                    return (
                      <label
                        key={p.chave}
                        className={clsx(
                          "flex min-h-[36px] items-center gap-2.5 rounded-xl px-2 text-[12px]",
                          total ? "text-t4" : "cursor-pointer text-t2 hover:bg-lima/[.06]",
                        )}
                      >
                        <input
                          type="checkbox"
                          name="permissoes"
                          value={p.chave}
                          checked={total || marcadas.has(p.chave)}
                          disabled={total}
                          onChange={() => alternar(p.chave)}
                        />
                        <span>
                          {p.rotulo}
                          {foraCross && !total && (
                            <span className="ml-1.5 whitespace-nowrap text-[10.5px] text-t4" title="Usuários operando um Ponto de Cross não recebem esta tela">
                              · não vale em Cross
                            </span>
                          )}
                        </span>
                      </label>
                    );
                  })}
                  {exclusivas.map((t) => (
                    <label key={t.rotulo} className="flex min-h-[36px] items-center gap-2.5 rounded-xl px-2 text-[12px] text-t4">
                      <input type="checkbox" checked={total} disabled readOnly />
                      <span>
                        {t.rotulo}
                        <span className="ml-1.5 whitespace-nowrap text-[10.5px] text-t4">· exclusivo Master/Admin</span>
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        {!total && (
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn-secondary btn-sm" onClick={() => definir(TODAS)}>Marcar todas</button>
            <button type="button" className="btn-secondary btn-sm" onClick={() => definir([])}>Desmarcar todas</button>
            <button type="button" className="btn-secondary btn-sm" onClick={() => definir(PERMISSOES_CROSS)} title="Painel, envio, recebimento/conferência e lançar quebrado">
              Perfil Ponto de Cross
            </button>
            <button type="button" className="btn-secondary btn-sm" onClick={() => definir(["dashboard"])}>Somente Painel</button>
          </div>
        )}
      </fieldset>
    </>
  );
}
