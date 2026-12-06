import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcrypt";
import { clearFailedAttempts, consumeRateLimit } from "@/lib/rate-limit";

const LOGIN_MAX_ATTEMPTS = 5;
const LOGIN_WINDOW_MS = 10 * 60 * 1000;

function getClientIp(request: Request) {
  return (
    request.headers.get("x-real-ip") ||
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "unknown"
  );
}

export const { handlers, signIn, signOut, auth } = NextAuth({
  adapter: PrismaAdapter(prisma),
  providers: [
    Google({
      clientId: process.env.AUTH_GOOGLE_ID!,
      clientSecret: process.env.AUTH_GOOGLE_SECRET!,
    }),
    Credentials({
      name: "Admin Login",
      credentials: {
        email: {},
        password: {},
      },
      async authorize(credentials, request) {
        if (!credentials?.email || !credentials?.password) {
          return null;
        }

        const email = String(credentials.email).trim().toLowerCase();
        const ip = getClientIp(request);
        const accountIdentifier = `account:${email}`;
        const ipIdentifier = `ip:${ip}`;

        // Increment both buckets atomically at the database level. This avoids
        // concurrent login requests all passing a separate check-before-count.
        const [accountAllowed, ipAllowed] = await Promise.all([
          consumeRateLimit(
            accountIdentifier,
            LOGIN_MAX_ATTEMPTS,
            LOGIN_WINDOW_MS
          ),
          consumeRateLimit(ipIdentifier, LOGIN_MAX_ATTEMPTS, LOGIN_WINDOW_MS),
        ]);

        if (!accountAllowed || !ipAllowed) {
          return null;
        }

        const user = await prisma.user.findUnique({
          where: { email },
        });

        if (!user?.password) {
          return null;
        }

        const validPassword = await bcrypt.compare(
          String(credentials.password),
          user.password
        );

        if (!validPassword) {
          return null;
        }

        await Promise.all([
          clearFailedAttempts(accountIdentifier),
          clearFailedAttempts(ipIdentifier),
        ]);

        return user;
      },
    }),
  ],
  pages: {
    signIn: "/admin/login",
  },
  session: {
    strategy: "jwt",
  },
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
      }

      if (token.id) {
        const dbUser = await prisma.user.findUnique({
          where: { id: token.id as string },
          select: { role: true },
        });

        if (!dbUser) {
          token.id = "";
          token.role = "CUSTOMER";
        } else {
          token.role = dbUser.role;
        }
      }

      return token;
    },
    async session({ session, token }) {
      if (session.user && token.id) {
        session.user.id = token.id as string;
        session.user.role = token.role as "ADMIN" | "CUSTOMER";
      }

      return session;
    },
  },
  secret: process.env.NEXTAUTH_SECRET,
});
