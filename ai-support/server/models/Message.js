const { Schema, model } = require('mongoose');
const ref = (r) => ({ type: Schema.Types.ObjectId, ref: r, required: true, index: true });
module.exports = model('Message', new Schema({ conversation: ref('Conversation'), role: { type: String, enum: ['customer', 'assistant'], required: true }, content: { type: String, required: true, maxlength: 4000 } }, { timestamps: true, minimize: false }));
