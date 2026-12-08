# Portal do Vereador Chico KGL

Site institucional (mobile-first, instalável como app) + painel administrativo completo para o mandato em Rio Verde – GO.

## Como rodar

Requisitos: **Node.js 22.13+** (usa o SQLite nativo `node:sqlite`, sem banco externo).

```powershell
npm install
npm start
```

- Site: http://localhost:3000
- Painel: http://localhost:3000/admin
- Na primeira execução é criado o administrador `admin@portal.local` com senha aleatória gravada em `data/CREDENCIAIS-INICIAIS.txt`. Entre, troque a senha em **Minha conta** e apague o arquivo.
- Para definir e-mail/senha iniciais: `ADMIN_EMAIL` e `ADMIN_PASSWORD` (variáveis de ambiente).

Testes: `npm test` (API ponta a ponta + importadores do SINE e da Escola Virtual.Gov, em banco temporário).

## Arquitetura

| Camada | Onde | Observação |
|---|---|---|
| API / backend | `server/` | Express + SQLite (`data/portal.db`) |
| Portal público | `public/index.html`, `public/assets/` | SPA leve em JS puro, SEO renderizado no servidor (títulos, Open Graph, JSON-LD, sitemap) |
| Painel | `public/admin/` | SPA independente em `/admin` |
| Schema dos módulos | `server/schema.js` | Uma definição gera tabela, API e formulários do painel |

Nenhum conteúdo fica fixo no código: textos, imagens, menu, atalhos, seções da home, cores e fontes vêm do banco.

## Destaques

- **Layout Chico KGL**: cabeçalho branco com a logo, menu com submenu do Mandato, banner rotativo (*Painel → Banners da página inicial*; o primeiro slide é o texto de *Personalização → Banner*), atalhos do mandato, “Sobre o Vereador” + “Últimas Notícias”, faixa de Denúncias e Sugestões, feed do Instagram e rodapé azul. Itens de menu viram submenu preenchendo “Submenu de” com o texto do item pai.
- Vagas, cursos, comércio e mapa continuam no painel, mas ficam fora da página inicial (ligue em *Personalização → Seções da página inicial*).

