import { AdminLayout } from '@/components/admin';

export default function RootAdminLayout(props: { children: React.ReactNode }) {
  return <AdminLayout>{props.children}</AdminLayout>;
}
