import mongoose from 'mongoose'

const authSessionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      immutable: true,
    },
    tokenId: {
      type: String,
      required: true,
      immutable: true,
    },
    expiresAt: {
      type: Date,
      required: true,
    },
  },
  { timestamps: true, strict: 'throw' },
)

authSessionSchema.index(
  { tokenId: 1 },
  { unique: true, name: 'unique_auth_session_token' },
)
authSessionSchema.index(
  { expiresAt: 1 },
  { expireAfterSeconds: 0, name: 'expire_auth_sessions' },
)

const AuthSession =
  mongoose.models.AuthSession ||
  mongoose.model('AuthSession', authSessionSchema)

export default AuthSession
