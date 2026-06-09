import type { NextAuthConfig, DefaultSession } from "next-auth";
import type { Role } from "@prisma/client";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      role: Role;
      employeeId: string | null;
    } & DefaultSession["user"];
  }
  interface User {
    role: Role;
    employeeId: string | null;
  }
}

/**
 * Edge-safe base config: no providers that touch Node APIs (bcrypt/Prisma),
 * so it can be imported by middleware. The Credentials provider is added in
 * the full Node config (lib/auth.ts).
 */
export const authConfig = {
  session: { strategy: "jwt" },
  pages: { signIn: "/login" },
  providers: [],
  callbacks: {
    jwt: ({ token, user }) => {
      if (user) {
        token.id = user.id as string;
        token.role = user.role;
        token.employeeId = user.employeeId;
      }
      return token;
    },
    session: ({ session, token }) => {
      session.user.id = token.id as string;
      session.user.role = token.role as Role;
      session.user.employeeId = (token.employeeId as string | null) ?? null;
      return session;
    },
  },
} satisfies NextAuthConfig;
