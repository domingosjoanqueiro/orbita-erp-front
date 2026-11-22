import { redirect } from 'next/navigation';

// Componentes da nota estão no ecrã Avaliação
export default function Page() {
  redirect('/academic/assessment-settings');
}
