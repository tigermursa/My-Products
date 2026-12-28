import { Router } from 'express';
import bcrypt from 'bcryptjs';
import User from '../models/User';
import { signToken, issueAuthCookie, clearAuthCookie } from '../lib/tokens';
import { requireAuth } from '../middleware/auth';
import {
  validate,
  registerSchema,
  loginSchema,
  forgotQuestionSchema,
  resetSchema,
} from '../lib/validation';

const router = Router();
// bcrypt cost: 12 rounds (existing hashes at lower cost still verify).
const BCRYPT_ROUNDS = 12;

interface PublicUser {
  id: string;
  name: string;
  email: string;
}

function publicUser(doc: { _id: unknown; name: string; email: string }): PublicUser {
  return { id: String(doc._id), name: doc.name, email: doc.email };
}

/** Answers are matched case- and whitespace-insensitively. */
function normalizeAnswer(answer: string): string {
  return answer.trim().toLowerCase();
}

// POST /api/auth/register — create an account, return a token + profile.
router.post('/register', validate(registerSchema), async (req, res) => {
  const { name, email, password, securityQuestion, securityAnswer, remember } = req.body;

  const existing = await User.findOne({ email }).lean();
  if (existing) {
    res.status(409).json({ message: 'An account with this email already exists.' });
    return;
  }

  try {
    const [passwordHash, securityAnswerHash] = await Promise.all([
      bcrypt.hash(password, BCRYPT_ROUNDS),
      bcrypt.hash(normalizeAnswer(securityAnswer), BCRYPT_ROUNDS),
    ]);
    const user = await User.create({
      name,
      email,
      passwordHash,
      securityQuestion,
      securityAnswerHash,
    });
    const token = signToken(String(user._id), remember);
    issueAuthCookie(res, token, remember);
    res.status(201).json({ token, user: publicUser(user) });
  } catch (err) {
    console.error('[auth] register error:', err);
    res.status(400).json({ message: 'Could not create your account.' });
  }
});

// POST /api/auth/login — generic failure message (no user enumeration).
router.post('/login', validate(loginSchema), async (req, res) => {
  const { email, password, remember } = req.body;

  const user = await User.findOne({ email }).select('+passwordHash');
  const ok = user ? await bcrypt.compare(password, user.passwordHash) : false;
  if (!user || !ok) {
    res.status(401).json({ message: 'Invalid email or password.' });
    return;
  }

  const token = signToken(String(user._id), Boolean(remember));
  issueAuthCookie(res, token, Boolean(remember));
  res.json({ token, user: publicUser(user) });
});

// POST /api/auth/logout — clear the optional auth cookie (Bearer clients just discard their token).
router.post('/logout', (_req, res) => {
  clearAuthCookie(res);
  res.json({ success: true });
});

// POST /api/auth/forgot/question — look up the security question for an email.
router.post('/forgot/question', validate(forgotQuestionSchema), async (req, res) => {
  const { email } = req.body;
  const user = await User.findOne({ email }).lean();
  if (!user || !user.securityQuestion) {
    res.status(404).json({ message: 'No account with a security question was found for that email.' });
    return;
  }
  res.json({ question: user.securityQuestion });
});

// POST /api/auth/reset — reset the password after answering the security question.
router.post('/reset', validate(resetSchema), async (req, res) => {
  const { email, answer, password, remember } = req.body;

  const user = await User.findOne({ email }).select('+securityAnswerHash');
  if (!user || !user.securityAnswerHash) {
    res.status(404).json({ message: 'No account with a security question was found for that email.' });
    return;
  }

  const ok = await bcrypt.compare(normalizeAnswer(answer), user.securityAnswerHash);
  if (!ok) {
    res.status(401).json({ message: 'That answer is not correct.' });
    return;
  }

  try {
    user.passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
    await user.save();
    const token = signToken(String(user._id), Boolean(remember));
    issueAuthCookie(res, token, Boolean(remember));
    res.json({ token, user: publicUser(user) });
  } catch (err) {
    console.error('[auth] reset error:', err);
    res.status(400).json({ message: 'Could not reset your password.' });
  }
});

// GET /api/auth/me — the current user, used to restore a session on refresh.
router.get('/me', requireAuth, async (req, res) => {
  const user = await User.findById(req.userId).lean();
  if (!user) {
    res.status(404).json({ message: 'Account not found.' });
    return;
  }
  res.setHeader('Cache-Control', 'no-store');
  res.json({ user: publicUser(user) });
});

export default router;
