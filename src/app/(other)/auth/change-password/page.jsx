// /app/auth/change-password/page.jsx
import ChangePassword from './components/ChangePassword';
import AuthGuard from '@/components/guards/AuthGuard';

export const metadata = {
    title: 'Change Password'
};

const ChangePasswordPage = () => {
    return (
        <AuthGuard>
            <ChangePassword />
        </AuthGuard>
    );
};

export default ChangePasswordPage;