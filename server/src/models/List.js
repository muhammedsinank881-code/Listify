import mongoose from 'mongoose'

const listSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      immutable: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 64,
    },
    nameKey: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      immutable: true,
    },
  },
  {
    timestamps: true,
    strict: 'throw',
  },
)

listSchema.index(
  { userId: 1, nameKey: 1 },
  { unique: true, name: 'unique_list_name_per_owner' },
)

const List = mongoose.models.List || mongoose.model('List', listSchema)

export default List
