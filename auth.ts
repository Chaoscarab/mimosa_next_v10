import NextAuth, { AuthOptions } from "next-auth"
import { PrismaAdapter } from "@next-auth/prisma-adapter"
import { prisma } from "@/prisma"
import CredentialsProvider from "next-auth/providers/credentials"
import { signInSchema } from "./global_actions/auth/zod"
import { ZodError } from "zod"
import { verifyPassword } from "./global_actions/auth/saltAndHash"
import { getServerSession } from "next-auth/next"

export const authOptions: AuthOptions = {
  adapter: PrismaAdapter(prisma),
  session: {
    strategy: "jwt",
    maxAge: 60 * 60 * 24 * 7, // 7 days
  },
  providers: [
    CredentialsProvider({
        name: "Credentials",
        credentials: {
            email: {
              label: "Email",
              type: "email",
              placeholder: "email@example.com",
            },
            password: { label: "Password", type: "password" },
          },
        authorize: async (credentials) => {
          try{
            if (!credentials || !credentials.email || !credentials.password) {
                console.error('[AUTH] Missing credentials');
                return null;
              }

            const { email, password } = await signInSchema.parseAsync(credentials)
    
            console.log('[AUTH] Looking up user:', email);
            let user: any = await prisma.user.findUnique({where: {email}});

            if (!user) {
                console.error('[AUTH] User not found:', email);
                return null;
            }

            console.log('[AUTH] User found, verifying password');
            const isMatch = await verifyPassword(credentials.password as string, user.hashed_password);

            if (!isMatch) {
                console.error('[AUTH] Password mismatch for user:', email);
                return null;
              }
            
            console.log('[AUTH] Authentication successful for:', email);
            return user;
            }catch(error){
              console.error('[AUTH] Authorization error:', error)
              if (error instanceof ZodError) {
                console.error('[AUTH] Validation error:', error.issues);
                return null
              }else{
                return null
              }
            }
        }
    })
  ],
  //used to add custom fields to the session object
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.sub = user.id;
        token.is_admin = user.is_admin ?? false;
        token.first_name = user.first_name ?? null;
        token.last_name = user.last_name ?? null;
      }
      return token;
    },
    session({ session, token }) {
      return {
        ...session,
        user: {
          ...session.user,
          id: token.sub ?? "",
          first_name: (token.first_name as string) ?? null,
          last_name: (token.last_name as string) ?? null,
          is_admin: (token.is_admin as boolean) ?? false,
        },
      };
    },
  },
  cookies: {
    sessionToken: {
      name: `__Secure-next-auth.session-token`,
      options: {
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
        secure: process.env.NODE_ENV === 'production',
        domain: process.env.NODE_ENV === 'production' 
          ? 'mimosamessenger.com'  // Root domain works for all subdomains
          : undefined
      }
    }
  }
}

const handler = NextAuth(authOptions)
export { handler as GET, handler as POST }

// Server-side helper function
export { getServerSession }