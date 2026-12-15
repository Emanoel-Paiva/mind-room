# Guardar o Mind Room no Supabase

Uns 15 minutos, uma vez só. Depois você entra no Mind Room com **e-mail e senha** e seus
projetos aparecem em qualquer computador ou celular.

**Por que é seguro:**
- Cada projeto fica numa tabela com uma regra (RLS): só a conta dona consegue ler ou mexer.
- A chave que vai no site é **pública por natureza**. Sozinha, ela não abre nada: sem o seu login, a tabela aparece vazia.
- Você vai **desligar a criação de contas**, então ninguém além de você consegue nem se cadastrar.

## 1. Criar a conta e o projeto

1. Abra https://supabase.com e clique em **Start your project**. Crie a conta (pode ser com o GitHub).
2. Clique em **New project**:
   - **Name**: `mind-room`
   - **Database Password**: clique em **Generate a password** e guarde num lugar seguro.
     Você quase nunca vai usar, mas não perca.
   - **Region**: **South America (São Paulo)**.
   - Plano **Free**.
3. Clique em **Create new project** e espere uns 2 minutos até ele ficar pronto.

## 2. Criar a tabela (copiar e colar)

1. No menu da esquerda, abra **SQL Editor** e depois **New query**.
2. Cole tudo abaixo e clique em **Run**. Deve aparecer "Success. No rows returned".

```sql
-- Um projeto do Mind Room por linha. Só o dono enxerga.
create table public.projects (
  user_id    uuid    not null default auth.uid() references auth.users on delete cascade,
  id         text    not null,
  data       jsonb,
  updated_at bigint  not null,
  deleted    boolean not null default false,
  primary key (user_id, id)
);

alter table public.projects enable row level security;

create policy "dono le"     on public.projects for select to authenticated using ((select auth.uid()) = user_id);
create policy "dono cria"   on public.projects for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "dono altera" on public.projects for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "dono apaga"  on public.projects for delete to authenticated using ((select auth.uid()) = user_id);

grant select, insert, update, delete on public.projects to authenticated;
revoke all on public.projects from anon;
```

## 3. Criar o seu usuário

1. No menu da esquerda, abra **Authentication** → **Users**.
2. Clique em **Add user** → **Create new user**.
3. Coloque o seu e-mail e uma senha forte. Marque **Auto Confirm User**.
4. Clique em **Create user**.

Esse é o e-mail e a senha que você vai usar pra entrar no Mind Room. Guarde a senha no gerenciador
de senhas do navegador.

## 4. Desligar a criação de contas (importante)

1. Ainda em **Authentication**, abra **Sign In / Providers** (em algumas versões fica em **Settings**).
2. Desligue **Allow new users to sign up**.
3. Clique em **Save**.

Pronto: só a conta que você criou no passo 3 existe, e ninguém consegue criar outra.

## 5. Pegar o endereço e a chave

1. Abra **Project Settings** (engrenagem no menu da esquerda).
2. Em **Data API**, copie o **Project URL** (algo como `https://abcdefghijk.supabase.co`).
3. Em **API Keys**, copie a **Publishable key** (começa com `sb_publishable_...`).
   Se só aparecer o modelo antigo, copie a **anon public**.

> ⚠️ **Nunca** use a chave **secret** nem a **service_role**. Essas sim são senhas mestras e
> não podem ir pro site.

## 6. Colocar no Mind Room

Abra o arquivo `config.js` na pasta do Mind Room e cole os dois valores entre as aspas:

```js
const SUPABASE_URL = "https://abcdefghijk.supabase.co";
const SUPABASE_KEY = "sb_publishable_...";
```

Depois publique o site. No [README](README.md#publicar-no-github-pages) tem o passo a passo do GitHub Pages.

## Como funciona no dia a dia

- **Tudo fica só na sua conta do Supabase.** O navegador não guarda projetos, metas nem anotações:
  ao abrir o site, tudo é carregado da conta. Por isso, abrir em outro navegador ou aparelho nunca
  sobrescreve nem apaga nada.
- **Primeira vez em cada aparelho:** abra o site, entre com e-mail e senha, e seus projetos aparecem.
- O botão **Salvo** (no alto, à direita) mostra se está tudo guardado.
  Clique nele pra **Atualizar agora** ou **Sair da conta**.
- **Precisa de internet** pra abrir. Se a internet cair com o site aberto, o botão mostra "Sem internet" e
  o que você mudar salva sozinho quando ela voltar (não feche a aba antes disso).
- **Mudou em outro aparelho?** A mudança aparece em até 15 segundos, ou na hora quando você volta pra aba.
- Se o mesmo projeto for mexido em dois aparelhos ao mesmo tempo, vale o que foi salvo por último.
- **Só é excluído da conta o que você exclui** clicando em excluir.
- **Cópia de segurança:** no botão **Salvo** dá pra **Baixar cópia de segurança** (um arquivo .json com tudo)
  e **Importar cópia de segurança** (só acrescenta os projetos que não estão na conta, nunca apaga nada).
- **Projetos antigos no navegador:** versões antigas do app guardavam projetos no navegador. Se algum
  deles não estiver na conta, aparece uma bolinha laranja no botão **Salvo** e a opção
  **Recuperar projetos deste navegador**.

## Bom saber

- **Plano grátis pausa por inatividade:** se ninguém usar o Mind Room por uns 7 dias, o Supabase pausa
  o projeto. Nada se perde. É só entrar em https://supabase.com/dashboard e clicar em **Restore project**.
  Usando toda semana, isso não acontece.
- **Esqueceu a senha?** Em **Authentication → Users**, clique no seu usuário e procure a opção de
  redefinir a senha. **Não apague o usuário:** apagar o usuário apaga junto
  todos os projetos dele.
