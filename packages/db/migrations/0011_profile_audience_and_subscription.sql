-- Modelo de assinatura (dez/2026): sem cobrança por minuto, sem avaliações.
-- Novos campos do perfil profissional para o piloto / NR-1.

alter table psychologist_profiles
  add column if not exists publico_atendido text[] not null default '{}',
  add column if not exists atende_empresas boolean not null default false;

comment on column psychologist_profiles.publico_atendido is
  'Públicos atendidos (Adultos, Adolescentes, Casais, Idosos, Famílias...).';
comment on column psychologist_profiles.atende_empresas is
  'Aceita atendimentos via empresas (NR-1), sindicatos e convênios.';

-- Cobrança por minuto desligada (o runtime lê esta chave; ausente = desligada).
insert into platform_settings (key, value) values ('cobranca_por_minuto', 'false')
  on conflict (key) do nothing;
