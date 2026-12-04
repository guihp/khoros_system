-- KHOROS — Agenda: horários semanais do psicólogo + consultas agendadas.
-- Horários guardados em hora local de Brasília (America/Sao_Paulo, sem horário de verão).
-- Acesso só pela API (service role): RLS ligada sem policies para clientes.

create table if not exists psychologist_schedule (
  psychologist_id uuid primary key references users (id) on delete cascade,
  duracao_minutos integer not null default 50 check (duracao_minutos between 20 and 120),
  intervalo_minutos integer not null default 10 check (intervalo_minutos between 0 and 60),
  antecedencia_horas integer not null default 2 check (antecedencia_horas between 0 and 72),
  -- [{ "dia": 1, "inicio": "08:00", "fim": "12:00" }, ...]  dia: 0=domingo … 6=sábado
  janelas jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

do $$ begin
  create type appointment_status as enum ('SCHEDULED', 'CANCELLED');
exception when duplicate_object then null; end $$;

create table if not exists appointments (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references users (id),
  psychologist_id uuid not null references users (id),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  status appointment_status not null default 'SCHEDULED',
  cancelado_por uuid references users (id),
  cancelado_em timestamptz,
  motivo_cancelamento text,
  session_id uuid references sessions (id),
  created_at timestamptz not null default now(),
  check (ends_at > starts_at),
  check (patient_id <> psychologist_id)
);

-- Um horário só pode ter uma consulta ativa por psicólogo (corrida entre pacientes).
create unique index if not exists appointments_psy_slot_uniq
  on appointments (psychologist_id, starts_at) where status = 'SCHEDULED';
create index if not exists appointments_patient_idx on appointments (patient_id, starts_at desc);
create index if not exists appointments_psy_idx on appointments (psychologist_id, starts_at desc);

alter table psychologist_schedule enable row level security;
alter table appointments enable row level security;
revoke all on psychologist_schedule, appointments from anon, authenticated;
