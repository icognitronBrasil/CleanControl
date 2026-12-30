# CleanControl — Versão Web de Teste (Multi-Empresa)

Esta pasta é uma cópia isolada do projeto para publicação online gratuita, sem alterar o aplicativo desktop original.

## Passo 1: Criar banco gratuito no Supabase
1. Crie uma conta gratuita em https://supabase.com
2. Crie um novo projeto.
3. No menu **SQL Editor**, cole e execute o conteúdo de `supabase/schema.sql`.
4. Em **Project Settings -> API**, copie:
   - `Project URL` (`VITE_SUPABASE_URL`)
   - `anon public` (`VITE_SUPABASE_ANON_KEY`)

## Passo 2: Hospedar gratuitamente na Vercel
1. Suba esta pasta (`versao-web-teste`) para um repositório no GitHub.
2. Acesse https://vercel.com, importe o repositório e selecione:
   - **Framework Preset**: `Vite`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
3. Em **Environment Variables**, adicione `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY`.
4. Clique em **Deploy**.

## Como funciona o isolamento
- Cada empresa que criar uma conta na tela inicial (`AuthGate`) ganha automaticamente um `company_id` único e 14 dias de teste.
- As políticas **RLS** do PostgreSQL garantem que cada empresa acesse apenas os próprios dados.
