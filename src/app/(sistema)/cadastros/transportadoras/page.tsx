import { requirePermissao } from "@/lib/auth";
import { salvarTransportadora } from "@/actions/cadastros";
import { AcoesLinha, BannerOk, BotaoCancelar, CabecalhoCadastro, Campo, Situacao } from "@/components/Cadastro";
import { BuscaTabela } from "@/components/BuscaTabela";
import { FormAcao } from "@/components/FormAcao";
import { ModalRota } from "@/components/ModalRota";
import { Painel, Tabela, Vazio } from "@/components/ui";
import { formatarCnpj } from "@/lib/formatos";
import { prisma } from "@/lib/prisma";

export const metadata = { title: "Transportadoras" };
const CAMINHO = "/cadastros/transportadoras";

export default async function TransportadorasPage({ searchParams }: { searchParams: Promise<{ editar?: string; novo?: string; ok?: string }> }) {
  await requirePermissao("cadastros");
  const { editar, novo, ok } = await searchParams;
  const [lista, editando] = await Promise.all([
    prisma.transportadora.findMany({ orderBy: [{ ativo: "desc" }, { nome: "asc" }] }),
    editar ? prisma.transportadora.findUnique({ where: { id: editar } }) : null,
  ]);
  const ativos = lista.filter((t) => t.ativo).length;

  return (
    <>
      <CabecalhoCadastro
        titulo="Transportadoras"
        descricao="Transportadoras usadas no envio, no recebimento e na consolidação do Painel. Toda alteração é auditada."
        caminho={CAMINHO}
        novo="Nova transportadora"
      />
      <BannerOk mensagem={ok} />
      <Painel titulo={`Transportadoras (${lista.length})`} acoes={<span className="num text-[11px] text-t3">{ativos} ativa(s) · {lista.length - ativos} inativa(s)</span>}>
        {lista.length === 0 ? (
          <Vazio>Nenhuma transportadora cadastrada. Use “Nova transportadora” para começar.</Vazio>
        ) : (
          <BuscaTabela placeholder="Buscar por nome, CNPJ ou contato…">
            <Tabela>
              <table className="tabela">
                <thead>
                  <tr><th>Nome</th><th>CNPJ</th><th>Contato</th><th>Situação</th><th className="text-right">Ações</th></tr>
                </thead>
                <tbody>
                  {lista.map((t) => (
                    <tr key={t.id} className={t.ativo ? undefined : "opacity-60"}>
                      <td className="font-medium text-t1">{t.nome}</td>
                      <td className="num">{formatarCnpj(t.cnpj)}</td>
                      <td>
                        <p>{t.contato ?? "—"}</p>
                        <p className="text-[11px] text-t4">{[t.telefone, t.email].filter(Boolean).join(" · ")}</p>
                      </td>
                      <td><Situacao ativo={t.ativo} /></td>
                      <td><AcoesLinha tipo="transportadora" id={t.id} ativo={t.ativo} caminho={CAMINHO} nome={t.nome} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Tabela>
          </BuscaTabela>
        )}
      </Painel>

      {(novo || editando) && (
        <ModalRota titulo={editando ? `Editar ${editando.nome}` : "Nova transportadora"} fechar={CAMINHO}>
          <FormAcao
            key={editando?.id ?? "nova"}
            acao={salvarTransportadora}
            botao={editando ? "Salvar alterações" : "Cadastrar"}
            limpar={false}
            rodape={<BotaoCancelar caminho={CAMINHO} />}
          >
            {editando && <input type="hidden" name="id" value={editando.id} />}
            <Campo nome="nome" rotulo="Nome / Razão social" valor={editando?.nome} obrigatorio maxLength={200} autoFocus />
            <Campo nome="cnpj" rotulo="CNPJ" valor={editando ? formatarCnpj(editando.cnpj) : ""} obrigatorio placeholder="00.000.000/0000-00" className="num" />
            <Campo nome="contato" rotulo="Contato" valor={editando?.contato} maxLength={120} />
            <div className="grid gap-4 sm:grid-cols-2">
              <Campo nome="telefone" rotulo="Telefone" valor={editando?.telefone} type="tel" maxLength={40} />
              <Campo nome="email" rotulo="E-mail" valor={editando?.email} type="email" maxLength={160} />
            </div>
          </FormAcao>
        </ModalRota>
      )}
    </>
  );
}
