function AuthField({
  autoComplete,
  label,
  maxLength,
  minLength,
  name,
  type = 'text',
}) {
  return (
    <div className="auth-field">
      <label className="visually-hidden" htmlFor={name}>
        {label}
      </label>
      <input
        autoComplete={autoComplete}
        id={name}
        maxLength={maxLength}
        minLength={minLength}
        name={name}
        placeholder={label}
        required
        type={type}
      />
    </div>
  )
}

export default AuthField
