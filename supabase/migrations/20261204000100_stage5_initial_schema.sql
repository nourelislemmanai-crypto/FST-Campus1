-- FST Campus — Stage 5 initial schema
-- Safe to run on a fresh Supabase project. No official faculty data is inserted.

begin;

create extension if not exists pgcrypto;

do $$
begin
  create type public.user_role as enum ('student', 'teacher', 'admin');
exception
  when duplicate_object then null;
end
$$;

do $$
begin
  create type public.preferred_language as enum ('fr', 'ar');
exception
  when duplicate_object then null;
end
$$;

do $$
begin
  create type public.announcement_audience as enum ('all', 'student', 'teacher', 'admin');
exception
  when duplicate_object then null;
end
$$;

do $$
begin
  create type public.notification_type as enum ('system', 'announcement', 'account');
exception
  when duplicate_object then null;
end
$$;

do $$
begin
  create type public.admin_permission as enum (
    'manage_users',
    'manage_academic_structure',
    'manage_announcements',
    'moderate_content',
    'view_audit_logs'
  );
exception
  when duplicate_object then null;
end
$$;

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role public.user_role not null default 'student',
  full_name text not null check (char_length(btrim(full_name)) between 2 and 120),
  email text not null,
  phone text check (phone is null or char_length(phone) <= 30),
  preferred_language public.preferred_language not null default 'fr',
  avatar_url text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists profiles_email_lower_idx
  on public.profiles (lower(email));
create index if not exists profiles_role_idx on public.profiles (role);
create index if not exists profiles_active_idx on public.profiles (is_active);

