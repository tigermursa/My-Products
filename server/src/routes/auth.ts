import { Router } from 'express';
import bcrypt from 'bcryptjs';
import User from '../models/User';
import { signToken } from '../lib/tokens';
import { requireAuth } from '../middleware/auth';

const router = Router();

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD = 6;
const MIN_ANSWER = 2;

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
router.post('/register', async (req, res) => {
  const { name, email, password, securityQuestion, securityAnswer, remember } =
    req.body ?? {};

  if (typeof name !== 'string' || !name.trim()) {
    res.status(400).json({ error: 'Enter your name.' });
    return;
  }
  if (typeof email !== 'string' || !EMAIL_RE.test(email.trim())) {
    res.status(400).json({ error: 'Enter a valid email address.' });
    return;
  }
  if (typeof password !== 'string' || password.length < MIN_PASSWORD) {
    res.status(400).json({ error: `Password must be at least ${MIN_PASSWORD} characters.` });
    return;
  }
  if (typeof securityQuestion !== 'string' || !securityQuestion.trim()) {
    res.status(400).json({ error: 'Choose a security question.' });
    return;
  }
  if (typeof securityAnswer !== 'string' || normalizeAnswer(securityAnswer).length < MIN_ANSWER) {
    res.status(400).json({ error: 'Enter an answer to your security question.' });
    return;
  }

  const normalizedEmail = email.trim().toLowerCase();
  const existing = await User.findOne({ email: normalizedEmail }).lean();
  if (existing) {
    res.status(409).json({ error: 'An account with this email already exists.' });
    return;
  }

  try {
    const [passwordHash, securityAnswerHash] = await Promise.all([
      bcrypt.hash(password, 10),
      bcrypt.hash(normalizeAnswer(securityAnswer), 10),
    ]);
    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      passwordHash,
      securityQuestion: securityQuestion.trim(),
      securityAnswerHash,
    });
    const token = signToken(String(user._id), Boolean(remember));
    res.status(201).json({ token, user: publicUser(user) });
  } catch (err) {
    console.error('[auth] register error:', err);
    res.status(400).json({ error: 'Could not create your account.' });
  }
});

// POST /api/auth/login — verify credentials, return a token + profile.
router.post('/login', async (req, res) => {
  const { email, password, remember } = req.body ?? {};

  if (typeof email !== 'string' || typeof password !== 'string') {
    res.status(400).json({ error: 'Enter your email and password.' });
    return;
  }

  const user = await User.findOne({ email: email.trim().toLowerCase() }).select('+passwordHash');
  if (!user) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }

  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }

  const token = signToken(String(user._id), Boolean(remember));
  res.json({ token, user: publicUser(user) });
});

// POST /api/auth/forgot/question — look up the security question for an email.
router.post('/forgot/question', async (req, res) => {
  const { email } = req.body ?? {};
  if (typeof email !== 'string' || !email.trim()) {
    res.status(400).json({ error: 'Enter your email address.' });
    return;
  }

  const user = await User.findOne({ email: email.trim().toLowerCase() }).lean();
  if (!user || !user.securityQuestion) {
    res.status(404).json({ error: 'No account with a security question was found for that email.' });
    return;
  }

  res.json({ question: user.securityQuestion });
});

// POST /api/auth/reset — reset the password after answering the security question.
router.post('/reset', async (req, res) => {
  const { email, answer, password, remember } = req.body ?? {};

  if (typeof email !== 'string' || !email.trim()) {
    res.status(400).json({ error: 'Enter your email address.' });
    return;
  }
  if (typeof answer !== 'string' || !answer.trim()) {
    res.status(400).json({ error: 'Answer your security question.' });
    return;
  }
  if (typeof password !== 'string' || password.length < MIN_PASSWORD) {
    res.status(400).json({ error: `Password must be at least ${MIN_PASSWORD} characters.` });
    return;
  }

  const user = await User.findOne({ email: email.trim().toLowerCase() }).select(
    '+securityAnswerHash',
  );
  if (!user || !user.securityAnswerHash) {
    res.status(404).json({ error: 'No account with a security question was found for that email.' });
    return;
  }

  const ok = await bcrypt.compare(normalizeAnswer(answer), user.securityAnswerHash);
  if (!ok) {
    res.status(401).json({ error: 'That answer is not correct.' });
    return;
  }

  try {
    user.passwordHash = await bcrypt.hash(password, 10);
    await user.save();
    const token = signToken(String(user._id), Boolean(remember));
    res.json({ token, user: publicUser(user) });
  } catch (err) {
    console.error('[auth] reset error:', err);
    res.status(400).json({ error: 'Could not reset your password.' });
  }
});

// GET /api/auth/me — the current user, used to restore a session on refresh.
router.get('/me', requireAuth, async (req, res) => {
  const user = await User.findById(req.userId).lean();
  if (!user) {
    res.status(404).json({ error: 'Account not found.' });
    return;
  }
  res.json({ user: publicUser(user) });
});

export default router;
