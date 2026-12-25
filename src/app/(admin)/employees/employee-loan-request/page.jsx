import { redirect } from 'next/navigation';

export default function EmployeeLoanRequestRedirect() {
  redirect('/loan/my-loans');
}
