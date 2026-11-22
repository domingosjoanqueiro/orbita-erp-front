import { redirect } from 'next/navigation';

// Períodos e publicação estão no ecrã Avaliação
export default function Page() {
  redirect('/academic/assessment-settings');
}
