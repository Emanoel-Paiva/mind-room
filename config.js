/* =========================================================
   Configuração do Supabase (onde seus projetos ficam guardados)
   Passo a passo: CONFIGURAR-SUPABASE.md

   Os dois valores ficam em: Supabase → seu projeto → Project Settings → API Keys / Data API.
   Eles NÃO são senhas: podem ficar públicos. Quem protege seus dados é o login
   e as regras de segurança (RLS) que você criou no passo a passo.

   Deixe vazio pra usar o Mind Room só neste navegador, sem login.
   ========================================================= */
const SUPABASE_URL = "https://mroinmnfzalmbrysemid.supabase.co";   // ex.: "https://abcdefghijk.supabase.co"
const SUPABASE_KEY = "sb_publishable_7QBrKlHAAW7e0G4p4MHC-A_alwIPLj_";   // a chave "publishable" (sb_publishable_...) ou a "anon public"
