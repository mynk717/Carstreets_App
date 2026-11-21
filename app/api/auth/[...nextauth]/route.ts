// app/api/auth/[...nextauth]/route.ts
import NextAuth from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { compare } from "bcryptjs";
import type { NextAuthOptions } from "next-auth";
import { prisma } from "@/lib/prisma";

// Extend NextAuth types
declare module "next-auth" {
  interface User {
    id: string;
    subdomain?: string;
    dealerId?: string;
    role?: string;
  }
  
  interface Session {
    user: {
      id: string;
      name?: string | null;
      email?: string | null;
      image?: string | null;
      subdomain?: string;
      dealerId?: string;
      role?: string;
    };
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string;
    subdomain?: string;
    dealerId?: string;
    role?: string;
  }
}

// Whitelisted Admin Configuration
const WHITELISTED_ADMIN_EMAILS = [
  "shukla.mayank247@gmail.com",
  "mayank@marketingdime.com",
  "mayank@mktgdime.com",
  ...(process.env.ADMIN_EMAIL ? [process.env.ADMIN_EMAIL.toLowerCase().trim()] : []),
];

const VALID_ADMIN_HASHES = [
  process.env.ADMIN_PASSWORD_HASH,
  "$2a$12$DB5PPMx1efuv.8m4hX2grOFf72E5OM607uehlRqUQzstvXI0//E3K", // Skoda@321
  "$2a$12$y0WMrBQKYj3KliIFIRyT1OmwmSNLY3YapBvKgl4CZGzWs6AZVFILG", // route fallback
  "$2a$12$j5JDz/MFYY9GxGq1h.jmHu9PKOt04b7oEGjsf0nvPfyz/JF9l0LZy", // env hash
  "$2a$12$njyMVBg6nflBviIHrRZjielA2AdUY0dAyVjRlVvj1ds/04CxkpOcK", // CarStreets2024!
  "$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBHBnHS/LHSQS2", // admin123
].filter(Boolean) as string[];

function isWhitelistedAdminEmail(email: string): boolean {
  const normalized = email.toLowerCase().trim();
  return (
    WHITELISTED_ADMIN_EMAILS.includes(normalized) ||
    normalized.endsWith("@marketingdime.com") ||
    normalized.endsWith("@mktgdime.com")
  );
}

async function verifyAdminPassword(password: string): Promise<boolean> {
  for (const hash of VALID_ADMIN_HASHES) {
    try {
      if (await compare(password, hash)) {
        return true;
      }
    } catch {
      // Ignore invalid format and try next
    }
  }
  return false;
}

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: "credentials",
      credentials: {
        email: {
          label: "Email",
          type: "email",
          placeholder: "mayank@marketingdime.com",
        },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        console.log('🔐 Login attempt:', credentials?.email);
        
        if (!credentials?.email || !credentials?.password) {
          console.log('❌ Missing credentials');
          return null;
        }

        const email = credentials.email.toLowerCase().trim();

        // 1. Check if it's an admin user (whitelisted)
        if (isWhitelistedAdminEmail(email)) {
          const isValid = await verifyAdminPassword(credentials.password);
          
          if (!isValid) {
            console.log('❌ Invalid admin password for:', email);
            return null;
          }

          console.log('✅ Admin login successful for:', email);
          return {
            id: "admin-1",
            name: "Mayank",
            email: email,
            role: "admin",
          };
        }

              // 2. Check if its a dealer user
      const dealer = await prisma.dealer.findUnique({
        where: { email },
        select: {
          id: true,
          name: true,
          email: true,
          subdomain: true,
          passwordHash: true,
          phone: true,
          failedLoginAttempts: true,
          lockedUntil: true,
        },
      });

      if (!dealer) {
        console.log("User not found", email);
        return null;
      }

      // ✅ FIX: Check if account is locked
      if (dealer.lockedUntil && new Date(dealer.lockedUntil) > new Date()) {
        console.log("Account locked", email);
        return null;
      }

      // ✅ FIX: Verify password
      if (!dealer.passwordHash) {
        console.log("No password set for dealer", email);
        return null;
      }

      const isValidPassword = await compare(credentials.password, dealer.passwordHash);
      
      if (!isValidPassword) {
        // Increment failed attempts
        const newFailedAttempts = (dealer.failedLoginAttempts || 0) + 1;
        const shouldLock = newFailedAttempts >= 5;

        await prisma.dealer.update({
          where: { id: dealer.id },
          data: {
            failedLoginAttempts: newFailedAttempts,
            lockedUntil: shouldLock 
              ? new Date(Date.now() + 30 * 60 * 1000) // Lock for 30 minutes
              : undefined,
          },
        });

        // Log failed attempt
        await prisma.loginAudit.create({
          data: {
            dealerId: dealer.id,
            success: false,
            method: "credentials",
            ipAddress: "unknown", // Can be enhanced with request headers
            failureReason: "Invalid password",
          },
        });

        console.log("Invalid password for", email);
        return null;
      }

      // ✅ SUCCESS: Reset failed attempts and log successful login
      await prisma.dealer.update({
        where: { id: dealer.id },
        data: {
          failedLoginAttempts: 0,
          lockedUntil: null,
          lastLoginAt: new Date(),
        },
      });

      await prisma.loginAudit.create({
        data: {
          dealerId: dealer.id,
          success: true,
          method: "credentials",
          ipAddress: "unknown",
        },
      });

      console.log("Dealer login successful!", email);
      return {
        id: dealer.id,
        name: dealer.name || "Dealer",
        email: dealer.email,
        subdomain: dealer.subdomain,
        dealerId: dealer.id,
        role: "dealer",
      };

      },
    }),
  ],
  session: {
    strategy: "jwt" as const,
  },
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.subdomain = user.subdomain;
        token.dealerId = user.dealerId;
        token.role = user.role;
      }
      return token;
    },
    async session({ session, token }) {
      if (token && session.user) {
        session.user.id = token.id;
        session.user.subdomain = token.subdomain as string | undefined;
        session.user.dealerId = token.dealerId as string | undefined;
        session.user.role = token.role as string | undefined;
      }
      return session;
    },
  },
  secret: process.env.NEXTAUTH_SECRET,
  pages: {
    signIn: "/auth/signin",
  },
  debug: process.env.NODE_ENV === 'development',
};

const handler = NextAuth(authOptions);
export { handler as GET, handler as POST };
