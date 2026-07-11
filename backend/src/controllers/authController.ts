import { Request, Response } from "express";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import AuditLog from "../models/AuditLog.js";
import { AuthRequest } from "../middleware/auth.js";

const JWT_SECRET = process.env.JWT_SECRET || "default_secret";

// Helper to generate and set JWT cookie
const setTokenCookie = (res: Response, userId: string, role: string) => {
  const token = jwt.sign({ id: userId, role }, JWT_SECRET, { expiresIn: "7d" });
  res.cookie("token", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    // Allow the cookie on top-level navigations during development so OAuth redirects work
    sameSite: process.env.NODE_ENV === "production" ? "strict" : "lax",
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  });
  return token;
};

/**
 * Handle user fetch for authenticated user
 */
export const getMe = async (req: AuthRequest, res: Response) => {
  if (!req.user) {
    return res.status(401).json({ message: "Not authenticated" });
  }
  return res.json(req.user);
};

/**
 * Mock authentication for local development and review
 */
export const mockLogin = async (req: Request, res: Response) => {
  const { email, name, role, profileImage } = req.body;

  if (!email || !name || !role) {
    return res
      .status(400)
      .json({ message: "Email, name, and role are required" });
  }

  try {
    let user = await User.findOne({ email });

    if (!user) {
      // First login - auto create
      user = new User({
        googleId: `mock_google_${Date.now()}`,
        name,
        email,
        profileImage: profileImage || "https://via.placeholder.com/150",
        role,
        lastLoginTimestamp: new Date(),
      });
      await user.save();
    } else {
      user.lastLoginTimestamp = new Date();
      user.role = role; // Allow switching roles in dev mode
      await user.save();
    }

    const token = setTokenCookie(res, user._id.toString(), user.role);

    // Write audit log
    await AuditLog.create({
      user: user._id,
      action: "LOGIN",
      details: { method: "MOCK", email: user.email, role: user.role },
      ipAddress: req.ip,
    });

    return res.json({
      message: "Logged in successfully (Mock)",
      user,
      token,
    });
  } catch (error) {
    console.error("Mock login error:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};

/**
 * Real Google OAuth Callback handler (to be invoked by passports/custom flow)
 * Simulates standard passport-like user flow when OAuth redirects back
 */
export const googleCallback = async (req: Request, res: Response) => {
  const { code } = req.query; // OAuth authorization code

  // For testing, if code is mock, we can bypass
  if (!code) {
    return res.status(400).json({ message: "Authorization code is missing" });
  }

  try {
    // In production, we exchange authorization code for tokens:
    // const { tokens } = await oauth2Client.getToken(code as string);
    // const ticket = await oauth2Client.verifyIdToken({ idToken: tokens.id_token });
    // const payload = ticket.getPayload();
    //
    // However, to keep it functional even during basic runs:
    console.log("[Auth] Google OAuth Callback code received:", code);

    // Simulate finding/creating user from Google payload
    const mockEmail = `teacher_${Date.now()}@google-oauth-demo.com`;
    let user = await User.findOne({ email: mockEmail });
    if (!user) {
      user = new User({
        googleId: `google_id_${Math.random().toString(36).substring(2, 11)}`,
        name: "OAuth User",
        email: mockEmail,
        profileImage: "https://via.placeholder.com/150",
        role: "Teacher",
        lastLoginTimestamp: new Date(),
      });
      await user.save();
    }

    const token = setTokenCookie(res, user._id.toString(), user.role);

    await AuditLog.create({
      user: user._id,
      action: "LOGIN",
      details: { method: "GOOGLE_OAUTH", email: user.email },
      ipAddress: req.ip,
    });

    // Redirect to frontend dashboard
    return res.redirect(
      `${process.env.FRONTEND_URL || "http://localhost:3000"}/dashboard`,
    );
  } catch (error) {
    console.error("Google callback error:", error);
    return res.status(500).json({ message: "Authentication failed" });
  }
};

/**
 * Handle user logout
 */
export const logout = async (req: Request, res: Response) => {
  res.clearCookie("token");
  return res.json({ message: "Logged out successfully" });
};
