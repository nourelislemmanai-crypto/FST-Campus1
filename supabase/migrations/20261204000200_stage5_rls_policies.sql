-- FST Campus — Stage 5 Row Level Security
-- Permissions are enforced in PostgreSQL, not only in React.

begin;

alter table public.profiles enable row level security;
alter table public.student_profiles enable row level security;
alter table public.teacher_profiles enable row level security;
alter table public.admin_profiles enable row level security;
alter table public.admin_permissions enable row level security;
alter table public.academic_departments enable row level security;
alter table public.academic_levels enable row level security;
alter table public.academic_groups enable row level security;
alter table public.academic_announcements enable row level security;
alter table public.notifications enable row level security;

-- ---------------------------------------------------------------------------
-- Profiles
-- ---------------------------------------------------------------------------

drop policy if exists profiles_select_self on public.profiles;
create policy profiles_select_self
  on public.profiles for select
  to authenticated
  using (id = auth.uid());

drop policy if exists profiles_select_admin on public.profiles;
create policy profiles_select_admin
  on public.profiles for select
  to authenticated
  using (public.is_admin());

drop policy if exists profiles_update_self on public.profiles;
create policy profiles_update_self
  on public.profiles for update
  to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

drop policy if exists profiles_update_admin on public.profiles;
create policy profiles_update_admin
  on public.profiles for update
  to authenticated
  using (public.has_admin_permission('manage_users'))
  with check (public.has_admin_permission('manage_users'));

-- ---------------------------------------------------------------------------
-- Role-specific profiles
-- ---------------------------------------------------------------------------

drop policy if exists student_profiles_select_self on public.student_profiles;
create policy student_profiles_select_self
  on public.student_profiles for select
  to authenticated
  using (user_id = auth.uid());

drop policy if exists student_profiles_select_admin on public.student_profiles;
create policy student_profiles_select_admin
  on public.student_profiles for select
  to authenticated
  using (public.is_admin());

drop policy if exists student_profiles_manage_admin on public.student_profiles;
create policy student_profiles_manage_admin
  on public.student_profiles for all
  to authenticated
  using (
    public.has_admin_permission('manage_users')
    or public.has_admin_permission('manage_academic_structure')
  )
  with check (
    public.has_admin_permission('manage_users')
    or public.has_admin_permission('manage_academic_structure')
  );

drop policy if exists teacher_profiles_select_self on public.teacher_profiles;
create policy teacher_profiles_select_self
  on public.teacher_profiles for select
  to authenticated
  using (user_id = auth.uid());

drop policy if exists teacher_profiles_select_admin on public.teacher_profiles;
create policy teacher_profiles_select_admin
  on public.teacher_profiles for select
  to authenticated
  using (public.is_admin());

drop policy if exists teacher_profiles_manage_admin on public.teacher_profiles;
create policy teacher_profiles_manage_admin
  on public.teacher_profiles for all
  to authenticated
  using (
    public.has_admin_permission('manage_users')
    or public.has_admin_permission('manage_academic_structure')
  )
  with check (
    public.has_admin_permission('manage_users')
    or public.has_admin_permission('manage_academic_structure')
  );

drop policy if exists admin_profiles_select_self on public.admin_profiles;
create policy admin_profiles_select_self
  on public.admin_profiles for select
  to authenticated
  using (user_id = auth.uid());

drop policy if exists admin_profiles_select_admin on public.admin_profiles;
create policy admin_profiles_select_admin
  on public.admin_profiles for select
  to authenticated
  using (public.is_admin());

drop policy if exists admin_profiles_manage_admin on public.admin_profiles;
create policy admin_profiles_manage_admin
  on public.admin_profiles for all
  to authenticated
  using (public.has_admin_permission('manage_users'))
  with check (public.has_admin_permission('manage_users'));

-- ---------------------------------------------------------------------------
-- Admin permissions
-- ---------------------------------------------------------------------------

drop policy if exists admin_permissions_select_self on public.admin_permissions;
create policy admin_permissions_select_self
  on public.admin_permissions for select
  to authenticated
  using (user_id = auth.uid());

drop policy if exists admin_permissions_select_admin on public.admin_permissions;
create policy admin_permissions_select_admin
  on public.admin_permissions for select
  to authenticated
  using (public.is_admin());

drop policy if exists admin_permissions_manage_admin on public.admin_permissions;
create policy admin_permissions_manage_admin
  on public.admin_permissions for all
  to authenticated
  using (public.has_admin_permission('manage_users'))
  with check (public.has_admin_permission('manage_users'));

-- ---------------------------------------------------------------------------
-- Academic structure
-- ---------------------------------------------------------------------------

drop policy if exists academic_departments_select_active on public.academic_departments;
create policy academic_departments_select_active
  on public.academic_departments for select
  to authenticated
  using (is_active or public.is_admin());

drop policy if exists academic_departments_manage_admin on public.academic_departments;
create policy academic_departments_manage_admin
  on public.academic_departments for all
  to authenticated
  using (public.has_admin_permission('manage_academic_structure'))
  with check (public.has_admin_permission('manage_academic_structure'));

