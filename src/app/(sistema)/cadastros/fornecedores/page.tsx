import { requirePermissaoGlobal } from "@/lib/auth";
import { salvarFornecedor } from "@/actions/cadastros";
import { AcoesLinha, BannerOk, BotaoCancelar, CabecalhoCadastro, Situacao } from "@/components/Cadastro";
import { BuscaTabela } from "@/components/BuscaTabela";
import { CamposPadrao } from "@/components/CamposPadrao";
import { FormAcao } from "@/components/FormAcao";
import { ModalRota } from "@/components/ModalRota";
import { Painel, Tabela, Vazio } from "@/components/ui";
import { formatarCnpj } from "@/lib/formatos";
import { prisma } from "@/lib/prisma";

export const metadata = { title: "Fornecedores" };
const CAMINHO = "/cadastros/fornecedores";

export default async function FornecedoresPage({ searchParams }: { searchParams: Promise<{ editar?: string; novo?: string; ok?: string }> }) {
  await requirePermissaoGlobal("cadastros");
  const { editar, novo, ok } = await searchParams;
  const [lista, editando] = await Promise.all([
    prisma.fornecedor.findMany({
      orderBy: [{ ativo: "desc" }, { nome: "asc" }],
      include: { _count: { select: { vales: true, compras: true } } },
    }),
    editar ? prisma.fornecedor.findUnique({ where: { id: editar } }) : null,
  ]);
  const ativos = lista.filter((f) => f.ativo).length;

  return (
    <>
      <CabecalhoCadastro
        titulo="Fornecedores"
        descricao="Fornecedores dos vales-pallet e das compras de pallets (Sigla e Nome obrigatórios). Toda alteração é auditada."
        caminho={CAMINHO}
        novo="Novo fornecedor"
      />
      <BannerOk mensagem={ok} />
      <Painel titulo={`Fornecedores (${lista.length})`} acoes={<span className="num text-[11px] text-t3">{ativos} ativo(s) · {lista.length - ativos} inativo(s)</span>}>
        {lista.length === 0 ? (
          <Vazio>Nenhum fornecedor cadastrado. Use “Novo fornecedor” para começar.</Vazio>
        ) : (
          <BuscaTabela placeholder="Buscar por sigla, nome, CNPJ ou contato…">
            <Tabela>
              <table className="tabela">
                <thead>
                  <tr><th>Sigla</th><th>Nome</th><th>CNPJ</th><th>Contato responsável</th><th>Telefone / e-mail</th><th className="text-right">Vales</th><th className="text-right">Compras</th><th>Situação</th><th className="text-right">Ações</th></tr>
                </thead>
                <tbody>
                  {lista.map((f) => (
                    <tr key={f.id} className={f.ativo ? undefined : "opacity-60"}>
                      <td className="num font-semibold text-t1">{f.sigla ?? "—"}</td>
                      <td className="font-medium text-t1">{f.nome}</td>
                      <td className="num">{formatarCnpj(f.cnpj)}</td>
                      <td>{f.contato ?? "—"}</td>
                      <td>
                        <p className="num">{f.telefone ?? "—"}</p>
                        <p className="text-[11px] text-t4">{f.email}</p>
                      </td>
                      <td className="num text-right">{f._count.vales}</td>
                      <td className="num text-right">{f._count.compras}</td>
                      <td><Situacao ativo={f.ativo} /></td>
                      <td><AcoesLinha tipo="fornecedor" id={f.id} ativo={f.ativo} caminho={CAMINHO} nome={f.nome} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Tabela>
          </BuscaTabela>
        )}
      </Painel>

      {(novo || editando) && (
        <ModalRota titulo={editando ? `Editar ${editando.nome}` : "Novo fornecedor"} fechar={CAMINHO}>
          <FormAcao
            key={editando?.id ?? "novo"}
            acao={salvarFornecedor}
            botao={editando ? "Salvar alterações" : "Cadastrar"}
            limpar={false}
            rodape={<BotaoCancelar caminho={CAMINHO} />}
          >
            {editando && <input type="hidden" name="id" value={editando.id} />}
            <CamposPadrao valores={editando ?? undefined} campoSigla="sigla" exemploSigla="Ex.: AMBEV" rotuloNome="Nome / Razão social" />
          </FormAcao>
        </ModalRota>
      )}
    </>
  );
}
