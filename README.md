<p align="center">
  <img src="img/logo-icon.png" alt="Mind Room" width="96">
</p>

<h1 align="center">Mind Room</h1>

<p align="center">
  Organizador de projetos pessoais, com tarefas, metas diárias, anotações, links e pomodoro.<br>
  <a href="https://emanoel-paiva.github.io/mind-room/"><b>emanoel-paiva.github.io/mind-room</b></a>
</p>

---

## Sobre

O Mind Room nasceu com um objetivo simples: **facilitar a organização de tarefas**. Ele reúne num só
lugar os projetos pessoais (estudos, sites, ideias), com as tarefas, os links importantes e o tempo
de foco de cada um, além das metas de todo dia e de anotações soltas.

O visual lembra o Spotify, com as cores escuras e azuis do Zorin OS. Cada projeto tem uma página no
estilo Google Classroom, com mural de tarefas, lista por status e os links do projeto.

Tudo fica guardado numa conta do [Supabase](https://supabase.com). Você entra com e-mail e senha e
encontra as mesmas coisas em qualquer navegador, computador ou celular.

## Funcionalidades

### Início
- **Cumprimento** que muda com a hora (boa madrugada, bom dia, boa tarde, boa noite) e usa o seu nome.
  Clique no nome pra mudar
- **Metas diárias**: o que você quer fazer todo dia, com um check por dia, sequência de dias seguidos
  e os últimos 7 dias. Virou o dia, tudo aparece desmarcado de novo
- **Panorama** com totais, projetos em andamento e o progresso de cada um
- **Anotações gerais** no painel da direita: links e lembretes que não são de nenhum projeto
  (título e um texto ou um link)

### Projetos e tarefas
- **Projetos** com ícone ilustrado, cor, status (ideia, em andamento, pausado, concluído) e descrição
- **Tarefas** com status (a fazer, fazendo, bloqueada, concluída), data e descrição com texto rico:
  negrito, itálico, listas, tamanho de texto e links
- **Lembretes**: marque um item como *Lembrete* e ele vira só uma anotação, fora da contagem de
  tarefas e do progresso. Volte pra um status de tarefa quando quiser
- **Links** anexados nas tarefas, reunidos na aba Links e agrupados por tarefa
- **Pomodoro** compacto no canto da tela, que soma o tempo de foco em cada projeto

### Uso
- Botão direito num projeto, link, meta ou anotação pra editar ou excluir; no espaço vazio do menu
  lateral pra criar um projeto. O logo leva pro Início
- Atalhos: `N` cria um projeto, `/` busca, `Espaço` inicia ou pausa o pomodoro
- O site se atualiza sozinho quando sai versão nova, sem atrapalhar o que você estiver editando

## Onde ficam os dados

- **A conta do Supabase é o único lugar dos dados.** O navegador não guarda projetos, metas nem
  anotações: ao abrir o site, tudo é carregado da conta. Por isso, abrir em outro navegador ou
  aparelho nunca sobrescreve nem apaga nada.
- Cada mudança vai pra conta em menos de um segundo. O que mudou em outro aparelho aparece em até
  15 segundos, ou na hora quando você volta pra aba. Pra gastar pouca internet (e caber folgado no plano grátis
  do Supabase), essa checagem baixa só o "carimbo" de quando cada item mudou, e o conteúdo só do que
  mudou de verdade.
- **Só é excluído o que você exclui** clicando em excluir.
- O site precisa de internet pra abrir. Se a internet cair com ele aberto, o botão **Salvo** (no alto,
  à direita) mostra "Sem internet" e as mudanças sobem sozinhas quando ela voltar.
- No botão **Salvo** dá pra **baixar uma cópia de segurança** (arquivo `.json` com tudo) e
  **importar uma cópia**. A importação só acrescenta os projetos que não estão na conta.
- O navegador guarda só preferências pequenas: o login, o último projeto aberto, o seu nome
  e o número de pomodoros do dia.

## Como o código é organizado

HTML, CSS e JavaScript puros, sem framework e sem etapa de build. Os scripts são carregados em ordem
no `index.html` e compartilham as mesmas variáveis globais (`projects`, `state`, `daily`, `notesDoc`).

| Arquivo | Responsabilidade |
| --- | --- |
| `index.html` | Estrutura da página: menu lateral, Início, página do projeto, painel da direita, pomodoro, telas de login e de carregamento |
| `style.css` | Todo o visual (tema escuro, layout, menus, pop-ups) |
| `script.js` | Núcleo do app: dados dos projetos e tarefas, telas (Início e projeto), cumprimento, menus de botão direito, pomodoro, atalhos e atualização automática do site |
| `daily.js` | Metas diárias: lista, check do dia, sequência e últimos 7 dias |
| `notes.js` | Anotações gerais do painel da direita no Início |
| `links.js` | Links das tarefas e a aba Links do projeto |
| `editor.js` | Editor de texto rico da descrição das tarefas |
| `icons.js` | Ícones ilustrados (dos projetos e da interface) |
| `sync.js` | Login, carregamento e salvamento na conta do Supabase, botão **Salvo** e cópia de segurança |
| `config.js` | Endereço e chave pública do Supabase |
| `version.txt` | Número da versão publicada (usado pela atualização automática) |
| `img/` | Logo e ícones da aba do navegador |
| `CONFIGURAR-SUPABASE.md` | Passo a passo pra criar o seu Supabase |

### Banco de dados

Uma tabela só, `projects`, com uma linha por projeto (`user_id`, `id`, `data` em JSON, `updated_at`,
`deleted`). As metas diárias e as anotações gerais são duas linhas especiais da mesma tabela, com os
ids fixos `__daily` e `__notes`. Um projeto excluído vira uma linha com `deleted = true`, pra que a
exclusão chegue nos outros aparelhos.

### Publicando uma versão nova

Ao mudar qualquer arquivo, aumente o número em `version.txt` **e** o `?v=` de todos os arquivos no
`index.html`. Quem estiver com o site aberto recebe a atualização sozinho.

## Segurança

- A chave em `config.js` é a **publishable key** do Supabase. Ela foi feita pra ficar pública, porque
  qualquer site que usa Supabase entrega essa chave pro navegador. Sozinha, ela não dá acesso a nenhum dado.
- Quem protege os dados é o **Row Level Security**: cada linha da tabela só pode ser lida ou alterada
  pela conta dona dela.
- A criação de novas contas está desligada no Supabase deste projeto.
- Nenhuma chave secreta (`secret` / `service_role`) fica neste repositório.

## Use você também

**Qualquer pessoa pode usar, copiar e adaptar o Mind Room**, inclusive pra uso próprio ou pra
melhorar o projeto (veja a [licença](#licença)).

Este repositório aponta pro Supabase do autor. Se você abrir como está, vai ver só a tela de login,
sem conseguir entrar nem ver nada. Pra ter o seu:

1. Faça um **fork** deste repositório (botão *Fork*, no alto da página do GitHub).
2. Crie o seu Supabase seguindo o [CONFIGURAR-SUPABASE.md](CONFIGURAR-SUPABASE.md).
3. Troque `SUPABASE_URL` e `SUPABASE_KEY` em `config.js` pelos do **seu** projeto.
   Se deixar os dois vazios, o Mind Room funciona sem login, guardando tudo só no navegador.

### Publicar no GitHub Pages

1. No seu fork, abra **Settings** → **Pages**.
2. Em **Source**, escolha **Deploy from a branch**. Depois escolha a branch **main**, a pasta **/ (root)** e clique em **Save**.
3. Em 1 ou 2 minutos o site fica no ar em `https://seu-usuario.github.io/mind-room/`.

### Rodar no computador

Abra a pasta com qualquer servidor local, por exemplo:

```bash
python -m http.server 5500
```

e acesse `http://localhost:5500`.

## Créditos

- **Ideia e direção do projeto:** [Emanoel Paiva](https://github.com/Emanoel-Paiva)
- **Código:** criado com [Claude Code](https://claude.com/claude-code), a partir das ideias e pedidos do autor

## Licença

[MIT](LICENSE): pode usar, copiar, modificar e distribuir à vontade, desde que mantenha o aviso de
direitos autorais e os créditos.
