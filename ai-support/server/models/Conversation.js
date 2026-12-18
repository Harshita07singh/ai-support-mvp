const { Schema, model } = require('mongoose');
const ref = (r) => ({ type: Schema.Types.ObjectId, ref: r, required: true, index: true });
module.exports = model('Conversation', new Schema({ customer: ref('Customer'), status: { type: String, enum: ['open', 'awaiting_info', 'resolved', 'escalated'], default: 'open' }, facts: { type: Schema.Types.Mixed, default: {} }, analysis: { type: Schema.Types.Mixed, default: {} } }, { timestamps: true, minimize: false }));
