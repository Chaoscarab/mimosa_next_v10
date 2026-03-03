import { DefaultSession, DefaultUser } from "next-auth";

declare module "next-auth" {
  interface User extends DefaultUser {
    is_admin?: boolean;
    first_name?: string | null;
    last_name?: string | null;
  }

  interface Session {
    user: DefaultSession["user"] & {
      id: string;
      first_name?: string | null;
      last_name?: string | null;
      is_admin?: boolean;
    };
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    is_admin?: boolean;
    first_name?: string | null;
    last_name?: string | null;
  }
}
