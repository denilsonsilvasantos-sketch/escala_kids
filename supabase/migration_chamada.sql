-- Escala Mevam Kids - Migração Chamada (Comparecimento / Assiduidade)
-- Execute este script no Supabase Dashboard > SQL Editor > New query
-- Este script é 100% seguro e NÃO apaga nenhuma escala ou voluntário existente.

alter table public.escala_entries
  add column if not exists attendance text not null default 'nao_registrado'
  check (attendance in ('nao_registrado', 'presente', 'faltou'));

create index if not exists idx_escala_entries_attendance
  on public.escala_entries (date, attendance);
