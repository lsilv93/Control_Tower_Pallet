import Link from "next/link";
import { Pencil, Plus } from "lucide-react";
import { alternarAtivo } from "@/actions/cadastros";
import { FormAcao } from "./FormAcao";
import { Cabecalho, StatusBadge } from "./ui";

export function Campo({
  nome,
  rotulo,
  valor,
  obrigatorio,
  className,
  ...resto
}: {
  nome: string;
  rotulo: string;
  valor?: string | null;
  obrigatorio?: boolean;
  className?: string;
} & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className={className}>
      <label className="label" htmlFor={`campo-${nome}`}>
        {rotulo}
        {obrigatorio && " *"}
      </label>
      <input id={`campo-${nome}`} name={nome} defaultValue={valor ?? ""} required={obrigatorio} className="input" {...resto} />
    </div>
  );
}

export function BannerOk({ mensagem }: { mensagem?: string }) {
  if (!mensagem) return null;
  return (
    <div role="status" className="poco mb-5 flex items-center gap-2.5 px-5 py-4 text-[12px] font-medium text-lima">
      <span className="ponto" /> {mensagem}
    </div>
  );
}

export function Situacao({ ativo }: { ativo: boolean }) {
  return <StatusBadge status={ativo ? "FINALIZADO" : "CANCELADA"} rotulo={ativo ? "Ativo" : "Inativo"} />;
}

/** Cabeçalho da tela de cadastro (padrão do Control Tower): título, descrição e "+ Novo". */
export function CabecalhoCadastro({
  titulo,
  descricao,
  caminho,
  novo,
  podeCriar = true,
  children,
}: {
  titulo: string;
  descricao: string;
  caminho: string;
  novo: string;
  podeCriar?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <Cabecalho titulo={titulo} descricao={descricao}>
      {children}
      {podeCriar && (
        <Link href={`${caminho}?novo=1`} className="btn-primary" scroll={false} data-testid="botao-novo">
          <Plus className="h-4 w-4" /> {novo}
        </Link>
      )}
    </Cabecalho>
  );
}

/** Ações da linha: editar (abre a janela via ?editar=id) e ativar/inativar (com confirmação). */
export function AcoesLinha({
  tipo,
  id,
  ativo,
  caminho,
  nome,
  podeInativar = true,
}: {
  tipo: "transportadora" | "fornecedor" | "cd" | "usuario";
  id: string;
  ativo: boolean;
  caminho: string;
  nome?: string;
  podeInativar?: boolean;
}) {
  return (
    <div className="flex items-center justify-end gap-1 whitespace-nowrap">
      <Link href={`${caminho}?editar=${id}`} className="btn-secondary btn-sm" scroll={false} data-testid="acao-editar">
        <Pencil className="h-3.5 w-3.5" /> Editar
      </Link>
      {podeInativar && (
        <FormAcao
          acao={alternarAtivo}
          className="inline"
          botao={ativo ? "Inativar" : "Ativar"}
          classeBotao={ativo ? "btn-danger btn-sm" : "btn-secondary btn-sm"}
          confirmar={ativo ? `Inativar ${nome ?? "este cadastro"}? Ele deixa de aparecer nas listas de seleção (o histórico é mantido).` : undefined}
        >
          <input type="hidden" name="tipo" value={tipo} />
          <input type="hidden" name="id" value={id} />
        </FormAcao>
      )}
    </div>
  );
}

/** Botão Cancelar da janela de cadastro (volta para a listagem). */
export function BotaoCancelar({ caminho }: { caminho: string }) {
  return (
    <Link href={caminho} className="btn-secondary" scroll={false}>
      Cancelar
    </Link>
  );
}
