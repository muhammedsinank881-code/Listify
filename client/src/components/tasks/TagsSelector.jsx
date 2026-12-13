import { useState } from 'react'

function TagsSelector({ lists, selectedLists, onAddList, onChange }) {
  const [isAddingList, setIsAddingList] = useState(false)
  const [newListName, setNewListName] = useState('')

  const addList = () => {
    const trimmedName = newListName.trim()
    if (!trimmedName) return

    const existingList = lists.find(
      (list) => list.name.toLowerCase() === trimmedName.toLowerCase(),
    )
    const listId = existingList?.id || `new:${trimmedName}`

    if (!existingList) onAddList(trimmedName)
    if (!selectedLists.includes(listId)) {
      onChange([...selectedLists, listId])
    }

    setNewListName('')
    setIsAddingList(false)
  }

  const toggleList = (listId) => {
    onChange(
      selectedLists.includes(listId)
        ? selectedLists.filter((selectedList) => selectedList !== listId)
        : [...selectedLists, listId],
    )
  }

  return (
    <section className="tags-selector" aria-labelledby="tags-heading">
      <h3 className="visually-hidden" id="tags-heading">
        Task lists
      </h3>
      <p className="settings-description" id="task-list-label">
        Set a tag for your task
      </p>
      <div
        className="tag-options"
        id="task-list-tags"
        role="group"
        aria-labelledby="task-list-label"
      >
        {lists.map((list) => (
          <button
            aria-pressed={selectedLists.includes(list.id)}
            className={`tag-chip ${selectedLists.includes(list.id) ? 'is-selected' : ''}`}
            key={list.id}
            onClick={() => toggleList(list.id)}
            type="button"
          >
            {list.name}
          </button>
        ))}
        {!isAddingList && (
          <button
            className="tag-chip tag-chip--add"
            onClick={() => setIsAddingList(true)}
            type="button"
          >
            Add More +
          </button>
        )}
      </div>
      {isAddingList && (
        <div className="new-list-entry">
          <input
            autoFocus
            aria-label="New list name"
            maxLength={64}
            onChange={(event) => setNewListName(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault()
                addList()
              }
            }}
            placeholder="New list name"
            value={newListName}
          />
          <button onClick={addList} type="button">
            Add
          </button>
          <button
            aria-label="Cancel adding a list"
            onClick={() => setIsAddingList(false)}
            type="button"
          >
            Cancel
          </button>
        </div>
      )}
    </section>
  )
}

export default TagsSelector
