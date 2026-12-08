'use strict';
/**
 * Single source of truth for every content module.
 * It drives: table creation (db.js), generic CRUD API (crud.js)
 * and the auto-generated forms of the admin panel (served as JSON).
 *
 * Field types: text, textarea, richtext, slug, url, phone, number, bool,
 * date, datetime, select, tags, image, images, file, files, blocks, user, icon
 */

const STATUS_PUB = [
  { value: 'draft', label: 'Rascunho' },
  { value: 'published', label: 'Publicado' },
];

const MANDATE_TYPES = [
  { value: 'projeto', label: 'Projeto de lei' },
  { value: 'requerimento', label: 'Requerimento' },
  { value: 'indicacao', label: 'Indicação' },
  { value: 'oficio', label: 'Ofício' },
  { value: 'fiscalizacao', label: 'Fiscalização' },
  { value: 'demanda', label: 'Demanda da população' },
  { value: 'resultado', label: 'Resultado alcançado' },
];

const MANDATE_STATUS = [
  { value: 'protocolado', label: 'Protocolado' },
  { value: 'em_tramitacao', label: 'Em tramitação' },
  { value: 'aprovado', label: 'Aprovado' },
  { value: 'sancionado', label: 'Sancionado (virou lei)' },
  { value: 'vetado', label: 'Vetado' },
  { value: 'retirado', label: 'Retirado' },
  { value: 'atendido', label: 'Atendido' },
  { value: 'arquivado', label: 'Arquivado' },
  { value: 'concluido', label: 'Concluído' },
];

const TICKET_TYPES = [
  { value: 'denuncia', label: 'Denúncia' },
  { value: 'sugestao', label: 'Sugestão de melhoria' },
  { value: 'melhoria', label: 'Solicitação de melhoria' },
  { value: 'infraestrutura', label: 'Problema de infraestrutura' },
  { value: 'iluminacao', label: 'Iluminação pública' },
  { value: 'saude', label: 'Saúde' },
  { value: 'educacao', label: 'Educação' },
  { value: 'limpeza', label: 'Limpeza urbana' },
  { value: 'outros', label: 'Outros' },
];

const TICKET_STATUS = [
  { value: 'recebida', label: 'Recebida' },
  { value: 'em_analise', label: 'Em análise' },
  { value: 'encaminhada', label: 'Encaminhada ao órgão' },
  { value: 'em_andamento', label: 'Em andamento' },
  { value: 'resolvida', label: 'Resolvida' },
  { value: 'arquivada', label: 'Arquivada' },
];


const opt = (pairs) => pairs.map(([value, label]) => ({ value, label }));


