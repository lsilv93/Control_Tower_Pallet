// Estrutura do menu lateral no padrão do Control Tower: títulos macro (recolhíveis), itens
// com rótulo curto e ícone, e as regras de visibilidade pela matriz de permissões do usuário.
// Usado pelo menu e pelo indicador "você está em" (breadcrumb).
import {
  ArrowUpFromLine,
  Building2,
  CalendarCheck,
  ClipboardCheck,
  ClipboardList,
  Factory,
  FileSearch,
  FileSpreadsheet,
  FileX,
  Hammer,
  LayoutDashboard,
  MonitorPlay,
  Network,
  PackagePlus,
  Recycle,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
  TriangleAlert,
  Truck,
  Users,
  type LucideIcon,
} from "lucide-react";
import { ehAdmin, ehMaster, ehUsuarioCross, tem, type Perfil, type Permissao, type UnidadeAcesso } from "./permissoes";

/** Cookie com o estado do menu lateral (completo × recolhido), lido no servidor para não "piscar". */
export const COOKIE_MENU = "ctp_menu";

export type ItemMenu = {
  href: string;
  /** Rótulo curto exibido no menu e no breadcrumb. */
  rotulo: string;
  icone: LucideIcon;
  permissao?: Permissao;
  somente?: "admin" | "master";
  /** hub: só no CD Hub; fornecedor: módulo liberado na unidade; naoCross: fora do escopo do usuário de Cross. */
  requer?: "hub" | "fornecedor" | "naoCross";
  /** Rotas com mesmo prefixo que NÃO pertencem a este item (ex.: /vales × /vales/consulta). */
  exato?: boolean;
};
export type Macro = { id: string; titulo: string; itens: ItemMenu[] };

export const MENU: Macro[] = [
  {
    id: "geral",
    titulo: "Visão geral",
    itens: [
      { href: "/", rotulo: "Painel", icone: LayoutDashboard, permissao: "dashboard", exato: true },
      { href: "/tv", rotulo: "Torre de Controle (TV)", icone: MonitorPlay },
      { href: "/relatorios", rotulo: "Relatórios", icone: FileSpreadsheet, permissao: "relatorios" },
    ],
  },
  {
    id: "movimentacao",
    titulo: "Movimentação",
    itens: [
      { href: "/envio", rotulo: "Envio de Pallets", icone: ArrowUpFromLine, permissao: "envio" },
      { href: "/recebimento", rotulo: "Recebimento / Conferência", icone: ClipboardCheck, permissao: "recebimento" },
      { href: "/ocorrencias", rotulo: "Ocorrências", icone: TriangleAlert },
    ],
  },
  {
    id: "avarias",
    titulo: "Avarias",
    itens: [
      { href: "/avarias/quebras", rotulo: "Lançar Quebrado", icone: Hammer, permissao: "quebras" },
      { href: "/avarias/recuperados", rotulo: "Conserto / Reparo", icone: Recycle, permissao: "reparo", requer: "hub" },
      { href: "/avarias/descarte", rotulo: "Descarte", icone: Trash2, requer: "naoCross" },
    ],
  },
  {
    id: "vales",
    titulo: "Fornecedor & Vales",
    itens: [
      { href: "/fornecedor/entrada", rotulo: "Recebimento Pallet Fornecedor", icone: PackagePlus, permissao: "fornecedor", requer: "fornecedor" },
      { href: "/vales/consulta", rotulo: "Consulta de Vales", icone: FileSearch, permissao: "vales" },
      { href: "/vales", rotulo: "Agendar Retirada", icone: ClipboardList, permissao: "fornecedor", requer: "fornecedor", exato: true },
      { href: "/agendas", rotulo: "Baixa de Pagamento", icone: CalendarCheck, permissao: "fornecedor", requer: "fornecedor" },
      { href: "/vales/excluir", rotulo: "Excluir Vale", icone: FileX, permissao: "excluir_vale" },
    ],
  },
  {
    id: "cadastros",
    titulo: "Cadastros e governança",
    itens: [
      { href: "/cadastros/usuarios", rotulo: "Usuários e Permissões", icone: Users, somente: "admin" },
      { href: "/cadastros/transportadoras", rotulo: "Transportadoras", icone: Truck, permissao: "cadastros" },
      { href: "/cadastros/fornecedores", rotulo: "Fornecedores", icone: Factory, permissao: "cadastros" },
      { href: "/cadastros/cds", rotulo: "Centros de Distribuição", icone: Building2, permissao: "cds" },
      { href: "/cadastros/cross", rotulo: "Pontos de Cross", icone: Network, permissao: "cds" },
      { href: "/estoque/inclusao", rotulo: "Ajuste de Saldo (Admin)", icone: SlidersHorizontal, somente: "admin" },
      { href: "/auditoria", rotulo: "Auditoria", icone: ShieldCheck, permissao: "auditoria" },
    ],
  },
];

export type UsuarioMenu = { nome: string; login: string; perfil: Perfil; permissoes: string[]; unidade: UnidadeAcesso; global: boolean };
export type CDMenu = { codigo: string; nome: string; tipo: "CD" | "CROSS"; hub: boolean; recebimentoFornecedor: boolean };

/** O item aparece só se o usuário tem a permissão da tela (e a unidade atende ao requisito). */
export function itemVisivel(i: ItemMenu, u: UsuarioMenu, cd: CDMenu | null) {
  if (i.somente === "master" && !ehMaster(u)) return false;
  if (i.somente === "admin" && !ehAdmin(u)) return false;
  if (i.permissao && !tem(u, i.permissao)) return false;
  if (i.requer === "hub" && !cd?.hub) return false;
  if (i.requer === "fornecedor" && !cd?.recebimentoFornecedor) return false;
  if (i.requer === "naoCross" && ehUsuarioCross(u)) return false;
  return true;
}

/** Macros com os itens liberados ao usuário (macros vazios somem do menu). */
export function menuDoUsuario(u: UsuarioMenu, cd: CDMenu | null): Macro[] {
  return MENU.map((m) => ({ ...m, itens: m.itens.filter((i) => itemVisivel(i, u, cd)) })).filter((m) => m.itens.length > 0);
}

/** Item ativo para o caminho: o prefixo mais específico vence (ex.: /vales/consulta antes de /vales). */
export function itemAtivo(caminho: string, macros: Macro[] = MENU): { item: ItemMenu; macro: Macro } | null {
  let melhor: { item: ItemMenu; macro: Macro } | null = null;
  for (const macro of macros) {
    for (const item of macro.itens) {
      const casa = item.exato ? caminho === item.href : caminho === item.href || caminho.startsWith(item.href + "/");
      if (casa && (!melhor || item.href.length > melhor.item.href.length)) melhor = { item, macro };
    }
  }
  return melhor;
}