drop policy if exists academic_levels_select_active on public.academic_levels;
create policy academic_levels_select_active
  on public.academic_levels for select
  to authenticated
  using (is_active or public.is_admin());

drop policy if exists academic_levels_manage_admin on public.academic_levels;
create policy academic_levels_manage_admin
  on public.academic_levels for all
  to authenticated
  using (public.has_admin_permission('manage_academic_structure'))
  with check (public.has_admin_permission('manage_academic_structure'));

drop policy if exists academic_groups_select_active on public.academic_groups;
create policy academic_groups_select_active
  on public.academic_groups for select
  to authenticated
  using (is_active or public.is_admin());

drop policy if exists academic_groups_manage_admin on public.academic_groups;
create policy academic_groups_manage_admin
  on public.academic_groups for all
  to authenticated
  using (public.has_admin_permission('manage_academic_structure'))
  with check (public.has_admin_permission('manage_academic_structure'));

-- ---------------------------------------------------------------------------
-- Announcements
-- ---------------------------------------------------------------------------

drop policy if exists academic_announcements_select_authorized on public.academic_announcements;
create policy academic_announcements_select_authorized
  on public.academic_announcements for select
  to authenticated
  using (
    public.is_admin()
    or (
      is_published
      and (
        audience = 'all'
        or audience::text = public.current_user_role()::text
      )
      and (
        department_id is null
        or department_id = public.current_user_department_id()
      )
      and (
        level_id is null
        or level_id = public.current_user_level_id()
      )
    )
  );

drop policy if exists academic_announcements_manage_admin on public.academic_announcements;
create policy academic_announcements_manage_admin
  on public.academic_announcements for all
  to authenticated
  using (public.has_admin_permission('manage_announcements'))
  with check (public.has_admin_permission('manage_announcements'));

-- ---------------------------------------------------------------------------
-- Notifications
-- ---------------------------------------------------------------------------

drop policy if exists notifications_select_self on public.notifications;
create policy notifications_select_self
  on public.notifications for select
  to authenticated
  using (user_id = auth.uid());

drop policy if exists notifications_select_admin on public.notifications;
create policy notifications_select_admin
  on public.notifications for select
  to authenticated
  using (public.is_admin());

drop policy if exists notifications_update_self on public.notifications;
create policy notifications_update_self
  on public.notifications for update
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists notifications_update_admin on public.notifications;
create policy notifications_update_admin
  on public.notifications for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists notifications_delete_self on public.notifications;
create policy notifications_delete_self
  on public.notifications for delete
  to authenticated
  using (user_id = auth.uid() or public.is_admin());

drop policy if exists notifications_insert_admin on public.notifications;
create policy notifications_insert_admin
  on public.notifications for insert
  to authenticated
  with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- Privileges
-- ---------------------------------------------------------------------------

revoke all on public.profiles from anon;
revoke all on public.student_profiles from anon;
revoke all on public.teacher_profiles from anon;
revoke all on public.admin_profiles from anon;
revoke all on public.admin_permissions from anon;
revoke all on public.academic_departments from anon;
revoke all on public.academic_levels from anon;
revoke all on public.academic_groups from anon;
revoke all on public.academic_announcements from anon;
revoke all on public.notifications from anon;

grant select, insert, update, delete on public.profiles to authenticated;
grant select, insert, update, delete on public.student_profiles to authenticated;
grant select, insert, update, delete on public.teacher_profiles to authenticated;
grant select, insert, update, delete on public.admin_profiles to authenticated;
grant select, insert, update, delete on public.admin_permissions to authenticated;
grant select, insert, update, delete on public.academic_departments to authenticated;
grant select, insert, update, delete on public.academic_levels to authenticated;
grant select, insert, update, delete on public.academic_groups to authenticated;
grant select, insert, update, delete on public.academic_announcements to authenticated;
grant select, insert, update, delete on public.notifications to authenticated;

revoke all on function public.handle_new_user() from public;
revoke all on function public.set_updated_at() from public;
revoke all on function public.protect_profile_privileges() from public;
revoke all on function public.protect_student_academic_fields() from public;
revoke all on function public.protect_teacher_official_fields() from public;
revoke all on function public.validate_student_academic_path() from public;
revoke all on function public.set_announcement_published_at() from public;
revoke all on function public.protect_notification_updates() from public;
revoke all on function public.set_admin_permission_grantor() from public;

revoke all on function public.current_user_role() from public;
revoke all on function public.is_admin() from public;
revoke all on function public.has_admin_permission(public.admin_permission) from public;
revoke all on function public.current_user_department_id() from public;
revoke all on function public.current_user_level_id() from public;
revoke all on function public.mark_notification_read(uuid) from public;

grant execute on function public.current_user_role() to authenticated;
grant execute on function public.is_admin() to authenticated;
grant execute on function public.has_admin_permission(public.admin_permission) to authenticated;
grant execute on function public.current_user_department_id() to authenticated;
grant execute on function public.current_user_level_id() to authenticated;
grant execute on function public.mark_notification_read(uuid) to authenticated;

commit;
