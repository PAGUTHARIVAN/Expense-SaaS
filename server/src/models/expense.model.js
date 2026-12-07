import mongoose from "mongoose";

const expenseSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    amount: {
      type: Number,
      required: true,
      min: 0.01,
    },
    category: {
      type: String,
      required: true,
      enum: ["food", "travel", "software", "utilities", "other"],
    },
    date: {
      type: Date,
      required: true,
      default: Date.now,
    },
    notes: {
      type: String,
      default: "",
      trim: true,
    },
    workspace: {
      required: true,
      type: mongoose.Schema.Types.ObjectId,
      ref: "Workspace",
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

expenseSchema.index({ workspace: 1, date: -1 });
export const Expense = mongoose.model("Expense", expenseSchema);
