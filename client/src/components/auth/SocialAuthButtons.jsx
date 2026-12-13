function FacebookIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="10" fill="#1877F2" />
      <path
        d="M13.45 19v-6.38h2.14l.32-2.49h-2.46V8.54c0-.72.2-1.21 1.23-1.21h1.32V5.1c-.23-.03-1.04-.1-1.98-.1-1.96 0-3.3 1.2-3.3 3.4v1.73H8.5v2.49h2.22V19h2.73Z"
        fill="white"
      />
    </svg>
  )
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M21.35 12.23c0-.72-.06-1.42-.19-2.09H12v3.96h5.24a4.48 4.48 0 0 1-1.94 2.94v2.45h3.14c1.84-1.7 2.91-4.2 2.91-7.26Z"
        fill="#4285F4"
      />
      <path
        d="M12 21.75c2.63 0 4.84-.87 6.45-2.36l-3.14-2.45c-.87.58-1.98.93-3.31.93-2.54 0-4.69-1.72-5.46-4.04H3.3v2.53A9.74 9.74 0 0 0 12 21.75Z"
        fill="#34A853"
      />
      <path
        d="M6.54 13.83a5.85 5.85 0 0 1 0-3.73V7.57H3.3a9.75 9.75 0 0 0 0 8.79l3.24-2.53Z"
        fill="#FBBC05"
      />
      <path
        d="M12 6.06c1.43 0 2.72.49 3.73 1.47l2.8-2.8C16.84 3.12 14.63 2.25 12 2.25a9.74 9.74 0 0 0-8.7 5.32l3.24 2.53C7.31 7.78 9.46 6.06 12 6.06Z"
        fill="#EA4335"
      />
    </svg>
  )
}

function AppleIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M16.37 12.29c.02 2.2 1.93 2.93 1.95 2.94-.02.05-.3 1.05-.99 2.08-.6.89-1.23 1.77-2.22 1.79-.97.02-1.28-.58-2.39-.58-1.12 0-1.47.56-2.39.6-.96.04-1.69-.96-2.3-1.85-1.25-1.8-2.2-5.1-.92-7.33a3.56 3.56 0 0 1 3.01-1.83c.94-.02 1.82.64 2.4.64.57 0 1.64-.79 2.77-.67.47.02 1.8.19 2.65 1.44-.07.04-1.58.92-1.57 2.77Zm-1.82-6.02a3.4 3.4 0 0 0 .78-2.44 3.47 3.47 0 0 0-2.24 1.17 3.21 3.21 0 0 0-.8 2.36 2.91 2.91 0 0 0 2.26-1.09Z"
        fill="currentColor"
      />
    </svg>
  )
}

const providers = [
  { name: 'Facebook', Icon: FacebookIcon },
  { name: 'Google', Icon: GoogleIcon },
  { name: 'Apple', Icon: AppleIcon },
]

function SocialAuthButtons({ onSelect }) {
  return (
    <div className="social-auth" aria-label="Sign in with a social account">
      {providers.map(({ name, Icon }) => (
        <button
          className="social-auth-button"
          type="button"
          aria-label={`Continue with ${name}`}
          onClick={() => onSelect(name)}
          key={name}
        >
          <Icon />
        </button>
      ))}
    </div>
  )
}

export default SocialAuthButtons
