import CredentialsProvider from 'next-auth/providers/credentials';
import { randomBytes } from 'crypto';

export const fakeUsers = [{
    id: '1',
    email: 'user@demo.com',
    username: 'demo_user',
    password: '123456',
    firstName: 'Demo',
    lastName: 'User',
    role: 'Admin',
    token: 'eyJhbGciOiJIUzUxMiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJ0ZWNoemFhIiwiYXVkIjoiaHR0cHM6Ly90ZWNoemFhLmdldGFwcHVpLmNvbS8iLCJzdWIiOiJzdXBwb3J0QGNvZGVydGhlbWVzLmNvbSIsImxhc3ROYW1lIjoiVGVjaHphYSIsIkVtYWlsIjoidGVjaHphYXN0dWRpb0BnbWFpbC5jb20iLCJSb2xlIjoiQWRtaW4iLCJmaXJzdE5hbWUiOiJUZXN0VG9rZW4ifQ.ud4LnFZ-mqhHEYiPf2wCLM7KvLGoAxhXTBSymRIZEFLleFkO119AXd8p3OfPCpdUWSyeZl8-pZyElANc_KHj5w'
}];

export const options = {
    providers: [CredentialsProvider({
        name: 'credentials',
        credentials: {
            email: {
                label: 'Email:',
                type: 'text',
                placeholder: 'Enter your username'
            },
            password: {
                label: 'Password',
                type: 'password'
            }
        },
        async authorize(credentials, req) {
            const filteredUser = fakeUsers.find(user => {
                return user.email === credentials?.email && user.password === credentials?.password;
            });
            if (filteredUser) {
                return filteredUser;
            } else {
                throw new Error('Email or Password is not valid');
            }
        }
    })],
    secret: 'kvwLrfri/MBznUCofIoRH9+NvGu6GqvVdqO3mor1GuA=',
    pages: {
        signIn: '/auth/sign-in'
    },
    callbacks: {
        async signIn({
            user,
            account,
            profile,
            email,
            credentials
        }) {
            return true;
        },
        // Fixed: Properly pass user data to JWT token
        async jwt({ token, user, account }) {
            if (user) {
                token.id = user.id;
                token.email = user.email;
                token.firstName = user.firstName;
                token.lastName = user.lastName;
                token.role = user.role;
                token.username = user.username;
            }
            return token;
        },
        // Fixed: Properly pass token data to session
        async session({ session, token }) {
            if (token) {
                session.user = {
                    id: token.id,
                    email: token.email,
                    name: `${token.firstName} ${token.lastName}`,
                    firstName: token.firstName,
                    lastName: token.lastName,
                    role: token.role,
                    username: token.username
                };
            }
            return session;
        }
    },
    session: {
        strategy: 'jwt', // Explicitly set JWT strategy
        maxAge: 2 * 24 * 60 * 60 * 1000, // 2 days in seconds (48 hours)
        updateAge: 60 * 60 * 1000, // Update session every 1 hour
    },
    jwt: {
        maxAge: 2 * 24 * 60 * 60 * 1000, // 2 days in seconds - must match session maxAge
    }
};