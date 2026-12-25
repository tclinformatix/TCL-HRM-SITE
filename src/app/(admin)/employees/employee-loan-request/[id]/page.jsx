import { redirect } from 'next/navigation';

export default function EmployeeLoanRequestDetailRedirect({ params }) {
  const id = params?.id;
  redirect(id ? `/loan/my-loans/${encodeURIComponent(id)}` : '/loan/my-loans');
}
