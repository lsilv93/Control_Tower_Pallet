import Link from "next/link";
import { ArrowUpFromLine, ClipboardCheck, FileClock, FileX, Hammer, MonitorPlay, Network, PackageOpen, PackagePlus, Recycle, Trash2, TriangleAlert, Truck, Warehouse } from "lucide-react";
import { AtualizacaoAutomatica } from "@/components/AtualizacaoAutomatica";
import { BotaoImprimir } from "@/components/BotaoImprimir";
import { BotaoTelaCheia } from "@/components/BotaoTelaCheia";
import { FiltroPeriodo } from "@/components/FiltroPeriodo";
import { HistoricoExclusoes } from "@/components/HistoricoExclusoes";
import { KanbanViagens } from "@/components/KanbanViagens";
import { UltimasMovimentacoes } from "@/components/UltimasMovimentacoes";
import { BarraComposicao } from "@/components/graficos/BarraComposicao";
import { GraficoFluxo } from "@/components/graficos/GraficoFluxo";
import { GraficoBarrasCross } from "@/components/graficos/GraficoBarrasCross";
import { GraficoRosca, type FatiaRosca } from "@/components/graficos/GraficoRosca";
import { PainelValesFornecedor } from "@/components/graficos/PainelValesFornecedor";
import { Cabecalho, FarolBadge, Indicador, LegendaFarol, Painel, Ponto, StatusBadge, Tabela, Vazio } from "@/components/ui";
import { redirect } from "next/navigation";
import { requireCD } from "@/lib/auth";
import { primeiraRota, tem } from "@/lib/permissoes";
import { obterSaldos, saldosPorConta } from "@/lib/conta";
import { acumuladoresEnvio, consolidacaoTransporte, enviosEmTransito, fluxo, granularidadePara, pendenciasPorFornecedor, posicaoUnidades, serieFluxo, totaisPorTipo, valesEmAberto } from "@/lib/consultas";
import { diaLocal, formatarData } from "@/lib/datas";
import { formatarNumero as n, numeroVale, rotuloStatusVale } from "@/lib/formatos";
import { filtroData, lerPeriodo } from "@/lib/periodo";
import { prisma } from "@/lib/prisma";
import { filtroAguardandoUsuario } from "@/lib/ocorrencias";
import { ArrowRight } from "lucide-react";

type Busca = { periodo?: string; dia?: string; ano?: string; semana?: string; mes?: string; de?: string; ate?: string; fornecedor?: string; aba?: string };
type Aba = "geral" | "viagens" | "movimentacao" | "fornecedores";

