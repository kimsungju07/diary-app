const mongoose = require('mongoose');

// 일기 스키마: 제목, 내용, 날짜 (생성/수정 시각은 timestamps로 자동 기록)
const diarySchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    content: { type: String, required: true },
    date: { type: Date, default: Date.now }
  },
  { timestamps: true }
);

module.exports = mongoose.models.Diary || mongoose.model('Diary', diarySchema);
