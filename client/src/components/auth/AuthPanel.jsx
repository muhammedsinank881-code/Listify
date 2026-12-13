import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth.js'
import AuthField from './AuthField.jsx'
import SocialAuthButtons from './SocialAuthButtons.jsx'

function AuthPanel({
  authAction,
  description,
  fields,
  switchLabel,
  switchPath,
  switchPrompt,
  title,
}) {
  const [feedback, setFeedback] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const { authError, isLoading, login, register } = useAuth()
  const navigate = useNavigate()
  const authenticate = authAction === 'register' ? register : login
  const titleId = `${title.toLowerCase()}-title`

  const handleSubmit = async (event) => {
    event.preventDefault()
    setFeedback('')
    setIsSubmitting(true)

    const credentials = Object.fromEntries(new FormData(event.currentTarget))

    try {
      await authenticate(credentials)
      navigate('/dashboard', { replace: true })
    } catch (error) {
      setFeedback(
        error.response?.data?.message ||
          'Authentication failed. Please try again.',
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <section
      className={`auth-card auth-card--${title.toLowerCase()}`}
      aria-labelledby={titleId}
    >
      <h1 id={titleId}>{title}</h1>
      <p className="auth-description">{description}</p>
      <SocialAuthButtons
        onSelect={(provider) => {
          setFeedback(`${provider} sign-in is not available yet.`)
        }}
      />
      <form className="auth-form" onSubmit={handleSubmit}>
        {fields.map((field) => (
          <AuthField key={field.name} {...field} />
        ))}
        <button
          className="auth-submit"
          type="submit"
          disabled={isLoading || isSubmitting}
        >
          {isSubmitting ? 'Please wait...' : title}
        </button>
      </form>
      <p className="auth-switch">
        {switchPrompt}{' '}
        <Link to={switchPath}>{switchLabel}</Link>
      </p>
      {(feedback || authError) && (
        <p className="auth-feedback" role="alert">
          {feedback || authError}
        </p>
      )}
    </section>
  )
}

export default AuthPanel
