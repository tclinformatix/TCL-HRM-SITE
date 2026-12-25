import { redirect } from 'next/navigation';

export default function EmployeeSalaryAdvanceRequestDetailRedirect({ params }) {
  const id = params?.id;
  redirect(id ? `/salary/my-advances/${encodeURIComponent(id)}` : '/salary/my-advances');
}