export default async function DashboardPage({ searchParams }: { searchParams: Promise<Busca> }) {
  const usuario = await requireCD();
  // Sem acesso ao Dashboard: vai para a primeira tela liberada ao usuário.
  if (!tem(usuario, "dashboard")) redirect(primeiraRota(usuario));
  const cd = usuario.cd;
  const busca = await searchParams;
  const hoje = diaLocal();
  // Filtros globais: período (Dia/Semana/Mês/Intervalo/Geral) e fornecedor.
  const periodo = lerPeriodo(busca, hoje);
  // Módulo de fornecedores só aparece quando liberado pelo Master na unidade.
  const moduloFornecedor = cd.recebimentoFornecedor;
  const fornecedores = moduloFornecedor ? await prisma.fornecedor.findMany({ select: { id: true, nome: true }, orderBy: { nome: "asc" } }) : [];
  const fornecedor = fornecedores.find((f) => f.id === busca.fornecedor);
  const fornecedorId = fornecedor?.id;
  const intervalo = { inicio: periodo.inicio, fim: periodo.fim };
  const granularidade = granularidadePara(periodo.inicio, periodo.fim);
  // Pontos de Cross acompanhados: visão global vê todos; um CD regional vê os seus; um Cross vê a si mesmo.
  const filtroCross = usuario.global ? {} : cd.tipo === "CROSS" ? { id: cd.id } : { cdsAtendidos: { some: { cdId: cd.id } } };
  const idsCross = (await prisma.centroDistribuicao.findMany({ where: { tipo: "CROSS", ativo: true, ...filtroCross }, select: { id: true } })).map((c) => c.id);

  const [divergentes, acumulado, aguardandoAcao, saldos, fluxoPeriodo, porTipo, serie, saldoAntes, pendencias, vales, excluidos, transporte, conferencias, posicaoCross, transito, valesTodos] = await Promise.all([
    // Kanban: vales já conferidos com divergência ainda em aberto (saem quando a ocorrência é encerrada).
    prisma.valePallet.findMany({
      where: { tipo: "ENVIO", status: "FINALIZADO", OR: [{ cdId: cd.id }, { unidadeId: cd.id }], conferencia: { ocorrencias: { some: { status: "PENDENTE" } } } },
      include: {
        cd: { select: { codigo: true } },
        unidade: { select: { codigo: true } },
        conferencia: {
          select: {
            numero: true,
            criadoEm: true,
            diferenca: true,
            ocorrencias: { where: { status: "PENDENTE" }, select: { numero: true, ocorrencia: true, quantidade: true, aguardando: { select: { codigo: true } } } },
          },
        },
      },
      orderBy: { criadoEm: "asc" },
      take: 30,
    }),
    acumuladoresEnvio(cd.id),
    prisma.valePallet.findMany({
      where: filtroAguardandoUsuario(usuario),
      include: { cd: { select: { codigo: true } }, unidade: { select: { codigo: true } }, aguardando: { select: { codigo: true } } },
      orderBy: { criadoEm: "asc" },
      take: 6,
    }),
    obterSaldos(cd.id),
    fluxo(cd.id, intervalo, fornecedorId),
    totaisPorTipo(cd.id, intervalo),
    serieFluxo(cd.id, intervalo, granularidade, fornecedorId),
    periodo.inicio ? saldosPorConta(prisma, cd.id, periodo.inicio) : null,
    moduloFornecedor ? pendenciasPorFornecedor(cd.id) : [],
    moduloFornecedor ? valesEmAberto(cd.id, fornecedorId ? { fornecedorId } : {}) : [],
    prisma.valePallet.count({ where: { cdId: cd.id, status: "CANCELADO", canceladoEm: filtroData(periodo), ...(fornecedorId ? { fornecedorId } : {}) } }),
    consolidacaoTransporte(cd.id, intervalo),
    prisma.conferencia.findMany({ where: { cdId: cd.id, criadoEm: filtroData(periodo) }, select: { diferenca: true } }),
    idsCross.length ? posicaoUnidades(idsCross) : [],
    enviosEmTransito({ OR: [{ cdId: cd.id }, { unidadeId: cd.id }] }),
    moduloFornecedor && fornecedorId ? valesEmAberto(cd.id) : null,
  ]);
  const saldoInicial = fornecedorId ? null : saldoAntes ? saldoAntes.VAZIOS + saldoAntes.QUEBRADOS : 0;
  const contagem = (f: string) => vales.filter((x) => x.farol === f).length;
  const sufixo = fornecedor ? ` · ${fornecedor.nome}` : "";
  const fisicos = saldos.vazios + saldos.quebrados;
  const faltasPeriodo = conferencias.reduce((s, c) => s + Math.max(0, -c.diferenca), 0);

  // ---- posição dos Pontos de Cross para os gráficos gerenciais ----
  const crosses = posicaoCross.filter((p) => p.vazios + p.quebrados > 0);
  const totalCross = crosses.reduce((s, p) => s + p.vazios + p.quebrados, 0);
  const barrasCross = crosses.map((p) => ({ id: p.unidade.id, codigo: p.unidade.codigo, nome: p.unidade.nome, saldo: p.vazios + p.quebrados, bons: p.vazios, quebrados: p.quebrados, aReceber: p.aReceber }));
  const fatiasCross = paraFatias(crosses.map((p) => ({ id: p.unidade.id, rotulo: p.unidade.codigo, valor: p.vazios + p.quebrados, detalhe: `${p.unidade.nome} · ${p.vazios} PBR · ${p.quebrados} quebrados` })));
  const fatiasFornecedor = paraFatias(pendencias.map((p) => ({ id: p.fornecedor.id, rotulo: p.fornecedor.nome, valor: p.total, detalhe: `${p.vales} vale(s)` })), 6);
  const abertos = valesTodos ?? vales;
  const faixa = (min: number, max: number) => abertos.filter((v) => v.idade >= min && v.idade <= max);
  const fatiasIdade: FatiaRosca[] = [
    { id: "verde", rotulo: "Em dia · até 19 dias", cor: "var(--viz-bom)", lista: faixa(0, 19) },
    { id: "amarelo", rotulo: "Atenção · 20 a 29 dias", cor: "var(--viz-alerta)", lista: faixa(20, 29) },
    { id: "vermelho", rotulo: "Crítico · 30 dias ou mais", cor: "var(--viz-critico)", lista: faixa(30, Number.MAX_SAFE_INTEGER) },
  ]
    .map((f) => ({ id: f.id, rotulo: f.rotulo, cor: f.cor, valor: f.lista.reduce((s, v) => s + v.quantidade, 0), detalhe: `${f.lista.length} vale(s)` }))
    .filter((f) => f.valor > 0);
  const tipoUnidade = cd.tipo === "CROSS" ? "Ponto de Cross" : cd.hub ? "CD Hub" : "CD";

  // Abas do Painel (padrão do Control Tower): cada aba concentra um assunto, sem rolagem longa.
  const abas: { id: Aba; rotulo: string }[] = [
    { id: "geral", rotulo: "Visão geral" },
    { id: "viagens", rotulo: `Viagens (${transito.length})` },
    { id: "movimentacao", rotulo: "Movimentação no período" },
    ...(moduloFornecedor ? [{ id: "fornecedores" as const, rotulo: "Fornecedores" }] : []),
  ];
  const aba: Aba = abas.some((a) => a.id === busca.aba) ? (busca.aba as Aba) : "geral";
  const hrefAba = (id: Aba) => {
    const q = new URLSearchParams(Object.entries(busca).filter(([k, v]) => k !== "aba" && typeof v === "string" && v) as [string, string][]);
    if (id !== "geral") q.set("aba", id);
    const t = q.toString();
    return t ? `/?${t}` : "/";
  };
  const comPeriodo = aba === "movimentacao" || aba === "fornecedores";

  return (
    <>
      <Cabecalho
        titulo={`Painel · ${tipoUnidade} ${cd.codigo}`}
        descricao={`${cd.nome} · Pallets PBR e Pallets Quebrados em tempo real, viagens, movimentação do período e fornecedores. Visão consolidada na Torre de Controle.`}
      >
        <span className="flex flex-wrap items-center gap-3 print:hidden" data-no-print>
          <AtualizacaoAutomatica />
          <Link href="/tv" className="btn-secondary" target="_blank" data-testid="link-tv">
            <MonitorPlay className="h-4 w-4" /> Torre de Controle (TV)
          </Link>
          <BotaoImprimir />
          <BotaoTelaCheia />
        </span>
      </Cabecalho>

      <nav className="abas mb-6 print:hidden" role="tablist" aria-label="Seções do Painel" data-testid="abas-painel">
        {abas.map((a) => (
          <Link
            key={a.id}
            href={hrefAba(a.id)}
            scroll={false}
            role="tab"
            aria-selected={aba === a.id}
            className={aba === a.id ? "aba aba-ativa" : "aba"}
            data-testid={`aba-${a.id}`}
          >
            {a.rotulo}
          </Link>
        ))}
      </nav>

      {comPeriodo && (
        <FiltroPeriodo
          key={JSON.stringify(periodo) + (fornecedorId ?? "")}
          rotulo={periodo.rotulo + sufixo}
          anoAtual={Number(hoje.slice(0, 4))}
          atual={{ tipo: periodo.tipo, dia: periodo.dia, ano: periodo.ano, semana: periodo.semana, mes: periodo.mes, de: periodo.de, ate: periodo.ate }}
          fornecedores={moduloFornecedor ? fornecedores : undefined}
          fornecedor={fornecedorId}
        />
      )}

      {aba === "geral" && (
        <>
      {/* KPIs superiores · posição atual da unidade */}
      <div className="entrada grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 xl:grid-cols-5" data-testid="cards-saldos">
        <Kpi titulo="Pallets PBR" valor={saldos.vazios} legenda="Estoque disponível" icone={Warehouse} cor="lima" testid="saldo-vazios" className="col-span-2 sm:col-span-1">
          <BarraComposicao
            itens={[
              { rotulo: "Pallets PBR", valor: saldos.vazios, cor: "var(--viz-vazios)" },
              { rotulo: "Pallets Quebrados", valor: saldos.quebrados, cor: "var(--viz-quebrados)" },
            ]}
          />
        </Kpi>
        <Kpi titulo="Pallets Quebrados" valor={saldos.quebrados} legenda={cd.hub ? "Aguardando conserto" : "Enviar ao CDJC para conserto"} icone={Hammer} cor="ouro" testid="saldo-quebrados" rodape={`${fisicos ? Math.round((saldos.quebrados / fisicos) * 100) : 0}% do estoque físico`} />
        <Kpi titulo="Em trânsito" valor={saldos.transito} legenda="Enviados, aguardando conferência" icone={Truck} cor="neutro" testid="saldo-transito" rodape={`${transito.filter((v) => v.cdId === cd.id).length} vale(s) de envio`} />
        <Kpi titulo="A receber" valor={saldos.aReceber} legenda="Vales destinados a esta unidade" icone={PackageOpen} cor="neutro" testid="saldo-a-receber" rodape={`${saldos.valesAReceber} vale(s) para conferir`} />
        <Kpi titulo="Faltas em aberto" valor={saldos.ocorrencias} legenda="Ocorrências a apurar" icone={TriangleAlert} cor="erro" testid="saldo-ocorrencias" rodape={`${saldos.ocorrenciasAbertas} ocorrência(s) envolvendo a unidade`} />
      </div>

      {cd.tipo === "CD" && (
        <div className="mt-3 grid grid-cols-2 gap-3 sm:gap-4" data-testid="acumuladores-envio">
          <Indicador titulo="Total de Pallets Enviados para Cross" valor={n(acumulado.paraCross)} detalhe="remessas sem consumo do estoque" icone={<Truck className="h-5 w-5" />} cor="neutro" />
          <Indicador titulo="Total de Pallets Enviados para CDs" valor={n(acumulado.paraCds)} detalhe={`saem do estoque de ${cd.codigo}`} icone={<ArrowUpFromLine className="h-5 w-5" />} cor="neutro" />
        </div>
      )}

      {/* Ocorrências que exigem ação do usuário */}
      <div className="mt-6">
        <Painel
          titulo={
            <span className="flex items-center gap-2">
              <TriangleAlert className={aguardandoAcao.length ? "h-4 w-4 text-erro" : "h-4 w-4 text-lima"} /> Ocorrências aguardando sua ação
            </span>
          }
          acoes={<Link href="/ocorrencias?f=acao" className="text-[11px] font-semibold text-lima hover:underline">Abrir ocorrências</Link>}
        >
          {aguardandoAcao.length === 0 ? (
            <p className="poco px-4 py-3 text-[12px] text-t3" data-testid="widget-ocorrencias">Nenhuma divergência aguardando a sua resposta.</p>
          ) : (
            <ul className="grid gap-2 md:grid-cols-2 xl:grid-cols-3" data-testid="widget-ocorrencias">
              {aguardandoAcao.map((o) => (
                <li key={o.id}>
                  <Link href="/ocorrencias?f=acao" className="poco flex items-center gap-3 px-4 py-3 transition hover:ring-1 hover:ring-erro/50">
                    <span className={o.ocorrencia === "FALTA" ? "pill text-erro bg-erro/10" : "pill text-t2 bg-t2/10"}>{o.ocorrencia === "FALTA" ? "Falta" : "Sobra"}</span>
                    <span className="min-w-0 flex-1">
                      <span className="num block text-[12px] font-semibold text-t1">{numeroVale(o.numero, "OCORRENCIA")}</span>
                      <span className="num flex items-center gap-1 text-[11px] text-t4">
                        {o.cd.codigo} <ArrowRight className="h-3 w-3" /> {o.unidade?.codigo} · aguardando {o.aguardando?.codigo}
                      </span>
                    </span>
                    <span className="num text-[18px] font-semibold text-t1">{n(o.quantidade)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Painel>
      </div>

      {/* Gráficos gerenciais · Pontos de Cross */}
      {idsCross.length > 0 && cd.tipo !== "CROSS" && (
        <div className="mt-6 grid gap-6 xl:grid-cols-5">
          <Painel
            className="xl:col-span-3"
            titulo={<span className="flex items-center gap-2"><Network className="h-4 w-4 text-lima" /> Estoque por Ponto de Cross{usuario.global ? "" : ` (região ${cd.codigo})`}</span>}
            acoes={<span className="num text-[12px] font-semibold text-t1">Total {n(totalCross)} pallets</span>}
          >
            <GraficoBarrasCross dados={barrasCross} />
          </Painel>
          <Painel
            className="xl:col-span-2"
            titulo={<span className="flex items-center gap-2"><Network className="h-4 w-4 text-lima" /> Participação de cada Cross</span>}
            acoes={<span className="text-[11px] text-t3">% do estoque em Cross</span>}
          >
            <GraficoRosca dados={fatiasCross} rotuloTotal="pallets em Cross" vazio="Nenhum pallet em estoque nos Pontos de Cross." />
          </Painel>
        </div>
      )}

        </>
      )}

      {aba === "viagens" && (
        <>
      <Painel
        titulo={<span className="flex items-center gap-2"><Truck className="h-4 w-4 text-lima" /> Acompanhamento de viagens · {cd.codigo}</span>}
        acoes={
          <span className="flex flex-wrap items-center gap-3 text-[11px]">
            <span className="num text-t3">{transito.length} em viagem · {divergentes.length} com divergência</span>
            <Link href="/recebimento" className="font-semibold text-lima hover:underline">Conferir recebimento</Link>
          </span>
        }
      >
        <KanbanViagens viagens={transito} divergentes={divergentes} cdAtual={cd.id} agora={Date.now()} />
      </Painel>

        </>
      )}

      {aba === "movimentacao" && (
        <>
      {/* Indicadores do período */}
      <h2 className="secao mb-3 flex items-center gap-2">Movimentação no período · {periodo.rotulo}</h2>
      <div className="entrada grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-5">
        {moduloFornecedor ? (
          <Indicador titulo="Entradas de fornecedor" valor={n(porTipo("RECEBIMENTO_FORNECEDOR"))} detalhe={periodo.rotulo} icone={<PackagePlus className="h-5 w-5" />} />
        ) : (
          <Indicador titulo="Inclusões / compras" valor={n(porTipo("INCLUSAO_MANUAL") + porTipo("COMPRA"))} detalhe={periodo.rotulo} icone={<PackagePlus className="h-5 w-5" />} />
        )}
        <Indicador titulo="Enviados" valor={n(porTipo("ENVIO"))} detalhe={periodo.rotulo} cor="neutro" icone={<ArrowUpFromLine className="h-5 w-5" />} />
        <Indicador
          titulo="Recebidos (conferidos)"
          valor={n(porTipo("RECEBIMENTO") + porTipo("SOBRA"))}
          detalhe={`${conferencias.length} conferência(s) · falta ${n(faltasPeriodo)}`}
          cor={faltasPeriodo ? "erro" : "lima"}
          icone={<ClipboardCheck className="h-5 w-5" />}
        />
        <Indicador titulo="Recuperados (reparo)" valor={n(porTipo("RECUPERADO"))} detalhe={periodo.rotulo} cor="lima" icone={<Recycle className="h-5 w-5" />} />
        <Indicador
          titulo="Descartados / destruídos"
          valor={n(porTipo("DESCARTE") + porTipo("CANIBALIZACAO"))}
          detalhe={`${n(porTipo("CANIBALIZACAO"))} usado(s) em reparo`}
          cor="erro"
          icone={<Trash2 className="h-5 w-5" />}
        />
      </div>

      {/* Consolidação por transportadora */}
      <div className="mt-6">
        <Painel
          titulo={<span className="flex items-center gap-2"><Truck className="h-4 w-4 text-lima" /> Consolidação por transportadora</span>}
          acoes={<span className="text-[11px] text-t3">{periodo.rotulo}</span>}
        >
          {transporte.length === 0 ? (
            <Vazio>Nenhuma movimentação com transportadora no período.</Vazio>
          ) : (
            <Tabela className="max-h-[24rem] overflow-auto">
              <table className="tabela" data-testid="tabela-transporte">
                <thead className="sticky top-0">
                  <tr>
                    <th>Transportadora</th><th className="text-right">Operações</th>
                    <th className="text-right">Recebidos (fornecedor)</th><th className="text-right">Enviados</th>
                    <th className="text-right">Conferidos</th><th className="text-right">Faltas</th>
                  </tr>
                </thead>
                <tbody>
                  {transporte.map((t) => (
                    <tr key={t.transportadora}>
                      <td className="font-medium text-t1">{t.transportadora}</td>
                      <td className="num text-right">{t.operacoes}</td>
                      <td className="num text-right">{n(t.recebidosFornecedor)}</td>
                      <td className="num text-right">{n(t.enviados)}</td>
                      <td className="num text-right text-lima">{n(t.conferidos)}</td>
                      <td className={`num text-right font-semibold ${t.faltas ? "text-erro" : "text-t3"}`}>{n(t.faltas)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Tabela>
          )}
        </Painel>
      </div>

      {/* Extrato dos estoques físicos */}
      <div className="mt-6">
        <Painel titulo={`Extrato dos estoques físicos (Pallets PBR + Pallets Quebrados) · entradas x saídas${sufixo}`} acoes={<span className="text-[11px] text-t3">{periodo.rotulo} · por {granularidade}</span>}>
          <GraficoFluxo serie={serie} granularidade={granularidade} saldoInicial={saldoInicial} />
          <p className="mt-3 text-[11px] text-t3">
            Entradas: recebimentos conferidos, sobras, compras e inclusões. Saídas: envios, descartes e remoções.
            {fluxoPeriodo.transferencias > 0 && <> Quebras e consertos no período: <strong className="num text-t1">{n(fluxoPeriodo.transferencias)}</strong> (não alteram o total).</>}
          </p>
        </Painel>
      </div>

      <div className="mt-6">
        <HistoricoExclusoes cdId={cd.id} limite={10} inicio={periodo.inicio} fim={periodo.fim} titulo={`Vales cancelados (excluídos) · ${periodo.rotulo}`} />
      </div>
      <div className="mt-6">
        <UltimasMovimentacoes cdId={cd.id} inicio={periodo.inicio} fim={periodo.fim} fornecedorId={fornecedorId} titulo={`Últimas movimentações · ${periodo.rotulo}${sufixo}`} />
      </div>
        </>
      )}

      {aba === "fornecedores" && moduloFornecedor && (
        <>
      {moduloFornecedor && (
          <Painel
            titulo={<span className="flex items-center gap-2"><FileClock className="h-4 w-4 text-lima" /> Vales pendentes de fornecedores</span>}
            acoes={<span className="num text-[12px] font-semibold text-t1">{n(saldos.fornecedores)} pallets</span>}
          >
            <PainelValesFornecedor porFornecedor={fatiasFornecedor} porIdade={fatiasIdade} />
          </Painel>
        )}

      {moduloFornecedor && (
        <>
      {/* Farol Vale-pallet */}
      <div className="mt-6">
        <Painel
          titulo={<span className="flex items-center gap-2"><TriangleAlert className="h-4 w-4 text-ouro" /> Farol Vale-pallet (fornecedores){sufixo}</span>}
          acoes={
            <span className="num flex items-center gap-3 text-[11px] text-t2">
              {(["VERMELHO", "AMARELO", "VERDE"] as const).map((f) => (
                <span key={f} className="inline-flex items-center gap-1.5"><Ponto farol={f} /> {contagem(f)}</span>
              ))}
              <span className="inline-flex items-center gap-1.5 text-t3"><FileX className="h-3.5 w-3.5" /> {n(excluidos)} cancelado(s)</span>
            </span>
          }
        >
          {vales.length === 0 ? (
            <Vazio>Nenhum vale-pallet de fornecedor pendente de devolução.</Vazio>
          ) : (
            <div className="poco max-h-[24rem] overflow-auto">
              <table className="tabela">
                <thead className="sticky top-0">
                  <tr><th>Farol</th><th>Vale</th><th>Fornecedor</th><th>Idade</th><th className="text-right">Qtd.</th><th>Status</th></tr>
                </thead>
                <tbody>
                  {[...vales].sort((a, b) => b.idade - a.idade).map((v) => (
                    <tr key={v.id}>
                      <td><FarolBadge farol={v.farol} /></td>
                      <td><Link prefetch={false} href={`/vales/${v.id}`} className="num font-semibold text-lima hover:underline">{numeroVale(v.numero, v.tipo)}</Link></td>
                      <td className="max-w-[14rem] truncate" title={v.fornecedor?.nome}>{v.fornecedor?.nome ?? "—"}</td>
                      <td className="tabular-nums">
                        <p className="font-semibold">{v.idade} dia(s)</p>
                        <p className="text-[11px] text-t4">{formatarData(v.criadoEm)}</p>
                      </td>
                      <td className="text-right font-semibold tabular-nums">{n(v.quantidade)}</td>
                      <td><StatusBadge status={v.status} rotulo={rotuloStatusVale[v.status]} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <LegendaFarol itens={[["VERMELHO", "30 dias ou mais"], ["AMARELO", "20 a 29 dias"], ["VERDE", "menos de 20 dias"]]} />
        </Painel>
      </div>

        </>
      )}

        </>
      )}
    </>
  );
}

const CORES = ["var(--viz-cat-1)", "var(--viz-cat-2)", "var(--viz-cat-3)", "var(--viz-cat-4)", "var(--viz-cat-5)", "var(--viz-cat-6)", "var(--viz-cat-7)"];

/**
 * Fatias da rosca: as maiores (até `maximo`) e o restante somado em "Outros". A cor
 * segue a entidade (ordem alfabética do rótulo entre as exibidas), não a posição no ranking.
 */
function paraFatias(itens: { id: string; rotulo: string; valor: number; detalhe?: string }[], maximo = 7): FatiaRosca[] {
  const ordenados = [...itens].filter((i) => i.valor > 0).sort((a, b) => b.valor - a.valor);
  const exibidos = ordenados.length > maximo ? ordenados.slice(0, maximo - 1) : ordenados;
  const resto = ordenados.slice(exibidos.length);
  const cor = new Map([...exibidos].sort((a, b) => a.rotulo.localeCompare(b.rotulo, "pt-BR")).map((i, k) => [i.id, CORES[k]]));
  const fatias: FatiaRosca[] = exibidos.map((i) => ({ ...i, cor: cor.get(i.id)! }));
  if (resto.length) {
    fatias.push({ id: "outros", rotulo: `Outros (${resto.length})`, valor: resto.reduce((s, i) => s + i.valor, 0), cor: "var(--viz-outros)" });
  }
  return fatias;
}

const CORES_KPI = { lima: "text-lima", ouro: "text-ouro", erro: "text-erro", neutro: "text-t1" } as const;

/** KPI compacto: ícone em poço, rótulo, valor em destaque e legenda curta. */
function Kpi({
  titulo,
  valor,
  legenda,
  icone: Icone,
  cor,
  rodape,
  testid,
  className,
  children,
}: {
  titulo: string;
  valor: number;
  legenda: string;
  icone: typeof Warehouse;
  cor: keyof typeof CORES_KPI;
  rodape?: string;
  testid?: string;
  className?: string;
  children?: React.ReactNode;
}) {
  return (
    <section className={`card-sm relative flex min-w-0 flex-col overflow-hidden p-4 sm:p-5 ${className ?? ""}`}>
      <Icone className={`pointer-events-none absolute -bottom-5 -right-4 h-28 w-28 opacity-[0.06] ${CORES_KPI[cor]}`} aria-hidden />
      <div className="mb-3 flex items-center gap-3">
        <span className={`poco hidden h-10 w-10 flex-none items-center justify-center !rounded-2xl sm:flex ${CORES_KPI[cor]}`}>
          <Icone className="h-5 w-5" />
        </span>
        <div className="min-w-0">
          <p className="text-[10px] font-semibold uppercase leading-tight tracking-[0.12em] text-t3">{titulo}</p>
          <p className="mt-0.5 text-[11px] leading-tight text-t4">{legenda}</p>
        </div>
      </div>
      <p className={`num text-[28px] font-semibold leading-none sm:text-[34px] ${cor === "lima" ? "text-lima" : "text-t1"}`} data-testid={testid}>{n(valor)}</p>
      <p className="mt-1 text-[11px] text-t3">pallets</p>
      {children && <div className="mt-3">{children}</div>}
      {rodape && <p className="mt-auto pt-3 text-[11px] text-t3">{rodape}</p>}
    </section>
  );
}
