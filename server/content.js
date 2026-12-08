'use strict';
/**
 * Real, publicly sourced content about Chico KGL (biography + news).
 * Texts are original summaries written for the portal; every news item links
 * to its public source. Edit freely in the admin panel after install.
 */

const src = (url, name) => `<p><em>Fonte: <a href="${url}" target="_blank" rel="noopener">${name}</a></em></p>`;

const ABOUT = {
  story: '<p>Francisco Grimaldi de Lima, o <strong>Chico KGL</strong>, nasceu em 15 de fevereiro de 1964, em Alexandria, no Rio Grande do Norte. Terceiro de dez irmãos, deixou o sertão potiguar em 1982, aos 18 anos, rumo a Praia Grande (SP), onde trabalhou como zelador, servente de pedreiro e eletricista.</p><p>Em 1999 escolheu Rio Verde para viver. Comprou uma casa e abriu um pequeno mercado no Bairro Martins, que cresceu e virou o Supermercado KGL — nome formado pelas iniciais da esposa, Kalina, e das filhas, Geovana e Lara. Foi do balcão do mercado, ouvindo os vizinhos, que nasceram o apelido e a vocação para a vida pública.</p>',
  experience: '<ul><li><strong>Vereador de Rio Verde</strong> (2025–2028), 2º Secretário da Mesa Diretora da Câmara Municipal.</li><li><strong>Deputado Estadual de Goiás</strong> (2019–2022), integrante da Comissão de Meio Ambiente da Assembleia Legislativa.</li><li><strong>Secretário de Articulação Política</strong> da Assembleia Legislativa de Goiás.</li><li><strong>Vice-prefeito de Rio Verde</strong> (2017–2018), à frente da Secretaria de Ação Urbana.</li><li><strong>Empresário do comércio</strong>, fundador do Supermercado KGL.</li><li>Presidente da <strong>Associação dos Tenistas de Rio Verde</strong>, responsável pelo projeto social +Tênis para crianças.</li></ul>',
  trajectory: '<p>A primeira disputa eleitoral foi em 2014, para deputado estadual, quando recebeu cerca de 7,5 mil votos. Em 2016 foi eleito vice-prefeito de Rio Verde na chapa de Paulo do Vale e assumiu a Secretaria de Ação Urbana.</p><p>Em 2018 chegou à Assembleia Legislativa de Goiás com <strong>37.048 votos</strong> — mais de 32 mil deles em Rio Verde. No mandato, defendeu a inclusão das pessoas com deficiência e com Transtorno do Espectro Autista (TEA), com destaque para o <strong>Estatuto da Pessoa com Deficiência de Goiás</strong> (Lei nº 20.638) e a lei que garante a crianças com TEA atendimento multiprofissional gratuito no SUS (Lei nº 21.769). Também propôs reduzir o ICMS de cooperativas de reciclagem e a gratuidade no transporte coletivo para pessoas autistas.</p><p>Em 2024 voltou às urnas em Rio Verde e foi eleito vereador pelo PL com <strong>1.265 votos</strong>, o mais votado do partido. Na Câmara Municipal, integra a Mesa Diretora como 2º Secretário.</p>',
  values: [
    { title: 'Inclusão', text: 'Pessoas com deficiência e com autismo no centro das políticas públicas.' },
    { title: 'Trabalho', text: 'Quem começou como servente de pedreiro sabe o valor de cada emprego gerado.' },
    { title: 'Fiscalização', text: 'Acompanhar de perto o uso do dinheiro público e cobrar resultados.' },
    { title: 'Proximidade', text: 'Ouvir os bairros e transformar as demandas em ação na Câmara.' },
  ],
  timeline: [
    { year: '1964', title: 'Nasce em Alexandria (RN)', text: 'Terceiro de dez filhos, no sertão do Rio Grande do Norte.' },
    { year: '1982', title: 'Parte para São Paulo', text: 'Aos 18 anos, trabalha como zelador, servente de pedreiro e eletricista em Praia Grande.' },
    { year: '1999', title: 'Chega a Rio Verde', text: 'Abre um pequeno mercado no Bairro Martins, origem do Supermercado KGL.' },
    { year: '2014', title: 'Primeira eleição', text: 'Candidato a deputado estadual, recebe cerca de 7,5 mil votos.' },
    { year: '2016', title: 'Vice-prefeito de Rio Verde', text: 'Eleito na chapa de Paulo do Vale; assume a Secretaria de Ação Urbana.' },
    { year: '2018', title: 'Deputado estadual', text: 'Eleito com 37.048 votos, um dos mais votados de Goiás.' },
    { year: '2019', title: 'Posse na Alego', text: 'Atuação voltada a pessoas com deficiência, autismo, meio ambiente e geração de empregos.' },
    { year: '2024', title: 'Eleito vereador', text: '1.265 votos pelo PL, o mais votado do partido em Rio Verde.' },
    { year: '2025', title: 'Mandato na Câmara', text: 'Toma posse na 20ª Legislatura e assume a 2ª Secretaria da Mesa Diretora.' },
    { year: '2026', title: 'Honra ao Mérito', text: 'Recebe diploma da Câmara pelo trabalho social com o projeto +Tênis.' },
  ],
};

