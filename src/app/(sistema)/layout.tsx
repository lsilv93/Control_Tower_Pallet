import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { Breadcrumb } from "@/components/Breadcrumb";
import { CascaApp } from "@/components/CascaApp";
import { COOKIE_MENU } from "@/lib/menu";
import { Menu } from "@/components/Menu";
import { requireUsuario } from "@/lib/auth";
import { contarPendenciasDoUsuario } from "@/lib/ocorrencias";
import { temaAtual } from "@/lib/tema";

export const dynamic = "force-dynamic";

export default async function SistemaLayout({ children }: { children: React.ReactNode }) {
  const [usuario, tema, jar] = await Promise.all([requireUsuario(), temaAtual(), cookies()]);
  // Visão global sem unidade escolhida: modal obrigatório de seleção da unidade de operação.
  if (!usuario.cd && usuario.cds.length > 0) redirect("/selecionar-cd");
  const pendencias = await contarPendenciasDoUsuario(usuario);
  return (
    <CascaApp recolhidoInicial={jar.get(COOKIE_MENU)?.value === "rail"}>
      <Menu
        usuario={{ nome: usuario.nome, login: usuario.login, perfil: usuario.perfil, permissoes: usuario.permissoes, unidade: usuario.unidade, global: usuario.global }}
        cd={usuario.cd}
        pendencias={pendencias}
        podeTrocarCD={usuario.cds.length > 1}
        tema={tema}
      />
      <main id="conteudo" className="app-main">
        <div className="entrada mx-auto max-w-7xl px-[14px] py-6 sm:px-6 lg:px-8 lg:py-8">
          <Breadcrumb />
          {children}
        </div>
      </main>
    </CascaApp>
  );
}
