'use client';

import { StudentProfileView } from '@/features/student-portal/components/StudentProfileView/StudentProfileView';

// Acesso direto por endereço; no dia a dia o perfil abre numa janela (menu do avatar)
export default function StudentProfilePage() {
  return (
    <div style={{ maxWidth: 760 }}>
      <StudentProfileView />
    </div>
  );
}
