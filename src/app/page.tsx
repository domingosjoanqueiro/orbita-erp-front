import { redirect } from 'next/navigation';

// A rota raiz é tratada no proxy; isto cobre o caso de o proxy não correr
export default function Home() {
  redirect('/dashboard');
}
