
-- Таблица личного состава Академии
create table if not exists public.personnel (
  id uuid primary key default gen_random_uuid(),
  first_name text not null,
  last_name text not null,
  game_number text not null unique
    check (game_number ~ '^[0-9]{6}$'),
  person_type text not null
    check (person_type in (
      'Курсант',
      'Сотрудник Академии войск Национальной гвардии'
    )),
  rank text not null
    check (rank in (
      'Рядовой','Младший сержант','Сержант',
      'Старший сержант','Старшина','Прапорщик',
      'Старший прапорщик','Младший лейтенант',
      'Лейтенант','Старший лейтенант','Капитан',
      'Майор','Подполковник','Полковник'
    )),
  accepted_on date not null,
  created_at timestamptz not null default now()
);

-- Таблица списка администраторов
create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade
);

-- Включаем защиту таблиц
alter table public.personnel enable row level security;
alter table public.admin_users enable row level security;

-- Посетители могут смотреть реестр
create policy "Public can read personnel"
on public.personnel
for select to anon, authenticated
using (true);

-- Пользователь может проверить только собственную запись администратора
create policy "Admins can read own admin status"
on public.admin_users
for select to authenticated
using (user_id = auth.uid());

-- Только назначенные администраторы могут добавлять записи
create policy "Admins can insert personnel"
on public.personnel
for insert to authenticated
with check (
  exists (
    select 1 from public.admin_users
    where user_id = auth.uid()
  )
);

-- Только назначенные администраторы могут редактировать записи
create policy "Admins can update personnel"
on public.personnel
for update to authenticated
using (
  exists (
    select 1 from public.admin_users
    where user_id = auth.uid()
  )
)
with check (
  exists (
    select 1 from public.admin_users
    where user_id = auth.uid()
  )
);

-- Только назначенные администраторы могут удалять записи
create policy "Admins can delete personnel"
on public.personnel
for delete to authenticated
using (
  exists (
    select 1 from public.admin_users
    where user_id = auth.uid()
  )
);
