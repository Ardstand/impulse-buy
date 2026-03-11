import passport from "passport";
import { Strategy as LocalStrategy } from "passport-local";
import { Strategy as GoogleStrategy } from "passport-google-oauth20";
import bcrypt from "bcryptjs";
import type { Db } from "../db";

export function configurePassport(db: Db, port: number) {
  // Passport Local Strategy
  passport.use(
    new LocalStrategy({ usernameField: "email" }, (email, password, done) => {
      try {
        const user = db
          .prepare("SELECT * FROM users WHERE email = ?")
          .get(email) as any;
        if (!user || !user.password)
          return done(null, false, { message: "Invalid email or password" });

        const isValid = bcrypt.compareSync(password, user.password);
        if (!isValid)
          return done(null, false, { message: "Invalid email or password" });

        return done(null, user);
      } catch (err) {
        return done(err);
      }
    }),
  );

  // Passport Google Strategy
  if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
    const appUrl = process.env.APP_URL || `http://localhost:${port}`;
    const callbackURL = `${appUrl}/api/auth/google/callback`;
    console.log("Setting up Google Strategy with callback:", callbackURL);

    passport.use(
      new GoogleStrategy(
        {
          clientID: process.env.GOOGLE_CLIENT_ID,
          clientSecret: process.env.GOOGLE_CLIENT_SECRET,
          callbackURL,
          proxy: true,
        },
        (_accessToken, _refreshToken, profile, done) => {
          try {
            let user = db
              .prepare("SELECT * FROM users WHERE google_id = ?")
              .get(profile.id) as any;
            if (!user) {
              const email = profile.emails?.[0]?.value;
              // Check if user with same email exists
              user = db
                .prepare("SELECT * FROM users WHERE email = ?")
                .get(email) as any;
              if (user) {
                db.prepare("UPDATE users SET google_id = ? WHERE id = ?").run(
                  profile.id,
                  user.id,
                );
              } else {
                const info = db
                  .prepare(
                    "INSERT INTO users (email, google_id, name) VALUES (?, ?, ?)",
                  )
                  .run(email, profile.id, profile.displayName);
                user = db
                  .prepare("SELECT * FROM users WHERE id = ?")
                  .get(info.lastInsertRowid);
              }
            }
            return done(null, user);
          } catch (err) {
            return done(err as any);
          }
        },
      ),
    );
  }

  passport.serializeUser((user: any, done) => {
    done(null, user.id);
  });

  passport.deserializeUser((id: any, done) => {
    try {
      console.log("Deserializing user ID:", id);
      const user = db.prepare("SELECT * FROM users WHERE id = ?").get(id);
      if (!user) {
        console.warn(`Deserialize User: User with ID ${id} not found`);
      }
      done(null, user);
    } catch (err) {
      console.error("Deserialize User Error:", err);
      done(err as any);
    }
  });
}
