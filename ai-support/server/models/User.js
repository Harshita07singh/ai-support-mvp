const { Schema, model } = require('mongoose');
const ref = (r) => ({ type: Schema.Types.ObjectId, ref: r, required: true, index: true });
module.exports = model('User', new Schema({ email: { type: String, required: true, unique: true, lowercase: true }, passwordHash: { type: String, required: true }, role: { type: String, enum: ['admin'], default: 'admin' } }, { timestamps: true, minimize: false }));
