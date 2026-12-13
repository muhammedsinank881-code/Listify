import AuthLayout from '../components/auth/AuthLayout.jsx'
import AuthPanel from '../components/auth/AuthPanel.jsx'

const loginFields = [
  {
    autoComplete: 'email',
    label: 'Email',
    name: 'email',
    type: 'email',
  },
  {
    autoComplete: 'current-password',
    label: 'Password',
    maxLength: 128,
    minLength: 8,
    name: 'password',
    type: 'password',
  },
]

function Login() {
  return (
    <AuthLayout>
      <AuthPanel
        authAction="login"
        description={
          <>
            Welcome back! Sign in using your
            <br />
            social account or email to continue us
          </>
        }
        fields={loginFields}
        switchLabel="Register"
        switchPath="/register"
        switchPrompt="Don't have an account?"
        title="Login"
      />
    </AuthLayout>
  )
}

export default Login