create table if not exists public.academic_departments (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[A-Z0-9_-]{2,20}$'),
  name_fr text not null check (char_length(btrim(name_fr)) between 2 and 160),
  name_ar text not null check (char_length(btrim(name_ar)) between 2 and 160),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.academic_levels (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[A-Z0-9_-]{1,20}$'),
  name_fr text not null check (char_length(btrim(name_fr)) between 2 and 120),
  name_ar text not null check (char_length(btrim(name_ar)) between 2 and 120),
  rank integer not null unique check (rank > 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.academic_groups (
  id uuid primary key default gen_random_uuid(),
  department_id uuid not null references public.academic_departments (id) on delete restrict,
  level_id uuid not null references public.academic_levels (id) on delete restrict,
  code text not null check (char_length(btrim(code)) between 1 and 30),
  name_fr text check (name_fr is null or char_length(btrim(name_fr)) <= 120),
  name_ar text check (name_ar is null or char_length(btrim(name_ar)) <= 120),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (department_id, level_id, code),
  unique (id, department_id, level_id)
);

create index if not exists academic_groups_department_idx
  on public.academic_groups (department_id);
create index if not exists academic_groups_level_idx
  on public.academic_groups (level_id);

create table if not exists public.student_profiles (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  student_number text unique check (
    student_number is null or char_length(btrim(student_number)) between 3 and 40
  ),
  department_id uuid references public.academic_departments (id) on delete set null,
  level_id uuid references public.academic_levels (id) on delete set null,
  group_id uuid references public.academic_groups (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists student_profiles_department_idx
  on public.student_profiles (department_id);
create index if not exists student_profiles_level_idx
  on public.student_profiles (level_id);
create index if not exists student_profiles_group_idx
  on public.student_profiles (group_id);

create table if not exists public.teacher_profiles (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  employee_number text unique check (
    employee_number is null or char_length(btrim(employee_number)) between 3 and 40
  ),
  department_id uuid references public.academic_departments (id) on delete set null,
  title text check (title is null or char_length(btrim(title)) <= 120),
  office_room text check (office_room is null or char_length(btrim(office_room)) <= 40),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists teacher_profiles_department_idx
  on public.teacher_profiles (department_id);

create table if not exists public.admin_profiles (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  function_title text check (function_title is null or char_length(btrim(function_title)) <= 120),
  notes text check (notes is null or char_length(notes) <= 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.admin_permissions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  permission public.admin_permission not null,
  granted_by uuid references public.profiles (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  unique (user_id, permission)
);

create index if not exists admin_permissions_user_idx
  on public.admin_permissions (user_id);

create table if not exists public.academic_announcements (
  id uuid primary key default gen_random_uuid(),
  title_fr text not null check (char_length(btrim(title_fr)) between 3 and 200),
  title_ar text not null check (char_length(btrim(title_ar)) between 3 and 200),
  body_fr text not null check (char_length(btrim(body_fr)) between 3 and 10000),
  body_ar text not null check (char_length(btrim(body_ar)) between 3 and 10000),
  audience public.announcement_audience not null default 'all',
  department_id uuid references public.academic_departments (id) on delete set null,
  level_id uuid references public.academic_levels (id) on delete set null,
  is_published boolean not null default false,
  published_at timestamptz,
  created_by uuid references public.profiles (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint academic_announcements_published_at_check
    check (not is_published or published_at is not null)
);

create index if not exists academic_announcements_published_idx
  on public.academic_announcements (is_published, published_at desc);
create index if not exists academic_announcements_audience_idx
  on public.academic_announcements (audience);
create index if not exists academic_announcements_department_idx
  on public.academic_announcements (department_id);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  title_fr text not null check (char_length(btrim(title_fr)) between 2 and 200),
  title_ar text not null check (char_length(btrim(title_ar)) between 2 and 200),
  body_fr text not null check (char_length(btrim(body_fr)) between 2 and 4000),
  body_ar text not null check (char_length(btrim(body_ar)) between 2 and 4000),
  type public.notification_type not null default 'system',
  link text check (link is null or char_length(link) <= 500),
  is_read boolean not null default false,
  read_at timestamptz,
  created_at timestamptz not null default now(),
  constraint notifications_read_at_check
    check (not is_read or read_at is not null)
);

create index if not exists notifications_user_idx
  on public.notifications (user_id, is_read, created_at desc);

-- ---------------------------------------------------------------------------
-- Helper functions
-- ---------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace function public.current_user_role()
returns public.user_role
language sql
stable
security definer
set search_path = public
as $$
  select role
  from public.profiles
  where id = auth.uid()
    and is_active = true;
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'admin'
      and is_active = true
  );
$$;

create or replace function public.has_admin_permission(permission_name public.admin_permission)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.is_admin()
    and exists (
      select 1
      from public.admin_permissions
      where user_id = auth.uid()
        and permission = permission_name
    );
$$;

create or replace function public.current_user_department_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (select department_id from public.student_profiles where user_id = auth.uid()),
    (select department_id from public.teacher_profiles where user_id = auth.uid())
  );
$$;

create or replace function public.current_user_level_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select level_id
  from public.student_profiles
  where user_id = auth.uid();
$$;

create or replace function public.mark_notification_read(notification_id uuid)
returns void
language sql
security definer
set search_path = public
as $$
  update public.notifications
  set is_read = true,
      read_at = coalesce(read_at, now())
  where id = notification_id
    and user_id = auth.uid();
$$;

-- ---------------------------------------------------------------------------
-- Triggers
-- ---------------------------------------------------------------------------

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  requested_role public.user_role;
  display_name text;
  requested_language public.preferred_language;
  profile_email text;
begin
  requested_role := case new.raw_user_meta_data ->> 'role'
    when 'teacher' then 'teacher'::public.user_role
    else 'student'::public.user_role
  end;

  display_name := nullif(btrim(coalesce(new.raw_user_meta_data ->> 'full_name', '')), '');
  if display_name is null then
    display_name := split_part(coalesce(new.email, 'utilisateur'), '@', 1);
  end if;

  requested_language := case new.raw_user_meta_data ->> 'preferred_language'
    when 'ar' then 'ar'::public.preferred_language
    else 'fr'::public.preferred_language
  end;

  profile_email := coalesce(new.email, new.id::text || '@placeholder.invalid');

  insert into public.profiles (id, role, full_name, email, preferred_language)
  values (new.id, requested_role, left(display_name, 120), profile_email, requested_language);

  if requested_role = 'teacher' then
    insert into public.teacher_profiles (user_id) values (new.id);
  else
    insert into public.student_profiles (user_id) values (new.id);
  end if;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.protect_profile_privileges()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is not null and new.created_at is distinct from old.created_at then
    raise exception 'The profile creation date cannot be changed';
  end if;

  if auth.uid() is not null and new.email is distinct from old.email then
    raise exception 'The profile email can only be changed through the authentication service';
  end if;

  if auth.uid() is not null
     and not public.is_admin()
     and (
       new.role is distinct from old.role
       or new.is_active is distinct from old.is_active
     ) then
    raise exception 'Only administrators can change a role or activation status';
  end if;

  if auth.uid() is not null
     and new.id = auth.uid()
     and new.role is distinct from old.role then
    raise exception 'Administrators cannot change their own role';
  end if;

  return new;
end;
$$;

create or replace function public.protect_student_academic_fields()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is not null
     and not public.is_admin()
     and (
       new.student_number is distinct from old.student_number
       or new.department_id is distinct from old.department_id
       or new.level_id is distinct from old.level_id
       or new.group_id is distinct from old.group_id
     ) then
    raise exception 'Academic student data is managed by the administration';
  end if;

  return new;
end;
$$;

create or replace function public.protect_teacher_official_fields()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is not null
     and not public.is_admin()
     and (
       new.employee_number is distinct from old.employee_number
       or new.department_id is distinct from old.department_id
       or new.title is distinct from old.title
       or new.office_room is distinct from old.office_room
     ) then
    raise exception 'Official teacher data is managed by the administration';
  end if;

  return new;
end;
$$;

create or replace function public.validate_student_academic_path()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  group_department uuid;
  group_level uuid;
begin
  if new.group_id is not null then
    select department_id, level_id
    into group_department, group_level
    from public.academic_groups
    where id = new.group_id;

    if not found then
      raise exception 'The selected academic group does not exist';
    end if;

    if new.department_id is null then
      new.department_id := group_department;
    end if;

    if new.level_id is null then
      new.level_id := group_level;
    end if;

    if new.department_id is distinct from group_department
       or new.level_id is distinct from group_level then
      raise exception 'The academic group does not match the selected department and level';
    end if;
  end if;

  return new;
end;
$$;

create or replace function public.set_announcement_published_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.is_published and new.published_at is null then
    new.published_at := now();
  end if;

  if not new.is_published then
    new.published_at := null;
  end if;

  return new;
end;
$$;

create or replace function public.protect_notification_updates()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is not null
     and not public.is_admin()
     and (
       new.user_id is distinct from old.user_id
       or new.title_fr is distinct from old.title_fr
       or new.title_ar is distinct from old.title_ar
       or new.body_fr is distinct from old.body_fr
       or new.body_ar is distinct from old.body_ar
       or new.type is distinct from old.type
       or new.link is distinct from old.link
       or new.created_at is distinct from old.created_at
     ) then
    raise exception 'Only the read status of a notification can be changed';
  end if;

  if new.is_read and new.read_at is null then
    new.read_at := now();
  end if;

  if not new.is_read then
    new.read_at := null;
  end if;

  return new;
end;
$$;

create or replace function public.set_admin_permission_grantor()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is not null then
    new.granted_by := auth.uid();
  end if;

  return new;
end;
$$;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists profiles_protect_privileges on public.profiles;
create trigger profiles_protect_privileges
  before update on public.profiles
  for each row execute function public.protect_profile_privileges();

drop trigger if exists student_profiles_set_updated_at on public.student_profiles;
create trigger student_profiles_set_updated_at
  before update on public.student_profiles
  for each row execute function public.set_updated_at();

drop trigger if exists student_profiles_protect_fields on public.student_profiles;
create trigger student_profiles_protect_fields
  before update on public.student_profiles
  for each row execute function public.protect_student_academic_fields();

drop trigger if exists student_profiles_validate_path on public.student_profiles;
create trigger student_profiles_validate_path
  before insert or update on public.student_profiles
  for each row execute function public.validate_student_academic_path();

drop trigger if exists teacher_profiles_set_updated_at on public.teacher_profiles;
create trigger teacher_profiles_set_updated_at
  before update on public.teacher_profiles
  for each row execute function public.set_updated_at();

drop trigger if exists teacher_profiles_protect_fields on public.teacher_profiles;
create trigger teacher_profiles_protect_fields
  before update on public.teacher_profiles
  for each row execute function public.protect_teacher_official_fields();

drop trigger if exists admin_profiles_set_updated_at on public.admin_profiles;
create trigger admin_profiles_set_updated_at
  before update on public.admin_profiles
  for each row execute function public.set_updated_at();

drop trigger if exists admin_permissions_set_grantor on public.admin_permissions;
create trigger admin_permissions_set_grantor
  before insert on public.admin_permissions
  for each row execute function public.set_admin_permission_grantor();

drop trigger if exists academic_departments_set_updated_at on public.academic_departments;
create trigger academic_departments_set_updated_at
  before update on public.academic_departments
  for each row execute function public.set_updated_at();

drop trigger if exists academic_levels_set_updated_at on public.academic_levels;
create trigger academic_levels_set_updated_at
  before update on public.academic_levels
  for each row execute function public.set_updated_at();

drop trigger if exists academic_groups_set_updated_at on public.academic_groups;
create trigger academic_groups_set_updated_at
  before update on public.academic_groups
  for each row execute function public.set_updated_at();

drop trigger if exists academic_announcements_set_updated_at on public.academic_announcements;
create trigger academic_announcements_set_updated_at
  before update on public.academic_announcements
  for each row execute function public.set_updated_at();

drop trigger if exists academic_announcements_set_published_at on public.academic_announcements;
create trigger academic_announcements_set_published_at
  before insert or update on public.academic_announcements
  for each row execute function public.set_announcement_published_at();

drop trigger if exists notifications_protect_updates on public.notifications;
create trigger notifications_protect_updates
  before update on public.notifications
  for each row execute function public.protect_notification_updates();

commit;
