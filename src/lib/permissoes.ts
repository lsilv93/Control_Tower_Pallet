// Controle de acesso (RBAC + escopo por unidade). Módulo puro: usado no servidor e no menu (cliente).

/** Permissões granulares por tela/funcionalidade, atribuíveis a operadores. */
export const PERMISSOES = [
  { chave: "dashboard", rotulo: "Painel da unidade", grupo: "Dashboards" },
  { chave: "envio", rotulo: "Envio de pallets (CD, Cross e quebrados ao CDJC)", grupo: "Movimentação" },
  { chave: "recebimento", rotulo: "Recebimento / conferência de pallets", grupo: "Movimentação" },
  { chave: "quebras", rotulo: "Lançar quebrado", grupo: "Avarias" },
  { chave: "reparo", rotulo: "Conserto / reparo de quebrados (Hub CDJC)", grupo: "Avarias" },
  { chave: "vales", rotulo: "Consulta de vales", grupo: "Fornecedor & Vales" },
  { chave: "excluir_vale", rotulo: "Excluir vale (antes da conferência)", grupo: "Fornecedor & Vales" },
  { chave: "fornecedor", rotulo: "Recebimento Pallet Fornecedor (se liberado no CD)", grupo: "Fornecedor & Vales" },
  { chave: "compras", rotulo: "Compra de pallets (leitura de NF-e)", grupo: "Fornecedor & Vales" },
  { chave: "relatorios", rotulo: "Relatórios e exportação", grupo: "Relatórios e auditoria" },
  { chave: "auditoria", rotulo: "Auditoria", grupo: "Relatórios e auditoria" },
  { chave: "cadastros", rotulo: "Cadastro de fornecedores e transportadoras", grupo: "Cadastros" },
  { chave: "cds", rotulo: "Cadastro de CDs e Pontos de Cross", grupo: "Cadastros" },
] as const;

/** Ordem dos grupos na tela de Permissões (mesma organização do menu lateral). */
export const GRUPOS_PERMISSAO = ["Dashboards", "Movimentação", "Avarias", "Fornecedor & Vales", "Relatórios e auditoria", "Cadastros"] as const;

/** Telas exclusivas de Master/Administrador (não podem ser concedidas a operadores). */
export const TELAS_EXCLUSIVAS_ADMIN = [
  { rotulo: "Usuários e permissões", grupo: "Cadastros" },
  { rotulo: "Ajuste de saldo (inclusão e remoção manual)", grupo: "Cadastros" },
] as const;

export type Permissao = (typeof PERMISSOES)[number]["chave"];
export const CHAVES_PERMISSAO = PERMISSOES.map((p) => p.chave) as Permissao[];

/**
 * Usuários de Ponto de Cross: exclusivamente o painel do próprio Cross, recebimento/
 * conferência dos vales enviados pelos CDs, envio de retorno aos CDs vinculados e
 * lançamento de quebrados.
 */
export const PERMISSOES_CROSS: readonly Permissao[] = ["dashboard", "envio", "recebimento", "quebras"];

export type Perfil = "MASTER" | "ADMIN" | "OPERADOR";
export type UnidadeAcesso = { tipo: "CD" | "CROSS"; hub: boolean };
type ComAcesso = { perfil: Perfil; permissoes?: string[]; unidade?: UnidadeAcesso };

export const ROTULO_PERFIL: Record<Perfil, string> = {
  MASTER: "Master",
  ADMIN: "Administrador",
  OPERADOR: "Operador",
};

export const ehMaster = (u: { perfil: Perfil }) => u.perfil === "MASTER";
/** Administração: MASTER e ADMIN. */
export const ehAdmin = (u: { perfil: Perfil }) => u.perfil === "MASTER" || u.perfil === "ADMIN";
/** Usuário de Ponto de Cross (não administrador). */
export const ehUsuarioCross = (u: ComAcesso) => !ehAdmin(u) && u.unidade?.tipo === "CROSS";
/**
 * Acesso cruzado a várias unidades (operar em qualquer CD/Cross e ver os dados de todas):
 * exclusivo de Master e Administrador. Usuários comuns ficam na própria unidade.
 */
export const temVisaoGlobal = (u: ComAcesso) => ehAdmin(u);

/**
 * MASTER e ADMIN têm todas as telas; OPERADOR só as permissões marcadas. Usuários de
 * Ponto de Cross ficam limitados ao painel, envio, recebimento e lançar quebrado.
 */
export function tem(u: ComAcesso, p: Permissao): boolean {
  if (ehAdmin(u)) return true;
  if (ehUsuarioCross(u) && !PERMISSOES_CROSS.includes(p)) return false;
  return !!u.permissoes?.includes(p);
}

/** Tela inicial de cada permissão (para quem não tem acesso ao painel). */
const ROTA_INICIAL: Record<Permissao, string> = {
  dashboard: "/",
  envio: "/envio",
  recebimento: "/recebimento",
  quebras: "/avarias/quebras",
  reparo: "/avarias/recuperados",
  vales: "/vales/consulta",
  excluir_vale: "/vales/excluir",
  fornecedor: "/fornecedor/entrada",
  compras: "/pallets/adicionar",
  relatorios: "/relatorios",
  auditoria: "/auditoria",
  cadastros: "/cadastros/fornecedores",
  cds: "/cadastros/cds",
};

export function primeiraRota(u: ComAcesso): string {
  const p = CHAVES_PERMISSAO.find((c) => c !== "fornecedor" && c !== "reparo" && tem(u, c));
  return p ? ROTA_INICIAL[p] : ehUsuarioCross(u) ? "/conta" : "/avarias/descarte";
}
