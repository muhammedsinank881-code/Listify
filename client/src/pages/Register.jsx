import AuthLayout from '../components/auth/AuthLayout.jsx'
import AuthPanel from '../components/auth/AuthPanel.jsx'

const registerFields = [
  {
    autoComplete: 'name',
    label: 'Name',
    maxLength: 80,
    name: 'name',
  },
  {
    autoComplete: 'email',
    label: 'Email',
    maxLength: 254,
    name: 'email',
    type: 'email',
  },
  {
    autoComplete: 'new-password',
    label: 'Password',
    maxLength: 128,
    minLength: 8,
    name: 'password',
    type: 'password',
  },
]

function Register() {
  return (
    <AuthLayout>
      <AuthPanel
        authAction="register"
        description={
          <>
            Welcome! Sign in using your social
            <br />
            account or email to continue us
          </>
        }
        fields={registerFields}
        switchLabel="Login"
        switchPath="/login"
        switchPrompt="Already have an account?"
        title="Register"
      />
    </AuthLayout>
  )
}

export default Register
