import { Outlet } from 'react-router-dom'
import { RoleLayout } from './RoleLayout'

export default function TeacherLayout() {
  return (
    <RoleLayout role="teacher">
      <Outlet />
    </RoleLayout>
  )
}
