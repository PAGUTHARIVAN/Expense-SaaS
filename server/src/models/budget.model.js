import mongoose from "mongoose";

const budgetSchema = new mongoose.Schema(
  {
    workspace: {
      required: true,
      type: mongoose.Schema.Types.ObjectId,
      ref: "Workspace",
    },
    category: {
      type: String,
      required: true,
      enum: ["food", "travel", "software", "utilities", "other"],
    },
    limit: {
      type: Number,
      required: true,
      min: 0.01,
    },
    month: {
      type: Number,
      required: true,
      min: 1,
      max: 12,
    },
    year: {
      type: Number,
      required: true,
      min: 2000,
    },
    createdBy: {
      required: true,
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      versionKey: false,
      transform: (_, ret) => {
        if (ret._id) {
          ret.id = ret._id.toString();
          delete ret._id;
        }
      },
    },
  },
);

budgetSchema.index(
  { workspace: 1, year: 1, month: 1, category: 1 },
  { unique: true },
);
export const Budget = mongoose.model("Budget", budgetSchema);
