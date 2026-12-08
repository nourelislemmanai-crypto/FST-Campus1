import type {
  AcademicDepartment,
  AcademicGroup,
  AcademicLevel,
  AdminPermissionName,
  UserRole,
} from '../../types/database'
import {
  backendError,
  notConfigured,
  ok,
  resolveClient,
  type DbClient,
  type ServiceResult,
} from './client.ts'

/**
 * Real academic structure service (academic_departments / levels /
 * groups, SQL 01). Read: active rows for authenticated users (admin
 * also sees inactive). Write: `manage_academic_structure` permission,
 * enforced by RLS; the UI gate only mirrors it.
 */

export interface AcademicStructure {
  departments: AcademicDepartment[]
  levels: AcademicLevel[]
  groups: AcademicGroup[]
}

export function canManageStructure(
  role: UserRole | null,
  permissions: AdminPermissionName[],
): boolean {
  return (
    role === 'admin' && permissions.includes('manage_academic_structure')
  )
}

const DEPARTMENT_CODE = /^[A-Z0-9_-]{2,20}$/
const LEVEL_CODE = /^[A-Z0-9_-]{1,20}$/

export interface DepartmentInput {
  code: string
  nameFr: string
  nameAr: string
  isActive: boolean
}

export interface LevelInput {
  code: string
  nameFr: string
  nameAr: string
  rank: number
  isActive: boolean
}

export interface GroupInput {
  code: string
  nameFr: string
  nameAr: string
  departmentId: string
  levelId: string
  isActive: boolean
}

export function validateDepartmentInput(input: DepartmentInput): string[] {
  const errors: string[] = []
  if (!DEPARTMENT_CODE.test(input.code.trim())) errors.push('code')
  if (input.nameFr.trim().length < 2) errors.push('nameFr')
  if (input.nameAr.trim().length < 2) errors.push('nameAr')
  return errors
}

export function validateLevelInput(input: LevelInput): string[] {
  const errors: string[] = []
  if (!LEVEL_CODE.test(input.code.trim())) errors.push('code')
  if (input.nameFr.trim().length < 2) errors.push('nameFr')
  if (input.nameAr.trim().length < 2) errors.push('nameAr')
  if (!Number.isInteger(input.rank) || input.rank <= 0) errors.push('rank')
  return errors
}

export function validateGroupInput(input: GroupInput): string[] {
  const errors: string[] = []
  if (input.code.trim().length < 1 || input.code.trim().length > 30) {
    errors.push('code')
  }
  if (!input.departmentId) errors.push('departmentId')
  if (!input.levelId) errors.push('levelId')
  return errors
}

export async function listAcademicStructure(
  client?: DbClient,
): Promise<ServiceResult<AcademicStructure>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const [departments, levels, groups] = await Promise.all([
    db.from('academic_departments').select('*').order('code'),
    db.from('academic_levels').select('*').order('rank'),
    db.from('academic_groups').select('*').order('code'),
  ])
  const failure = departments.error ?? levels.error ?? groups.error
  if (failure) return backendError(failure.message)
  return ok({
    departments: departments.data ?? [],
    levels: levels.data ?? [],
    groups: groups.data ?? [],
  })
}

type StructureTable =
  | 'academic_departments'
  | 'academic_levels'
  | 'academic_groups'

async function insertRow<T>(
  table: StructureTable,
  payload: Record<string, unknown>,
  client?: DbClient,
): Promise<ServiceResult<T>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { data, error } = await db
    .from(table)
    .insert(payload as never)
    .select('*')
    .single()
  if (error) return backendError(error.message)
  return ok(data as T)
}

async function updateRow<T>(
  table: StructureTable,
  id: string,
  payload: Record<string, unknown>,
  client?: DbClient,
): Promise<ServiceResult<T>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { data, error } = await db
    .from(table)
    .update(payload as never)
    .eq('id', id)
    .select('*')
    .single()
  if (error) return backendError(error.message)
  return ok(data as T)
}

async function deleteRow(
  table: StructureTable,
  id: string,
  client?: DbClient,
): Promise<ServiceResult<true>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { error } = await db.from(table).delete().eq('id', id)
  if (error) return backendError(error.message)
  return ok(true)
}

function departmentPayload(input: DepartmentInput) {
  return {
    code: input.code.trim(),
    name_fr: input.nameFr.trim(),
    name_ar: input.nameAr.trim(),
    is_active: input.isActive,
  }
}

function levelPayload(input: LevelInput) {
  return {
    code: input.code.trim(),
    name_fr: input.nameFr.trim(),
    name_ar: input.nameAr.trim(),
    rank: input.rank,
    is_active: input.isActive,
  }
}

function groupPayload(input: GroupInput) {
  return {
    code: input.code.trim(),
    name_fr: input.nameFr.trim() || null,
    name_ar: input.nameAr.trim() || null,
    department_id: input.departmentId,
    level_id: input.levelId,
    is_active: input.isActive,
  }
}

export function createDepartment(input: DepartmentInput, client?: DbClient) {
  const errors = validateDepartmentInput(input)
  if (errors.length > 0) {
    return Promise.resolve(
      backendError<AcademicDepartment>(`validation:${errors.join(',')}`),
    )
  }
  return insertRow<AcademicDepartment>(
    'academic_departments',
    departmentPayload(input),
    client,
  )
}

export function updateDepartment(
  id: string,
  input: DepartmentInput,
  client?: DbClient,
) {
  const errors = validateDepartmentInput(input)
  if (errors.length > 0) {
    return Promise.resolve(
      backendError<AcademicDepartment>(`validation:${errors.join(',')}`),
    )
  }
  return updateRow<AcademicDepartment>(
    'academic_departments',
    id,
    departmentPayload(input),
    client,
  )
}

export function deleteDepartment(id: string, client?: DbClient) {
  return deleteRow('academic_departments', id, client)
}

export function createLevel(input: LevelInput, client?: DbClient) {
  const errors = validateLevelInput(input)
  if (errors.length > 0) {
    return Promise.resolve(
      backendError<AcademicLevel>(`validation:${errors.join(',')}`),
    )
  }
  return insertRow<AcademicLevel>('academic_levels', levelPayload(input), client)
}

export function updateLevel(id: string, input: LevelInput, client?: DbClient) {
  const errors = validateLevelInput(input)
  if (errors.length > 0) {
    return Promise.resolve(
      backendError<AcademicLevel>(`validation:${errors.join(',')}`),
    )
  }
  return updateRow<AcademicLevel>(
    'academic_levels',
    id,
    levelPayload(input),
    client,
  )
}

export function deleteLevel(id: string, client?: DbClient) {
  return deleteRow('academic_levels', id, client)
}

export function createGroup(input: GroupInput, client?: DbClient) {
  const errors = validateGroupInput(input)
  if (errors.length > 0) {
    return Promise.resolve(
      backendError<AcademicGroup>(`validation:${errors.join(',')}`),
    )
  }
  return insertRow<AcademicGroup>('academic_groups', groupPayload(input), client)
}

export function updateGroup(id: string, input: GroupInput, client?: DbClient) {
  const errors = validateGroupInput(input)
  if (errors.length > 0) {
    return Promise.resolve(
      backendError<AcademicGroup>(`validation:${errors.join(',')}`),
    )
  }
  return updateRow<AcademicGroup>(
    'academic_groups',
    id,
    groupPayload(input),
    client,
  )
}

export function deleteGroup(id: string, client?: DbClient) {
  return deleteRow('academic_groups', id, client)
}
