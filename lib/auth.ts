import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcrypt";
import { isRateLimited, recordFailedAttempt, clearFailedAttempts } from "@/lib/rate-limit";

const LOGIN_MAX_ATTEMPTS = 5;
const LOGIN_LOCKOUT_MS = 10 * 60 * 1000;

function getClientIp(request: Request) {
  return request.headers.get("x-real-ip") ||
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "unknown";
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

  const email = String(credentials.email)
    .trim()
    .toLowerCase();

  const ip = getClientIp(request);

  const accountIdentifier = `account:${email}`;
  const ipIdentifier = `ip:${ip}`;

  if (
    await isRateLimited(accountIdentifier) ||
    await isRateLimited(ipIdentifier)
  ) {
    return null;
  }

  const user = await prisma.user.findUnique({
    where: {
      email,
    },
  });

  if (!user || !user.password) {
    await recordFailedAttempt(accountIdentifier, LOGIN_MAX_ATTEMPTS, LOGIN_LOCKOUT_MS, LOGIN_LOCKOUT_MS);
    await recordFailedAttempt(ipIdentifier, LOGIN_MAX_ATTEMPTS, LOGIN_LOCKOUT_MS, LOGIN_LOCKOUT_MS);
    return null;
  }

  const validPassword = await bcrypt.compare(
    String(credentials.password),
    user.password
  );

  if (!validPassword) {
    await recordFailedAttempt(accountIdentifier, LOGIN_MAX_ATTEMPTS, LOGIN_LOCKOUT_MS, LOGIN_LOCKOUT_MS);
    await recordFailedAttempt(ipIdentifier, LOGIN_MAX_ATTEMPTS, LOGIN_LOCKOUT_MS, LOGIN_LOCKOUT_MS);
    return null;
  }

  await clearFailedAttempts(accountIdentifier);
  await clearFailedAttempts(ipIdentifier);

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
        where: {
          id: token.id as string,
        },
        select: {
          role: true,
        },
      });

      if (!dbUser) {
        // Invalidate the application's authorization state
        // for a user that no longer exists.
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