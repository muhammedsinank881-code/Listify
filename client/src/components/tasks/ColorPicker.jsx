const colors = [
  { name: 'Mint', value: '#d8f6df' },
  { name: 'Orchid', value: '#cf6bd5' },
  { name: 'Peach', value: '#ffe0d1' },
  { name: 'Aqua', value: '#d3f8f6' },
  { name: 'Lemon', value: '#f5fa59' },
  { name: 'Green', value: '#43ed3e' },
  { name: 'Turquoise', value: '#48e9cf' },
  { name: 'Blue', value: '#6385f7' },
  { name: 'Lavender', value: '#9b78f4' },
  { name: 'Purple', value: '#c92de8' },
  { name: 'Rose', value: '#d77891' },
  { name: 'Red', value: '#fa0808' },
  { name: 'Cloud', value: '#f0edef' },
]

function ColorPicker({ value, onChange }) {
  return (
    <fieldset className="color-picker">
      <legend>Card Color</legend>
      <div className="color-options">
        {colors.map((color) => (
          <button
            aria-label={`Choose ${color.name} card color`}
            aria-pressed={value === color.value}
            className={`color-option ${value === color.value ? 'is-selected' : ''}`}
            key={color.value}
            onClick={() => onChange(color.value)}
            style={{ '--swatch-color': color.value }}
            type="button"
          />
        ))}
      </div>
    </fieldset>
  )
}

export default ColorPicker
