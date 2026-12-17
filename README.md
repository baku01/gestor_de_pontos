# Gestor de Pontos — Espelho de Ponto

**App publicado:** https://baku01.github.io/gestor_de_pontos/

PWA mobile-first (React + Vite) para registrar horários de trabalho e gerar o **espelho de ponto em PDF**.

- **Só funciona instalado.** Aberto como site no navegador, mostra apenas a tela **Instale o app para usar**: o botão
  **Instalar app** (Android/Chrome/Edge) ou o passo a passo (iPhone: Compartilhar → Adicionar à Tela de Início). Nessa tela
  o app não lê nem grava nada, então nada do que for digitado fica salvo no navegador (`src/lib/install.js`,
  `src/components/InstallGate.jsx`). No desenvolvimento, `http://localhost:5173/gestor_de_pontos/?app` abre o app no navegador.
- **Primeiro acesso:** a pessoa informa o nome, que fica salvo no aparelho e vai no cabeçalho do PDF (dá para mudar depois em **Editar nome**).
- **Registro diário:** Entrada 1, Saída 1 (almoço), Entrada 2 (retorno) e Saída 2, com **seletor de horário próprio**
  (rodas de hora e minuto, botões Agora/Limpar/Cancelar/Definir). Ele substitui o relógio nativo do Android, que em
  alguns aparelhos (fonte/tela ampliada) aparecia cortado. No dia de hoje há o atalho **Agora**.
- **Cálculo automático** das horas de cada dia e do total do mês. Só entram no total os períodos completos e válidos
  (saída depois da entrada; o 2º período começa depois do fim do 1º). Dias incompletos aparecem marcados.
- **PDF** (A4) com nome, período, tabela diária (fins de semana destacados), total de horas e campo para assinatura e data.
  Ao tocar em **Gerar PDF** abre a janela **PDF pronto** com **Compartilhar** (WhatsApp, e-mail, Drive… quando o aparelho
  permite) e **Baixar PDF**.
- **100% offline**, inclusive o PDF. Instalável na tela inicial (manifest + service worker).
- Layout responsivo: celular (lista), tablet (2 colunas) e desktop (resumo fixo à esquerda + grade de dias), de 280 px
  a telas grandes, em pé ou deitado. Respeita **notch**, câmera furada e barra de gestos (`viewport-fit=cover` +
  `env(safe-area-inset-*)`, centralizados em `--safe-*` no `styles.css`). Tema claro/escuro automático.

## Dados: sempre locais, nunca apagados

- Tudo fica **somente no aparelho, dentro do app instalado**: nada é enviado à internet, não há login nem servidor, e o
  site aberto no navegador não grava nada.
- Cada alteração é salva na hora em **dois lugares locais**: `localStorage` (chave `gestor-de-pontos:v1`) e uma cópia
  de segurança no **IndexedDB** (banco `gestor-de-pontos`). Se o `localStorage` for perdido, o app recupera do IndexedDB ao abrir.
- O app pede ao navegador **armazenamento persistente** (`navigator.storage.persist()`), para os dados não serem
  descartados quando faltar espaço.
- Fechar o app, ficar sem internet ou **atualizar para uma versão nova não apaga nada**: o service worker só troca os
  arquivos do app (caches `gestor-de-pontos-*`) e nunca toca nos dados.

## Atualizações automáticas

Mesmo mecanismo do projeto *Ordem de Chegada* (`AplicativoListaMae`):

1. Cada `npm run build` gera um `BUILD_ID` (data/hora) que vai para a página (`__BUILD_ID__`) e para o `dist/sw.js`
   (gerado a partir de `sw-template.js` com a lista de arquivos para uso offline). Como o `sw.js` muda, o navegador detecta a versão nova.
2. O app procura versão nova ao abrir, ao voltar para ele, quando a internet volta e a cada 15 minutos
   (`registration.update()` com `updateViaCache: 'none'`).
3. O service worker novo baixa tudo ignorando o cache HTTP (`cache: 'reload'`), assume na hora (`skipWaiting` + `clients.claim`),
   apaga só os caches antigos do app e avisa a página (`SW_ACTIVATED`).
4. A página **recarrega sozinha, sem pedir confirmação**. Se a pessoa estiver no meio de uma edição (janela aberta com
   alterações não salvas), o recarregamento espera ela salvar/cancelar, para não perder nada. Depois aparece o aviso
   discreto "Aplicativo atualizado".

No rodapé há a versão instalada e o botão **Verificar atualizações** (opcional; a verificação automática já roda sozinha).
Código: `sw-template.js`, `vite.config.js` (plugin que gera o `sw.js`) e `src/lib/update.js`.

## Desenvolvimento

```bash
npm install
npm run dev       # http://localhost:5173/gestor_de_pontos/?app (sem ?app mostra a tela de instalação)
npm test          # testes do cálculo de horas, datas e dados salvos
npm run build     # gera dist/ (com sw.js)
npm run preview   # testa o build localmente, com service worker: http://localhost:4173/gestor_de_pontos/
```

O caminho base é `/gestor_de_pontos/` (`BASE` em `vite.config.js`), igual ao endereço no GitHub Pages.

## Publicação (GitHub Pages)

O workflow `.github/workflows/deploy.yml` gera o build e publica a cada push na `main`
(Settings → Pages → Source: **GitHub Actions**).

## Ícones

Desenho original (folha de ponto + relógio) gerado a partir de um único SVG em `scripts/render-icons.mjs`:
`icon-192/512.png` (any), `icon-maskable-192/512.png` (maskable, desenho na zona segura), `apple-touch-icon.png`,
`favicon.svg`/`favicon-32.png` e `icon.svg`. Para regerar:

```bash
npm i --no-save playwright-core
BROWSER="/caminho/do/Chrome" npm run icons
```

## Estrutura

```
index.html                 página base + sprite de ícones SVG
public/                    manifest, ícones, capturas para a janela de instalação, .nojekyll
sw-template.js             modelo do service worker (vira dist/sw.js no build)
src/
  App.jsx                  tela principal e ações
  styles.css               tokens de design e componentes (mobile first)
  lib/time.js              cálculo de horas (puro, com testes em time.test.js)
  lib/date.js              calendário, nomes de meses e dias
  lib/store.js             estado + gravação local (localStorage + cópia no IndexedDB)
  lib/backup.js            acesso ao IndexedDB
  lib/install.js           detecta se está instalado e guarda o pedido de instalação do navegador
  lib/update.js            registro do service worker e atualização automática
  lib/pdf.js               geração do PDF (jsPDF, carregado sob demanda e disponível offline)
  components/              InstallGate, Onboarding, MonthNav, DayList, DayEditor, NameDialog, AppFooter, Dialog, Toast
scripts/render-icons.mjs   gera os ícones
```
