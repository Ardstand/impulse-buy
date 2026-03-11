import express from "express";
import passport from "passport";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import type { Db } from "../db";

export function createAuthRouter(deps: { db: Db; port: number }) {
  const router = express.Router();

  router.post("/register", (req, res) => {
    const { email, password, name } = req.body;
    if (!email || !password)
      return res.status(400).json({ error: "Email and password required" });

    try {
      const hashedPassword = bcrypt.hashSync(password, 10);
      const info = deps.db
        .prepare("INSERT INTO users (email, password, name) VALUES (?, ?, ?)")
        .run(email, hashedPassword, name);
      const user = deps.db
        .prepare("SELECT * FROM users WHERE id = ?")
        .get(info.lastInsertRowid) as any;
      req.login(user, (err: any) => {
        if (err) return res.status(500).json({ error: err.message });

        // Generate Secure Token
        const token = crypto.randomBytes(32).toString("hex");
        deps.db
          .prepare("INSERT INTO tokens (token, user_id) VALUES (?, ?)")
          .run(token, user.id);

        res.json({ user, token });
      });
    } catch (err: any) {
      if (err.message?.includes("UNIQUE constraint failed")) {
        return res.status(400).json({ error: "Email already exists" });
      }
      res.status(500).json({ error: err.message });
    }
  });

  router.post("/login", (req, res, next) => {
    res.json({ reached: true, body: req.body });
    passport.authenticate("local", (err: any, user: any, info: any) => {
      if (err) return next(err);
      if (!user)
        return res
          .status(401)
          .json({ error: info?.message || "Invalid email or password" });

      req.logIn(user, (loginErr: any) => {
        if (loginErr) return next(loginErr);
        const token = crypto.randomBytes(32).toString("hex");
        deps.db
          .prepare("INSERT INTO tokens (token, user_id) VALUES (?, ?)")
          .run(token, user.id);
        res.json({ user, token });
      });
    })(req, res, next);
  });

  router.get(
    "/google",
    (req, res, next) => {
      // Check if we are being called to get the URL or to actually start the flow
      if (req.query.get_url === "true") {
        const appUrl = process.env.APP_URL || `http://localhost:${deps.port}`;
        const callbackURL = `${appUrl}/api/auth/google/callback`;
        const params = new URLSearchParams({
          client_id: process.env.GOOGLE_CLIENT_ID!,
          redirect_uri: callbackURL,
          response_type: "code",
          scope: "profile email",
          access_type: "offline",
          prompt: "consent",
        });
        return res.json({
          url: `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`,
        });
      }
      next();
    },
    passport.authenticate("google", { scope: ["profile", "email"] }),
  );

  router.get("/google/callback", (req, res, next) => {
    passport.authenticate("google", (err: any, user: any, info: any) => {
      if (err) {
        console.error("Google Auth Error:", err);
        return res.send(
          `<html><body><script>window.opener.postMessage({ type: 'OAUTH_AUTH_ERROR', error: '${err.message}' }, '*'); window.close();</script></body></html>`,
        );
      }
      if (!user) {
        console.error("Google Auth Failed - No User:", info);
        return res.send(
          `<html><body><script>window.opener.postMessage({ type: 'OAUTH_AUTH_ERROR', error: 'Authentication failed' }, '*'); window.close();</script></body></html>`,
        );
      }
      req.logIn(user, (err: any) => {
        if (err) {
          console.error("Login Error:", err);
          return res.send(
            `<html><body><script>window.opener.postMessage({ type: 'OAUTH_AUTH_ERROR', error: '${err.message}' }, '*'); window.close();</script></body></html>`,
          );
        }

        console.log(
          "Login successful for:",
          (user as any).email,
          "Session ID:",
          req.sessionID,
        );

        // Save session explicitly before sending response
        if (req.session) {
          req.session.save((err: any) => {
            if (err) {
              console.error("Session Save Error:", err);
              return res.send(
                `<html><body><script>window.opener.postMessage({ type: 'OAUTH_AUTH_ERROR', error: '${err.message}' }, '*'); window.close();</script></body></html>`,
              );
            }

            // Generate Secure Token for popup to send back
            const token = crypto.randomBytes(32).toString("hex");
            deps.db
              .prepare("INSERT INTO tokens (token, user_id) VALUES (?, ?)")
              .run(token, (user as any).id);

            console.log("Session saved successfully for:", (user as any).email);
            return res.send(`
              <html>
                <body>
                  <script>
                    if (window.opener) {
                      window.opener.postMessage({ type: 'OAUTH_AUTH_SUCCESS', token: '${token}' }, '*');
                      window.close();
                    } else {
                      window.location.href = '/';
                    }
                  </script>
                  <p>Authentication successful. This window should close automatically.</p>
                </body>
              </html>
            `);
          });
        } else {
          console.warn(
            "No session object found during login for:",
            (user as any).email,
          );

          // Generate Secure Token for popup to send back
          const token = crypto.randomBytes(32).toString("hex");
          deps.db
            .prepare("INSERT INTO tokens (token, user_id) VALUES (?, ?)")
            .run(token, (user as any).id);

          // No session object, just send the message
          return res.send(`
            <html>
              <body>
                <script>
                  if (window.opener) {
                    window.opener.postMessage({ type: 'OAUTH_AUTH_SUCCESS', token: '${token}' }, '*');
                    window.close();
                  } else {
                    window.location.href = '/';
                  }
                </script>
                <p>Authentication successful. This window should close automatically.</p>
              </body>
            </html>
          `);
        }
      });
    })(req, res, next);
  });

  router.post("/logout", (req, res) => {
    req.logout(() => {
      res.json({ success: true });
    });
  });

  router.get("/user", (req, res) => {
    console.log(
      "GET /api/auth/user - User:",
      req.user ? (req.user as any).email : "null",
      "Session ID:",
      req.sessionID,
    );
    res.json(req.user || null);
  });

  return router;
}