- **Denúncia anônima de verdade**: não grava nome, contato nem IP; remove metadados/GPS das fotos; anexos ficam fora da pasta pública.
- **Protocolo + código** para o cidadão acompanhar a demanda (linha do tempo e resposta do gabinete) sem login.
- **Projetos de lei automáticos (ProLeis)** (ligado por padrão; desligue com `PROLEIS_SYNC=0`): a cada 12h o servidor consulta o [ProLeis da Câmara de Rio Verde](https://proleis.goyas.com.br/consulta) pelos projetos do vereador `PROLEIS_AUTOR` (224 = Francisco Grimaldi de Lima) e os publica em *Mandato → Projetos de lei*, com situação (tramitação, aprovado, virou lei, retirado), número da lei e PDFs. Novos projetos saem publicados (`PROLEIS_AUTO_PUBLISH=0` para entrar como rascunho); título e publicação editados no painel são preservados. Botão “Buscar projetos no ProLeis” em *Painel → Mandato*.
- **Vagas do SINE automáticas** (desligadas por padrão; ative com `SINE_SYNC=1`): a cada 6h o servidor lê as páginas oficiais do Governo de Goiás, cria as vagas novas e encerra as que saíram da lista. Fontes editáveis em *Painel → Vagas do SINE (fontes)*, com botão “Sincronizar agora”. Só domínios em `SINE_ALLOWED_HOSTS` (padrão `goias.gov.br`) são acessados.
- **Cursos gratuitos automáticos** (desligados por padrão; ative com `COURSES_SYNC=1`): a cada 12h o servidor busca na API pública da Escola Virtual.Gov (ENAP/Governo Federal) cursos on-line, gratuitos e com certificado, nos temas escolhidos em *Painel → Cursos automáticos (fontes)* (padrão: carreira, IA, dados, inovação, cidadania, educação, inclusão, sustentabilidade). Cursos que saem do catálogo são encerrados; cursos cadastrados à mão aparecem primeiro e nunca são alterados.
- **Personalização com rascunho → pré-visualização (desktop/celular) → publicação.**
- Construtor de páginas por blocos, agendamento de notícias, histórico de versões com restauração, auditoria, perfis (Administrador, Editor, Atendente, Colaborador) e permissões por módulo.
- Biblioteca de mídia com otimização WEBP + versão mobile, substituição de imagem mantendo o endereço e checagem de uso antes de excluir.
- Mapa interativo (OpenStreetMap) e “radar da cidade” no topo; PWA instalável.
- Backup diário automático (14 últimos em `backups/`) e download pelo painel.

## Variáveis de ambiente

| Variável | Uso |
|---|---|
| `PORT` | Porta (padrão 3000) |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Administrador inicial |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` | E-mail de recuperação de senha (sem SMTP, o link vai para o log do servidor) |
| `SEED_DEMO=1` | Criar conteúdo de exemplo numa instalação nova (padrão: não cria) |
| `PROLEIS_SYNC=0` / `PROLEIS_AUTOR` / `PROLEIS_AUTO_PUBLISH=0` | Desliga o ProLeis / id do vereador no ProLeis / importa como rascunho |
| `SINE_SYNC=1` / `SINE_ALLOWED_HOSTS` | Liga a sincronização do SINE / domínios permitidos |
| `COURSES_SYNC=1` | Liga a importação de cursos da Escola Virtual.Gov |
| `TRUST_PROXY=1`, `NODE_ENV=production` | Atrás de proxy HTTPS em produção |
| `DATA_DIR` | Pasta do banco e anexos privados |
| `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET`, `R2_PUBLIC_URL` | Cloudflare R2: com as 5 preenchidas, imagens/documentos/vídeos do painel vão para o R2 (sem elas, ficam em `public/uploads`) |

## Imagens no Cloudflare R2

1. No Cloudflare: **R2 → Create bucket** (ex.: `portal-midia`).
2. No bucket: **Settings → Public access** → conecte um domínio (ex.: `midia.seudominio.com.br`) ou ative o endereço `r2.dev`. Esse endereço é o `R2_PUBLIC_URL`.
3. **R2 → Manage API tokens → Create API token** com permissão *Object Read & Write* só nesse bucket. Anote o *Access Key ID* e o *Secret Access Key*; o *Account ID* aparece na página do R2.
4. Preencha as 5 variáveis `R2_*` na stack e reinicie.

Tudo o que for enviado pelo painel (biblioteca de mídia, capas, fotos, logo de comércio) passa a ser salvo no R2 já otimizado em WEBP + versão mobile, e o site usa o endereço público do Cloudflare. Anexos das denúncias **não** vão para o R2: continuam privados no volume `portal_data`. As imagens padrão (logo, banner, foto) e arquivos enviados antes de ativar o R2 continuam servidos pelo próprio portal.

## Deploy no Portainer

O repositório já tem `Dockerfile`, `docker-compose.yml` (Compose simples), `deploy/portainer-stack.yml` (Swarm + Traefik) e `.env.example` (lista de variáveis).

**Servidor com Swarm + Traefik (o nosso):** a imagem é gerada pelo GitHub Actions a cada push na `main` e publicada em `ghcr.io/<usuario>/<repositorio>:latest`.
1. Portainer → **Registries → Add registry → GitHub**: seu usuário do GitHub e um token com permissão `read:packages` (necessário enquanto o pacote for privado).
2. Portainer → **Stacks → Add stack → Repository**: URL do repositório do Chico no GitHub, reference `refs/heads/main`, compose path `deploy/portainer-stack.yml`; em *Authentication*, o mesmo usuário + token (repositório privado).
3. **Environment variables**: `GIT_REPO` (`usuario/repositorio`, obrigatório), `DOMAIN` (domínio do site, já apontado para o servidor), `ADMIN_EMAIL`, e as `R2_*`. Deixe `ADMIN_PASSWORD` vazio para gerar uma senha temporária.
4. **Deploy the stack.** HTTPS sai automático pelo Traefik (Let's Encrypt).

**Opção A — Compose direto do Git (servidor sem Swarm):**
1. Suba este repositório para o GitHub/GitLab (pode ser privado).
2. Portainer → **Stacks → Add stack → Repository**: informe a URL do repositório, o branch e o caminho `docker-compose.yml` (para repositório privado, ative *Authentication* com um token de acesso).
3. Em **Environment variables**, preencha as variáveis do `.env.example` (pelo menos `ADMIN_EMAIL`, `ADMIN_PASSWORD` e as `R2_*`).
4. **Deploy the stack.** O container baixa o código do GitHub e sobe o portal. Depois disso, cada push na `main` entra no ar sozinho em até ~5 min: o container confere o último commit (`UPDATE_CHECK_SECONDS`), prepara a versão nova com o site no ar e troca o processo em cerca de 1 segundo, sem reiniciar o container. O endereço `www.` redireciona para o domínio principal. *Pull and redeploy* só reinicia o container quando o próprio `deploy/portainer-stack.yml` muda.

**Opção B — imagem pronta:** gere e envie a imagem para um registro (`docker build -t usuario/portal-vereador:1.0 .` e `docker push ...`), defina `IMAGE=usuario/portal-vereador:1.0` nas variáveis e use *Web editor* colando o `docker-compose.yml`.

**HTTPS:** o container escuta na porta `HOST_PORT` (padrão 3000). Coloque na frente um proxy com HTTPS (Nginx Proxy Manager, Traefik, Caddy ou Cloudflare Tunnel) apontando para essa porta. Mantenha `TRUST_PROXY=1` para o login funcionar com cookie seguro.

**Dados persistentes (volumes):** `portal_data` (banco SQLite, anexos privados, credenciais iniciais), `portal_backups` (backup diário, 14 últimos) e `portal_uploads` (imagens padrão e uploads locais). Não apague esses volumes ao recriar a stack.

**Primeiro acesso:** entre em `/admin` com `ADMIN_EMAIL`/`ADMIN_PASSWORD`. Se não definir a senha, ela é gerada e gravada em `/app/data/CREDENCIAIS-INICIAIS.txt` (Portainer → container → *Console*: `cat /app/data/CREDENCIAIS-INICIAIS.txt`). Troque a senha em **Minha conta** e apague o arquivo.

## Produção (sem Docker)

Use HTTPS (proxy reverso como Nginx/Caddy), `NODE_ENV=production` e `TRUST_PROXY=1`. Inclua `data/`, `backups/` e `public/uploads/` na rotina de backup do servidor.
