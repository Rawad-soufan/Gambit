import { Router } from "express";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { HttpError, validated } from "../http.js";
import { loginInput, registrationInput } from "../validation.js";

const tokenOptions = { issuer: "gambit-api", audience: "gambit-app" };
const publicUser = { id: true, email: true };

export function authRoutes(prisma, secret) {
  const router = Router();

  router.post("/register", async (request, response) => {
    const { email, password } = validated(registrationInput, request.body);
    const passwordHash = await bcrypt.hash(password, 12);
    try {
      const user = await prisma.user.create({ data: { email, passwordHash }, select: publicUser });
      response.status(201).json({ data: { user } });
    } catch (error) {
      if (error.code !== "P2002") throw error;
      throw new HttpError(409, "EMAIL_IN_USE", "An account with that email already exists.");
    }
  });

  router.post("/login", async (request, response) => {
    const { email, password } = validated(loginInput, request.body);
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      throw new HttpError(401, "INVALID_LOGIN", "Email or password is incorrect.");
    }
    const token = jwt.sign({}, secret, { ...tokenOptions, algorithm: "HS256", subject: user.id, expiresIn: "12h" });
    response.json({ data: { user: { id: user.id, email: user.email }, token } });
  });

  return router;
}

export function requireUser(secret) {
  return (request, _response, next) => {
    const token = /^Bearer (\S+)$/i.exec(request.get("Authorization") ?? "")?.[1];
    if (!token) throw new HttpError(401, "AUTH_REQUIRED", "Log in to continue.");
    try {
      const claims = jwt.verify(token, secret, { ...tokenOptions, algorithms: ["HS256"] });
      if (typeof claims.sub !== "string") throw new Error("Missing subject");
      request.userId = claims.sub;
    } catch {
      throw new HttpError(401, "INVALID_SESSION", "Your session has expired or is invalid. Log in again.");
    }
    next();
  };
}
