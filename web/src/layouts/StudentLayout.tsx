import { Outlet } from 'react-router-dom'
import { RoleLayout } from './RoleLayout'

export default function StudentLayout() {
  return (
    <RoleLayout role="student">
      <Outlet />
    </RoleLayout>
  )
}
