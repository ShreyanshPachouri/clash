import { withAuth } from "next-auth/middleware";

// Next 16 renamed "middleware" to "proxy"
export const proxy = withAuth({
  pages: {
    signIn: "/login",
  },
});

export const config = { matcher: ["/dashboard", "/clash/items/:path*"] };