const MODULES = [
  {
    key: 'banners', table: 'banners', label: 'Banners da página inicial', singular: 'Banner', icon: 'image', group: 'Estrutura',
    orderBy: 'sort ASC, id', sortable: true, perm: 'customize', search: ['title'],
    fields: [
      { name: 'title', label: 'Texto alternativo (descrição da arte)', type: 'text', required: true, list: true, max: 160, help: 'Lido por leitores de tela e buscadores. Descreva o que está escrito na arte.' },
      { name: 'image', label: 'Arte para computador', type: 'image', required: true, help: 'Recomendado 1920 × 640 px.' },
      { name: 'image_mobile', label: 'Arte para celular (opcional)', type: 'image', help: 'Recomendado 1080 × 1080 px. Sem ela, o celular usa a arte de computador.' },
      { name: 'url', label: 'Link ao clicar (opcional)', type: 'url', help: 'Ex.: /mandato, /denuncias ou https://…' },
      { name: 'active', label: 'Ativo', type: 'bool', default: 1, list: true },
    ],
  },
  {
    key: 'news', table: 'news', label: 'Notícias', singular: 'Notícia', fem: true, icon: 'newspaper', group: 'Conteúdo',
    slugFrom: 'title', orderBy: 'publish_at DESC, id DESC', search: ['title', 'summary', 'content'],
    fields: [
      { name: 'title', label: 'Título', type: 'text', required: true, list: true, max: 180 },
      { name: 'slug', label: 'URL amigável', type: 'slug', help: 'Gerada automaticamente a partir do título.' },
      { name: 'summary', label: 'Resumo', type: 'textarea', max: 400 },
      { name: 'cover', label: 'Imagem de capa', type: 'image' },
      { name: 'content', label: 'Conteúdo', type: 'richtext' },
      { name: 'category', label: 'Categoria', type: 'text', list: true, suggest: true },
      { name: 'author', label: 'Autor', type: 'text' },
      { name: 'tags', label: 'Tags', type: 'tags' },
      { name: 'featured', label: 'Destaque na capa', type: 'bool', list: true },
      { name: 'status', label: 'Situação', type: 'select', options: STATUS_PUB, default: 'draft', list: true },
      { name: 'publish_at', label: 'Data de publicação', type: 'datetime', help: 'Data futura = publicação agendada.', list: true },
    ],
  },
  {
    key: 'mandate', table: 'mandate', label: 'Mandato', singular: 'Publicação do mandato', fem: true, icon: 'landmark', group: 'Conteúdo',
    slugFrom: 'title', orderBy: 'date DESC, id DESC', search: ['title', 'description', 'number'],
    fields: [
      { name: 'type', label: 'Tipo', type: 'select', options: MANDATE_TYPES, required: true, list: true },
      { name: 'title', label: 'Título', type: 'text', required: true, list: true },
      { name: 'slug', label: 'URL amigável', type: 'slug' },
      { name: 'number', label: 'Número / protocolo oficial', type: 'text' },
      { name: 'description', label: 'Descrição', type: 'textarea' },
      { name: 'content', label: 'Detalhamento', type: 'richtext' },
      { name: 'category', label: 'Área / categoria', type: 'text', suggest: true },
      { name: 'date', label: 'Data', type: 'date', list: true },
      { name: 'progress', label: 'Situação do trâmite', type: 'select', options: MANDATE_STATUS, list: true },
      { name: 'images', label: 'Imagens', type: 'images', help: 'A primeira imagem é a foto usada no destaque da página inicial.' },
      { name: 'featured', label: 'Destacar na página inicial', type: 'bool', list: true, help: 'Aparece em “Ação em destaque” na home (vale o destaque mais recente).' },
      { name: 'documents', label: 'Documentos para download', type: 'files' },
      { name: 'external_url', label: 'Link no sistema oficial', type: 'url' },
      { name: 'external_key', label: 'Chave externa', type: 'text', readonly: true, hidden: true },
      { name: 'status', label: 'Situação', type: 'select', options: STATUS_PUB, default: 'draft', list: true },
    ],
  },
  {
    key: 'tickets', table: 'tickets', label: 'Denúncias e solicitações', singular: 'Solicitação', fem: true, icon: 'megaphone', group: 'Atendimento',
    orderBy: 'id DESC', search: ['protocol', 'description', 'neighborhood', 'name'], noCreate: true,
    fields: [
      { name: 'protocol', label: 'Protocolo', type: 'text', readonly: true, list: true },
      { name: 'type', label: 'Categoria', type: 'select', options: TICKET_TYPES, list: true },
      { name: 'anonymous', label: 'Anônima', type: 'bool', readonly: true, list: true },
      { name: 'name', label: 'Nome', type: 'text', readonly: true },
      { name: 'contact', label: 'Telefone / e-mail', type: 'text', readonly: true },
      { name: 'description', label: 'Descrição', type: 'textarea', readonly: true },
      { name: 'neighborhood', label: 'Bairro', type: 'text', readonly: true, list: true },
      { name: 'location', label: 'Localização / referência', type: 'text', readonly: true },
      { name: 'attachments', label: 'Fotos e anexos', type: 'files', readonly: true },
      { name: 'status', label: 'Status', type: 'select', options: TICKET_STATUS, default: 'recebida', list: true },
      { name: 'priority', label: 'Prioridade', type: 'select', options: opt([['baixa', 'Baixa'], ['media', 'Média'], ['alta', 'Alta']]), default: 'media', list: true },
      { name: 'assigned_to', label: 'Responsável', type: 'user', list: true },
      { name: 'public_reply', label: 'Resposta visível ao cidadão (no acompanhamento)', type: 'textarea' },
    ],
  },
  {
    key: 'gallery', table: 'gallery', label: 'Galeria de fotos', singular: 'Foto', fem: true, icon: 'image', group: 'Conteúdo',
    orderBy: 'sort ASC, id DESC', sortable: true, search: ['title', 'album'],
    fields: [
      { name: 'title', label: 'Título', type: 'text', required: true, list: true },
      { name: 'image', label: 'Imagem', type: 'image', required: true, list: true },
      { name: 'album', label: 'Álbum', type: 'text', list: true, suggest: true, help: 'O álbum "Quem sou" aparece na página Biografia.' },
      { name: 'caption', label: 'Legenda', type: 'textarea' },
      { name: 'status', label: 'Situação', type: 'select', options: STATUS_PUB, default: 'published', list: true },
    ],
  },
  {
    key: 'documents', table: 'documents', label: 'Documentos', singular: 'Documento', icon: 'file', group: 'Conteúdo',
    orderBy: 'id DESC', search: ['title', 'description'],
    fields: [
      { name: 'title', label: 'Título', type: 'text', required: true, list: true },
      { name: 'file', label: 'Arquivo', type: 'file', required: true },
      { name: 'category', label: 'Categoria', type: 'text', list: true, suggest: true },
      { name: 'description', label: 'Descrição', type: 'textarea' },
      { name: 'status', label: 'Situação', type: 'select', options: STATUS_PUB, default: 'published', list: true },
    ],
  },
  {
    key: 'links', table: 'links', label: 'Links oficiais', singular: 'Link', icon: 'link', group: 'Estrutura',
    orderBy: 'sort ASC, id', sortable: true, search: ['title'],
    fields: [
      { name: 'title', label: 'Título', type: 'text', required: true, list: true },
      { name: 'url', label: 'Endereço', type: 'url', required: true, list: true },
      { name: 'grp', label: 'Grupo', type: 'select', list: true, options: opt([['camara', 'Câmara Municipal'], ['prefeitura', 'Prefeitura'], ['outros', 'Outros']]) },
      { name: 'active', label: 'Ativo', type: 'bool', default: 1, list: true },
    ],
  },
  {
    key: 'menu', table: 'menu_items', label: 'Menu de navegação', singular: 'Item do menu', icon: 'menu', group: 'Estrutura',
    orderBy: 'sort ASC, id', sortable: true, perm: 'customize',
    fields: [
      { name: 'label', label: 'Texto', type: 'text', required: true, list: true },
      { name: 'url', label: 'Destino', type: 'url', required: true, list: true, help: 'Ex.: /quem-sou, /noticias, /pagina/minha-pagina ou https://…' },
      { name: 'parent', label: 'Submenu de', type: 'text', list: true, max: 60, help: 'Para aparecer dentro de outro item (ex.: Mandato), escreva o texto exato desse item. Se o item pai for renomeado, atualize aqui também. Deixe vazio para o menu principal.' },
      { name: 'highlight', label: 'Botão em destaque', type: 'bool', list: true },
      { name: 'active', label: 'Ativo', type: 'bool', default: 1, list: true },
    ],
  },
  {
    key: 'shortcuts', table: 'shortcuts', label: 'Atalhos de serviços', singular: 'Atalho', icon: 'grid', group: 'Estrutura',
    orderBy: 'sort ASC, id', sortable: true, perm: 'customize',
    fields: [
      { name: 'title', label: 'Título', type: 'text', required: true, list: true },
      { name: 'subtitle', label: 'Texto de apoio', type: 'text' },
      { name: 'icon', label: 'Ícone', type: 'icon', list: true },
      { name: 'url', label: 'Destino', type: 'url', required: true, list: true, help: 'Ex.: /denuncias ou https://…' },
      { name: 'active', label: 'Ativo', type: 'bool', default: 1, list: true },
    ],
  },
  {
    key: 'pages', table: 'pages', label: 'Páginas', singular: 'Página', fem: true, icon: 'layout', group: 'Estrutura',
    slugFrom: 'title', orderBy: 'id DESC', search: ['title'],
    fields: [
      { name: 'title', label: 'Título', type: 'text', required: true, list: true },
      { name: 'slug', label: 'URL amigável', type: 'slug', list: true, help: 'Página acessível em /pagina/<url>' },
      { name: 'intro', label: 'Descrição / subtítulo', type: 'textarea' },
      { name: 'cover', label: 'Imagem de topo', type: 'image' },
      { name: 'sections', label: 'Seções da página', type: 'blocks' },
      { name: 'visibility', label: 'Visibilidade', type: 'select', default: 'public', list: true,
        options: opt([['public', 'Pública'], ['private', 'Privada (só equipe logada)']]) },
      { name: 'status', label: 'Situação', type: 'select', options: STATUS_PUB, default: 'draft', list: true },
    ],
  },
];

