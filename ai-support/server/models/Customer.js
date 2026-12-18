const { Schema, model } = require('mongoose');
const ref = (r) => ({ type: Schema.Types.ObjectId, ref: r, required: true, index: true });
module.exports = model('Customer', new Schema({ name: String, email: String, accessKey: { type: String, required: true, unique: true }, facts: { type: Schema.Types.Mixed, default: {} } }, { timestamps: true, minimize: false }));
