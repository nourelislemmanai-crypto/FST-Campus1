import { Outlet } from 'react-router-dom'
import { RoleLayout } from './RoleLayout'

export default function AdminLayout() {
  return (
    <RoleLayout role="admin">
      <Outlet />
    </RoleLayout>
  )
}
