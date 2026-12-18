const { Schema, model } = require('mongoose');
const ref = (r) => ({ type: Schema.Types.ObjectId, ref: r, required: true, index: true });
module.exports = model('Escalation', new Schema({ conversation: ref('Conversation'), category: String, reason: { type: String, required: true }, status: { type: String, enum: ['open', 'in_review', 'resolved'], default: 'open' } }, { timestamps: true, minimize: false }));
