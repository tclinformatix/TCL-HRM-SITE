import CredentialsProvider from 'next-auth/providers/credentials'

export const options = {
  providers: [
    CredentialsProvider({
      name: 'credentials',
      credentials: {
        identifier: {
          label: 'Employee ID or Email',
          type: 'text',
          placeholder: 'Enter employee ID or email',
        },
        password: {
          label: 'Password',
          type: 'password',
        },
      },
      async authorize(credentials, req) {
        throw new Error('NextAuth credentials login is disabled. Use /api/auth/login flow.')
      },
    }),
  ],
  secret: process.env.NEXTAUTH_SECRET,
  pages: {
    signIn: '/auth/sign-in',
  },
  callbacks: {
    async signIn({ user, account, profile, email, credentials }) {
      return true
    },
    async jwt({ token, user, account }) {
      if (user) {
        token.id = user.id
        token.email = user.email
        token.firstName = user.firstName
        token.lastName = user.lastName
        token.role = user.role
        token.username = user.username
      }
      return token
    },
    async session({ session, token }) {
      if (token) {
        session.user = {
          id: token.id,
          email: token.email,
          name: `${token.firstName} ${token.lastName}`,
          firstName: token.firstName,
          lastName: token.lastName,
          role: token.role,
          username: token.username,
        }
      }
      return session
    },
  },
  session: {
    strategy: 'jwt',
    maxAge: 2 * 24 * 60 * 60,
    updateAge: 60 * 60,
  },
  jwt: {
    maxAge: 2 * 24 * 60 * 60,
  },
}
