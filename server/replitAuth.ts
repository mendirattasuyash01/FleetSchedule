import * as client from "openid-client";
import { Strategy, type VerifyFunction } from "openid-client/passport";

import passport from "passport";
import session from "express-session";
import type { Express, RequestHandler } from "express";
import memoize from "memoizee";
import connectPg from "connect-pg-simple";
import { storage } from "./storage";

const getOidcConfig = memoize(
  async () => {
    return await client.discovery(
      new URL(process.env.ISSUER_URL ?? "https://replit.com/oidc"),
      process.env.REPL_ID!
    );
  },
  { maxAge: 3600 * 1000 }
);

let sessionStore: any = null;

export function getSessionStore() {
  if (!sessionStore) {
    const pgStore = connectPg(session);
    sessionStore = new pgStore({
      conString: process.env.DATABASE_URL,
      createTableIfMissing: false,
      ttl: 7 * 24 * 60 * 60 * 1000,
      tableName: "sessions",
    });
  }
  return sessionStore;
}

export function getSession() {
  const sessionTtl = 7 * 24 * 60 * 60 * 1000;
  
  // Replit always uses HTTPS, so secure should be true
  // sameSite "none" allows cross-site requests (required for cross-device access)
  return session({
    secret: process.env.SESSION_SECRET!,
    store: getSessionStore(),
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: true,
      sameSite: "none",
      maxAge: sessionTtl,
    },
  });
}

function updateUserSession(
  user: any,
  tokens: client.TokenEndpointResponse & client.TokenEndpointResponseHelpers
) {
  user.claims = tokens.claims();
  user.access_token = tokens.access_token;
  user.refresh_token = tokens.refresh_token;
  user.expires_at = user.claims?.exp;
}

async function upsertUser(
  claims: any,
): Promise<string> {
  const ownerEmail = process.env.OWNER_EMAIL?.toLowerCase().trim();
  const userEmail = claims["email"]?.toLowerCase().trim();
  const userId = claims["sub"];
  
  const allUsers = await storage.getAllUsers();
  const isFirstUser = allUsers.length === 0;
  
  let role = "user";
  if (ownerEmail && userEmail === ownerEmail) {
    role = "owner";
  } else if (!ownerEmail && isFirstUser) {
    console.log("[Auth] OWNER_EMAIL not set. First user will be assigned owner role.");
    role = "owner";
  }
  
  await storage.upsertUser({
    id: userId,
    email: claims["email"],
    firstName: claims["first_name"],
    lastName: claims["last_name"],
    profileImageUrl: claims["profile_image_url"],
    role,
  });
  
  // Automatically assign new users to the default site if they're not assigned to any site
  const DEFAULT_SITE_ID = "df22753d-785b-4883-bc26-b8337e1ebebd";
  try {
    const userSites = await storage.getSitesForUser(userId);
    if (userSites.length === 0) {
      console.log(`[Auth] Assigning new user ${userEmail} to default site`);
      await storage.createUserSite({ userId, siteId: DEFAULT_SITE_ID });
    }
  } catch (error) {
    console.error(`[Auth] Error assigning user to default site:`, error);
  }
  
  return role;
}

export async function setupAuth(app: Express) {
  app.set("trust proxy", 1);
  app.use(getSession());
  app.use(passport.initialize());
  app.use(passport.session());

  const config = await getOidcConfig();

  const verify: VerifyFunction = async (
    tokens: client.TokenEndpointResponse & client.TokenEndpointResponseHelpers,
    verified: passport.AuthenticateCallback
  ) => {
    const user: any = {};
    updateUserSession(user, tokens);
    const role = await upsertUser(tokens.claims());
    user.role = role;
    user.id = tokens.claims()["sub"];
    verified(null, user);
  };

  const registeredStrategies = new Set<string>();

  const ensureStrategy = (domain: string) => {
    const strategyName = `replitauth:${domain}`;
    if (!registeredStrategies.has(strategyName)) {
      const strategy = new Strategy(
        {
          name: strategyName,
          config,
          scope: "openid email profile offline_access",
          callbackURL: `https://${domain}/api/callback`,
        },
        verify,
      );
      passport.use(strategy);
      registeredStrategies.add(strategyName);
    }
  };

  passport.serializeUser((user: Express.User, cb) => cb(null, user));
  passport.deserializeUser((user: Express.User, cb) => cb(null, user));

  app.get("/api/login", (req, res, next) => {
    ensureStrategy(req.hostname);
    passport.authenticate(`replitauth:${req.hostname}`, {
      prompt: "login consent",
      scope: ["openid", "email", "profile", "offline_access"],
    })(req, res, next);
  });

  app.get("/api/callback", (req, res, next) => {
    ensureStrategy(req.hostname);
    passport.authenticate(`replitauth:${req.hostname}`, {
      successReturnToOrRedirect: "/",
      failureRedirect: "/api/login",
    })(req, res, next);
  });

  app.get("/api/logout", (req, res) => {
    req.logout(() => {
      res.redirect(
        client.buildEndSessionUrl(config, {
          client_id: process.env.REPL_ID!,
          post_logout_redirect_uri: `${req.protocol}://${req.hostname}`,
        }).href
      );
    });
  });
}

export const isAuthenticated: RequestHandler = async (req, res, next) => {
  const user = req.user as any;

  if (!req.isAuthenticated() || !user.expires_at) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  const now = Math.floor(Date.now() / 1000);
  if (now <= user.expires_at) {
    return next();
  }

  const refreshToken = user.refresh_token;
  if (!refreshToken) {
    res.status(401).json({ message: "Unauthorized" });
    return;
  }

  try {
    const config = await getOidcConfig();
    const tokenResponse = await client.refreshTokenGrant(config, refreshToken);
    updateUserSession(user, tokenResponse);
    return next();
  } catch (error) {
    res.status(401).json({ message: "Unauthorized" });
    return;
  }
};

export const isOwner: RequestHandler = async (req, res, next) => {
  const user = req.user as any;
  const userId = user?.claims?.sub;
  
  if (!userId) {
    return res.status(401).json({ message: "Unauthorized" });
  }
  
  const dbUser = await storage.getUser(userId);
  if (!dbUser || dbUser.role !== "owner") {
    return res.status(403).json({ message: "Forbidden: Owner access required" });
  }
  
  next();
};