const COVER = { retrato: '/uploads/chico-retrato.webp', tribuna1: '/uploads/chico-tribuna-1.webp', tribuna2: '/uploads/chico-tribuna-2.webp' };

const NEWS = [
  {
    title: 'Chico KGL recebe Diploma de Honra ao Mérito na Câmara de Rio Verde',
    summary: 'Homenagem reconhece o trabalho social do vereador à frente da Associação dos Tenistas, que mantém o projeto +Tênis para crianças.',
    category: 'Mandato', publish_at: '2026-03-01T10:00', featured: 1, cover: COVER.retrato,
    content: '<p>Em sessão solene realizada em 26 de fevereiro de 2026, a Câmara Municipal de Rio Verde entregou títulos e diplomas a pessoas que se destacaram no município. Entre os homenageados estava o vereador <strong>Chico KGL</strong>, que recebeu o Diploma de Honra ao Mérito.</p><p>A honraria, proposta pelo ex-vereador Sargento Ubiratan, reconhece a atuação de Chico como presidente da Associação dos Tenistas de Rio Verde, entidade responsável pelo projeto social <strong>+Tênis</strong>, que leva a prática esportiva a crianças da cidade.</p>' + src('https://rioverde.go.leg.br/noite-de-reconhecimento-marca-entrega-de-titulos-e-diplomas-na-camara-de-rio-verde/', 'Câmara Municipal de Rio Verde'),
  },
  {
    title: 'Chico KGL é eleito vereador de Rio Verde com 1.265 votos',
    summary: 'Ex-deputado estadual foi o candidato mais votado do PL e integra a 20ª Legislatura da Câmara Municipal, de 2025 a 2028.',
    category: 'Eleições', publish_at: '2024-10-07T09:00', cover: COVER.tribuna2,
    content: '<p>Rio Verde conheceu em 6 de outubro de 2024 os 21 vereadores da 20ª Legislatura da Câmara Municipal. <strong>Chico KGL</strong> foi eleito pelo PL com <strong>1.265 votos</strong>, o melhor desempenho do partido no município.</p><p>O mandato começou em 1º de janeiro de 2025 e vai até 31 de dezembro de 2028. Na Câmara, Chico passou a ocupar o cargo de 2º Secretário da Mesa Diretora.</p><p>Antes de chegar ao Legislativo municipal, Chico foi vice-prefeito de Rio Verde e deputado estadual por Goiás entre 2019 e 2022.</p>' + src('https://rioverde.go.leg.br/nova-composicao-da-camara-de-rio-verde-e-eleita-para-a-20a-legislatura/', 'Câmara Municipal de Rio Verde'),
  },
  {
    title: 'Projeto de Chico KGL propõe transporte coletivo gratuito para pessoas com autismo',
    summary: 'Na Assembleia Legislativa, o então deputado propôs estender às pessoas com TEA a isenção tarifária já garantida às pessoas com deficiência.',
    category: 'Inclusão', publish_at: '2021-10-14T18:00', cover: COVER.tribuna1,
    content: '<p>Em outubro de 2021, o então deputado estadual <strong>Chico KGL</strong> apresentou na Assembleia Legislativa de Goiás um projeto de lei para garantir gratuidade no transporte coletivo às pessoas com <strong>Transtorno do Espectro Autista (TEA)</strong>.</p><p>A proposta acrescenta um parágrafo à Lei estadual nº 13.898/2001, que já assegura isenção tarifária às pessoas com deficiência. Segundo o deputado, muitos direitos das pessoas autistas já existem no papel, mas não chegam à prática por falta de informação — e a mudança deixaria a regra explícita.</p><p>A inclusão de pessoas com deficiência e autismo foi uma das marcas do mandato, que também participou da criação do Estatuto da Pessoa com Deficiência de Goiás.</p>' + src('https://ohoje.com/2021/10/14/deputado-goiano-propoe-beneficio-de-gratuidade-no-transporte-publico-as-pessoas-com-autismo/', 'Jornal O Hoje'),
  },
  {
    title: 'Chico KGL defende redução do ICMS para cooperativas de reciclagem',
    summary: 'Proposta do deputado buscava aliviar a carga tributária de catadores e cooperativas, além de reforçar a pauta da pessoa com deficiência.',
    category: 'Meio ambiente', publish_at: '2020-10-15T10:00', cover: COVER.tribuna1,
    content: '<p>Integrante da Comissão de Meio Ambiente da Assembleia Legislativa, o deputado <strong>Chico KGL</strong> apresentou projeto de lei para reduzir o ICMS cobrado das <strong>cooperativas de reciclagem</strong> e de catadores de papel. A ideia é fortalecer quem tira o sustento da coleta seletiva e, ao mesmo tempo, ajudar as cidades a destinar melhor o lixo.</p><p>Na mesma ocasião, o parlamentar destacou o Estatuto da Pessoa com Deficiência de Goiás, sancionado com reserva de 10% das vagas do serviço público estadual para pessoas com deficiência, e lembrou a proposta de incluir o <strong>Dia do Nordestino</strong> (8 de outubro) no calendário oficial de Goiás.</p>' + src('https://goias.gov.br/abc/deputado-chico-kgl-defende-reducao-de-icms-para-as-cooperativas-de-reciclagem-de-lixo/', 'Agência Brasil Central'),
  },
  {
    title: 'Assembleia propõe título de cidadão goiano a Chico KGL',
    summary: 'Potiguar de Alexandria, Chico chegou a Rio Verde em 1999 e construiu na cidade sua vida empresarial e política.',
    category: 'Trajetória', publish_at: '2019-08-22T09:00', cover: COVER.retrato,
    content: '<p>Em sessão de 15 de agosto de 2019, a Assembleia Legislativa de Goiás recebeu projeto do deputado Paulo Trabalho que concede o <strong>título de cidadão goiano</strong> ao deputado <strong>Chico KGL</strong>.</p><p>Nascido em Alexandria (RN), Chico deixou o Nordeste ainda jovem, trabalhou em São Paulo e, em 1999, mudou-se para Rio Verde, onde abriu um pequeno mercado no Bairro Martins. A homenagem reconhece a trajetória de quem adotou Goiás como casa e passou a representar o estado na Assembleia.</p>' + src('https://www.rioverdeagora.com.br/colunas/politica/post/deputado-propoe-titulo-de-cidadania-goiana-ao-deputado-chico-kgl', 'Rio Verde Agora'),
  },
  {
    title: 'Eleito deputado, Chico KGL coloca geração de empregos como prioridade',
    summary: 'Com 37.048 votos em 2018, o empresário de Rio Verde defendeu menos impostos e diálogo com o setor produtivo para abrir vagas.',
    category: 'Trajetória', publish_at: '2018-11-14T12:00', cover: COVER.tribuna2,
    content: '<p>Eleito deputado estadual em 2018 com <strong>37.048 votos</strong> — mais de 32 mil deles em Rio Verde —, <strong>Chico KGL</strong> apontou a geração de empregos como principal bandeira para o mandato na Assembleia Legislativa.</p><p>Empresário do comércio, ele defendeu a redução da carga tributária e o diálogo com empreendedores, lembrando o peso das micro e pequenas empresas do Simples Nacional na economia goiana.</p><p>A eleição coroou uma trajetória iniciada em 2014, na primeira candidatura a deputado, e consolidada em 2016, quando foi eleito vice-prefeito de Rio Verde.</p>' + src('https://portal.al.go.leg.br/noticias/97029/chico-kgl-quer-desenvolver-acoes-para-geracao-de-empregos', 'Assembleia Legislativa de Goiás'),
  },
].map((n) => ({ author: 'Assessoria', status: 'published', featured: 0, ...n }));

module.exports = { ABOUT, NEWS };
