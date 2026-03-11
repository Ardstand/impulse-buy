import session from "express-session";

export function createSessionMiddleware() {
  // const isProduction = process.env.NODE_ENV === "production";
  return session({
    secret: process.env.SESSION_SECRET || "impulse-control-secret",
    resave: true, // Force session to be saved back to the session store
    saveUninitialized: true, // Force a session that is "uninitialized" to be saved to the store
    proxy: true,
    cookie: {
      secure: false,
      sameSite: "lax",
      maxAge: 24 * 60 * 60 * 1000, // 24 hours
      httpOnly: true,
    },
  });
}
