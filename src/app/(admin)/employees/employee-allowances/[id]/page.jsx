import { redirect } from 'next/navigation';

export default function EmployeeAllowanceDetailsRedirect({ params }) {
    redirect(`/employees/employee-benefits/${params.id}`);
}