const ROLES = {
  admin: { label: 'Administrador geral' },
  editor: { label: 'Editor' },
  attendant: { label: 'Atendente' },
  collaborator: { label: 'Colaborador' },
};

const ACTIONS = ['view', 'create', 'edit', 'delete', 'publish'];
const SYSTEM_PERMS = ['customize', 'media', 'users', 'settings', 'audit'];
const CONTENT_KEYS = ['news', 'mandate', 'gallery', 'documents', 'links', 'pages'];

function roleDefaults(role) {
  const perms = {};
  const full = [...ACTIONS];
  if (role === 'admin') {
    [...MODULES.map((m) => m.key), ...SYSTEM_PERMS].forEach((k) => { perms[k] = full; });
  } else if (role === 'editor') {
    CONTENT_KEYS.forEach((k) => { perms[k] = full; });
    perms.tickets = ['view', 'edit'];
    perms.media = full;
  } else if (role === 'attendant') {
    perms.tickets = ['view', 'edit'];
  } else {
    // collaborator: drafts news by default; admin may grant more per module
    perms.news = ['view', 'create', 'edit'];
    perms.media = ['view', 'create'];
  }
  return perms;
}

module.exports = {
  MODULES, ROLES, ACTIONS, SYSTEM_PERMS, roleDefaults,
  TICKET_TYPES, TICKET_STATUS, MANDATE_TYPES, MANDATE_STATUS,
  moduleByKey: (k) => MODULES.find((m) => m.key === k),
};
