<p align="center">
  <img src="img/logo-icon.png" alt="Mind Room" width="96">
</p>

<h1 align="center">Mind Room</h1>

<p align="center">
  Organizador de projetos pessoais, com tarefas, links e pomodoro.<br>
  <a href="https://emanoel-paiva.github.io/mind-room/"><b>emanoel-paiva.github.io/mind-room</b></a>
</p>

---

## Sobre

O Mind Room nasceu com um objetivo simples: **facilitar a organização de tarefas**. Ele reúne num só
lugar os projetos pessoais (estudos, sites, ideias), com as tarefas, os links importantes e o tempo
de foco de cada um.

O visual lembra o Spotify, com as cores escuras e azuis do Zorin OS. Cada projeto tem uma página no
estilo Google Classroom, com mural de tarefas, lista por status e os links do projeto.

Os dados ficam numa conta do [Supabase](https://supabase.com). Você entra com e-mail e senha e os
projetos aparecem em qualquer computador ou celular.

## Funcionalidades

- **Projetos** com ícone ilustrado, cor, status (ideia, em andamento, pausado, concluído) e descrição
- **Tarefas** com status (a fazer, fazendo, bloqueada, concluída), data de entrega e descrição com
  texto rico: negrito, itálico, listas, tamanho de texto e links
- **Cumprimento** que muda com a hora (boa madrugada, bom dia, boa tarde, boa noite) e usa o seu nome.
  Clique no nome pra mudar
- **Anotações gerais**: no Início, o painel da direita guarda links e lembretes que não são de
  nenhum projeto. Só título e o anexo (um texto ou um link)
- **Metas diárias** no Início: o que você quer fazer todo dia, com um check por dia, sequência de dias
  seguidos e os últimos 7 dias. Virou o dia, tudo aparece desmarcado de novo
- **Lembretes**: marque um item como *Lembrete* e ele vira só uma anotação, fora da contagem
  de tarefas e do progresso. Volte pra um status de tarefa quando quiser
- **Links**: anexe links nas tarefas. Eles ficam reunidos na aba Links, agrupados por tarefa
- **Panorama** com totais, projetos em andamento e progresso de cada um
- **Pomodoro** compacto no canto da tela, que soma o tempo de foco em cada projeto
- **Tudo salvo na sua conta (Supabase)**: nada fica guardado no navegador. Abra em qualquer navegador
  ou aparelho e seus projetos, metas e anotações estão lá, sem risco de um sobrescrever o outro
- Clique com o botão direito num projeto, link, meta ou anotação pra editar ou excluir, e no espaço vazio do
  menu lateral pra criar um projeto. O logo leva pro Início
- Atalhos: `N` cria um projeto, `/` busca, `Espaço` inicia ou pausa o pomodoro

## Tecnologias

- HTML, CSS e JavaScript puros, sem framework e sem etapa de build
- [Supabase](https://supabase.com) (Auth + Postgres com Row Level Security) para login e dados
- GitHub Pages para hospedagem

## Estrutura

| Arquivo | O que faz |
| --- | --- |
| `index.html` | Estrutura da página |
| `style.css` | Visual (tema escuro) |
| `script.js` | Projetos, tarefas, telas e pomodoro |
| `links.js` | Aba Links e links anexados nas tarefas |
| `daily.js` | Metas diárias do Início |
| `notes.js` | Anotações gerais (painel da direita, no Início) |
| `editor.js` | Editor de texto da descrição das tarefas |
| `icons.js` | Ícones ilustrados dos projetos |
| `sync.js` | Login e sincronização com o Supabase |
| `config.js` | Endereço e chave pública do Supabase |
| `img/` | Logo e ícones da aba do navegador |
| `version.txt` | Versão publicada. Ao mudar algo, aumente esse número **e** o `?v=` no `index.html`: quem estiver com o site aberto recebe a atualização sozinho |
| `CONFIGURAR-SUPABASE.md` | Passo a passo pra criar o seu Supabase |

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
