import { Schema, model, type InferSchemaType } from 'mongoose';

const userSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    // bcrypt hash — never the raw password. Excluded from queries by default;
    // ask for it explicitly with .select('+passwordHash') when logging in.
    passwordHash: { type: String, required: true, select: false },
    // Password recovery without email: the user answers a question they set at
    // sign-up. We store the question in the clear and a bcrypt hash of the
    // (lowercased, trimmed) answer, excluded from queries by default.
    securityQuestion: { type: String, required: true, trim: true },
    securityAnswerHash: { type: String, required: true, select: false },
  },
  { timestamps: true, versionKey: false },
);

export type UserDoc = InferSchemaType<typeof userSchema>;

const User = model('User', userSchema);

export default User;
