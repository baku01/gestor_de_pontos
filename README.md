<div align="center">

<img src="public/icons/icon.svg" alt="Ícone do Gestor de Pontos" width="112" height="112">

# Gestor de Pontos

**Espelho de ponto no celular: registre os horários, veja as horas do mês e gere o PDF para assinar.**<br>
Funciona sem internet, sem login e sem servidor. Os horários ficam guardados somente no aparelho.

[![Publicação no GitHub Pages](https://github.com/baku01/gestor_de_pontos/actions/workflows/deploy.yml/badge.svg?branch=main)](https://github.com/baku01/gestor_de_pontos/actions/workflows/deploy.yml)
![PWA](https://img.shields.io/badge/PWA-instal%C3%A1vel-5a0fc8?logo=pwa)
![Offline](https://img.shields.io/badge/funciona-offline-0f5a4a)
![React](https://img.shields.io/badge/React-19-61dafb?logo=react&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-646cff?logo=vite&logoColor=white)
![jsPDF](https://img.shields.io/badge/PDF-jsPDF-c62828)

[Instalação](#instalação) · [Como usar](#como-usar) · [Cálculo das horas](#cálculo-das-horas) · [PDF](#pdf-do-espelho-de-ponto) · [Como funciona](#como-funciona) · [Dados e privacidade](#dados-e-privacidade) · [Desenvolvimento](#desenvolvimento)

<br>

<img src="docs/screenshots/desktop.png" alt="Mês de dezembro no computador: resumo de horas à esquerda e a grade de dias à direita" width="900">

</div>

## Visão geral

O Gestor de Pontos substitui a folha de ponto em papel. A pessoa registra, dia a dia, a entrada, a saída para o
almoço, o retorno e a saída. O app calcula as horas de cada dia e do mês e gera o **espelho de ponto em PDF**, pronto
para imprimir, assinar ou enviar. É um aplicativo web progressivo (PWA): abre pelo link, é instalado na tela inicial e
funciona como um app comum, inclusive offline.

- **Quatro marcações por dia:** Entrada 1, Saída 1 (almoço), Entrada 2 (retorno) e Saída 2.
- **Seletor de horário próprio**, com o atalho **Agora** no dia de hoje.
- **Horas calculadas na hora**, por dia e no total do mês, com os dias incompletos sinalizados.
- **PDF A4** com nome, período, tabela diária, total de horas e campos de assinatura e data.
- **Instalação obrigatória:** aberto no navegador, o link mostra apenas a tela de instalação.
- **Dados só no aparelho**, com cópia de segurança local e atualização automática que não apaga nada.

## Capturas de tela

| Celular | Tema escuro | Instalação |
|---|---|---|
| <img src="docs/screenshots/celular.png" alt="Mês no celular: total de horas e a lista de dias com os horários" width="260"> | <img src="docs/screenshots/celular-escuro.png" alt="A mesma tela no tema escuro" width="260"> | <img src="docs/screenshots/instalacao.png" alt="Tela de instalação com o botão Instalar app" width="260"> |

| PDF do espelho de ponto |
|---|
| <img src="docs/screenshots/pdf-1.png" alt="PDF do mês: tabela diária com entradas, saídas e total do dia, total de horas e assinatura" width="520"> |

<sub>Capturas feitas com dados fictícios.</sub>

## Instalação

Abra **https://baku01.github.io/gestor_de_pontos/** no aparelho e toque em **Instalar app**.

| Aparelho | Como instalar |
|---|---|
| Android (Chrome, Edge, Samsung Internet) | O botão **Instalar app** abre direto a janela de instalação do navegador. |
| Computador (Chrome, Edge) | O mesmo botão **Instalar app**. |
| iPhone e iPad (Safari) | A Apple não permite instalar por botão: toque em **Instalar app** para ver os dois passos (**Compartilhar → Adicionar à Tela de Início**). |

Depois de instalado, o app abre pelo ícone **Pontos** na tela inicial.

> **O app só funciona instalado.** Aberto como site no navegador, ele mostra apenas a tela de instalação e não lê nem
> grava nenhum dado, então nada digitado fica salvo no navegador.

## Como usar

| Ação | Como fazer |
|---|---|
| **Primeiro acesso** | Informe o nome. Ele fica salvo no aparelho, vai no cabeçalho do PDF e pode ser trocado em **Editar nome**. |
| **Registrar o dia** | Toque no dia (ou em **Registrar hoje**) e preencha os horários no seletor de hora e minuto, com **Agora**, **Limpar**, **Cancelar** e **Definir**. |
| **Trocar de mês** | Setas do cabeçalho do mês, ou toque no ano para escolher outro. |
| **Gerar PDF** | Botão **Gerar PDF**. Ao terminar, abre a janela **PDF pronto**, com **Compartilhar** e **Baixar PDF**. |
| **Verificar atualizações** | No rodapé, junto da versão instalada. A verificação também roda sozinha. |

O seletor de horário substitui o relógio nativo do Android, que em alguns aparelhos com fonte ou tela ampliada
aparecia cortado.

## Cálculo das horas

- Cada dia tem dois períodos: **Entrada 1 → Saída 1** e **Entrada 2 → Saída 2**.
- Só entram no total os **períodos completos e válidos**: a saída precisa ser depois da entrada, e o 2º período
  precisa começar depois do fim do 1º.
- Dias com marcações faltando ou fora de ordem aparecem como **incompletos** e não somam horas indevidas.
- O total do mês é a soma dos dias, mostrado em horas e minutos (por exemplo, `92h 38min`).

A lógica fica em `src/lib/time.js`, uma função pura coberta pelos testes em `src/lib/time.test.js`.

## PDF do espelho de ponto

Gerado no próprio aparelho, inclusive offline, em A4:

1. **Cabeçalho** com o título, o nome e o período (mês/ano).
2. **Tabela diária** com data, dia da semana, as quatro marcações e o total do dia. Sábados e domingos aparecem
   destacados.
3. **Rodapé** com os dias com horas registradas, o **total de horas trabalhadas**, a linha de **assinatura do
   funcionário** e o campo de **data**.

A janela **PDF pronto** usa o compartilhamento do aparelho (WhatsApp, e-mail, Drive…) quando o navegador permite e,
se não permitir, oferece só **Baixar PDF**.

## Como funciona

```mermaid
flowchart TB
    LINK["Link aberto no navegador"] --> CHECK{"Aberto pelo app instalado?"}
    CHECK -->|"não"| GATE["Tela de instalação<br>(não lê nem grava dados)"]
    GATE -->|"Instalar app"| ICON["Ícone na tela inicial"]
    ICON --> CHECK
    CHECK -->|"sim"| APP["App · React"]
    subgraph DEV["Aparelho"]
        APP <-->|"cada alteração"| LS[("localStorage")]
        APP -->|"cópia de segurança"| IDB[("IndexedDB")]
        IDB -.->|"recupera se o localStorage sumir"| APP
        APP -->|"sob demanda"| PDF["PDF · jsPDF"]
        SW["Service worker"] -->|"arquivos do app"| CACHE[("Cache offline")]
    end
    SW <-->|"só arquivos do app, nunca dados"| PAGES["GitHub Pages"]
```

1. **Instalação obrigatória** (`src/lib/install.js`, `src/components/InstallGate.jsx`): o app verifica o modo de
   exibição (`display-mode: standalone` e equivalentes). Fora do app instalado, só a tela de instalação é montada; o
   botão **Instalar app** usa o evento `beforeinstallprompt` do navegador e, no iPhone, mostra os passos do Safari.
2. **Estado** (`src/lib/store.js`): nome e marcações por dia, salvos na hora a cada alteração.
3. **PDF** (`src/lib/pdf.js`): o jsPDF é carregado só quando o botão é usado e fica disponível offline.
4. **Offline e atualização** (`sw-template.js`, `src/lib/update.js`): o build gera `dist/sw.js` com a lista de
   arquivos do app.

## Dados e privacidade

- **Tudo fica no aparelho**, dentro do app instalado. Não há login, servidor nem envio de dados, e o site aberto no
  navegador não grava nada.
- **Dois lugares locais:** cada alteração vai para o `localStorage` (chave `gestor-de-pontos:v1`) e para uma cópia de
  segurança no **IndexedDB** (banco `gestor-de-pontos`). Se o `localStorage` for perdido, o app recupera do IndexedDB
  ao abrir.
- **Armazenamento persistente:** o app pede ao navegador (`navigator.storage.persist()`) para não descartar os dados
  quando faltar espaço.
- **Atualizações não apagam dados:** o service worker troca apenas os arquivos do app (caches `gestor-de-pontos-*`).

## Atualização automática

1. Cada `npm run build` gera um `BUILD_ID` (data e hora) que vai para a página (`__BUILD_ID__`) e para o `dist/sw.js`.
   Como o `sw.js` muda, o navegador percebe a versão nova.
2. O app procura versão nova ao abrir, ao voltar para ele, quando a internet volta e a cada 15 minutos
   (`registration.update()` com `updateViaCache: 'none'`).
3. O service worker novo baixa tudo ignorando o cache HTTP (`cache: 'reload'`), assume na hora (`skipWaiting` +
   `clients.claim`), apaga só os caches antigos do app e avisa a página (`SW_ACTIVATED`).
4. A página recarrega sozinha. Se houver uma edição em andamento (janela aberta com alterações não salvas), ela espera
   a pessoa salvar ou cancelar. Depois aparece o aviso discreto **Aplicativo atualizado**.

## Layout

Mobile first, de 280 px a telas grandes, em pé ou deitado: lista no celular, duas colunas no tablet e, no computador,
o resumo fixo à esquerda com a grade de dias ao lado. Respeita notch, câmera furada e barra de gestos
(`viewport-fit=cover` + `env(safe-area-inset-*)`, centralizados nas variáveis `--safe-*` de `src/styles.css`). Tema
claro e escuro automáticos.

## Desenvolvimento

Requer Node.js 20 ou mais recente (o CI usa o 24).

```sh
npm ci
npm run dev        # http://localhost:5173/gestor_de_pontos/?app   (sem ?app, mostra a tela de instalação)
npm test           # cálculo de horas, datas e dados salvos
npm run build      # gera dist/, com o service worker
npm run preview    # testa o build localmente: http://localhost:4173/gestor_de_pontos/
```

O parâmetro `?app` só funciona no `npm run dev`. No build, o app exige estar instalado. O caminho base é
`/gestor_de_pontos/` (`BASE` em `vite.config.js`), igual ao endereço no GitHub Pages.

| Caminho | Conteúdo |
|---|---|
| `src/App.jsx` | Tela principal e ações |
| `src/main.jsx` | Decide entre o app e a tela de instalação |
| `src/components/` | `InstallGate`, `Onboarding`, `MonthNav`, `DayList`, `DayEditor`, `TimePicker`, `NameDialog`, `PdfReadyDialog`, `AppFooter`, `Dialog`, `Toast` |
| `src/lib/time.js` | Cálculo de horas (puro, com testes em `time.test.js`) |
| `src/lib/date.js` | Calendário, nomes de meses e dias |
| `src/lib/store.js` | Estado e gravação local |
| `src/lib/backup.js` | Cópia de segurança no IndexedDB |
| `src/lib/install.js` | Detecção do app instalado e botão de instalação |
| `src/lib/pdf.js` | Geração do PDF |
| `src/lib/update.js` | Registro do service worker e atualização automática |
| `src/styles.css` | Tokens de design e componentes |
| `sw-template.js` | Modelo do service worker, transformado em `dist/sw.js` no build |
| `public/` | Manifest, ícones e capturas da janela de instalação |
| `scripts/render-icons.mjs` | Gera todos os ícones a partir de um único SVG |

**Ícones:** desenho original (folha de ponto e relógio) em `scripts/render-icons.mjs`, que gera as versões `any`,
`maskable`, `apple-touch-icon` e favicon. Para regerar:

```sh
npm i --no-save playwright-core
BROWSER="/caminho/do/Chrome" npm run icons
```

## Publicação

Cada push na `main` roda `.github/workflows/deploy.yml`, que gera o build e publica no GitHub Pages
(**Settings → Pages → Source: GitHub Actions**).

## Créditos

**Bibliotecas:** [React](https://react.dev), [Vite](https://vite.dev) e [jsPDF](https://github.com/parallax/jsPDF).
