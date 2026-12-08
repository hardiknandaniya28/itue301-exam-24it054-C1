const mongoose = require('mongoose');

const ROLES = ['customer', 'agent', 'admin'];

const stripSensitiveFields = (_doc, ret) => {
  delete ret.password;
  return ret;
};

const customerSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Customer name is required'],
      trim: true,
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email address'],
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      select: false,
    },
    phone: {
      type: String,
      trim: true,
    },
    role: {
      type: String,
      enum: {
        values: ROLES,
        message: 'Role must be one of: customer, agent, admin',
      },
      default: 'customer',
    },
  },
  {
    timestamps: true,
    toJSON: { transform: stripSensitiveFields },
    toObject: { transform: stripSensitiveFields },
  }
);

const Customer = mongoose.model('Customer', customerSchema);

module.exports = Customer;
