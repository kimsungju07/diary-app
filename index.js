require('dotenv').config();
const express = require('express');
const path = require('path');
const mongoose = require('mongoose');
const Diary = require('./models/Diary');

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// ── DB 연결 (보안 정보는 환경변수 MONGODB_URI로만 받음, 소스코드에 없음) ──
let connPromise = null;
async function connectDB() {
  if (mongoose.connection.readyState === 1) return;
  if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI 환경변수가 없습니다');
  if (!connPromise) {
    connPromise = mongoose.connect(process.env.MONGODB_URI).catch((err) => {
      connPromise = null;
      throw err;
    });
  }
  await connPromise;
}

// /api 요청 전에 DB 연결 보장 (Vercel 서버리스 환경 대응)
app.use('/api', async (req, res, next) => {
  try {
    await connectDB();
    next();
  } catch (err) {
    res.status(500).json({ error: 'DB 연결 실패: ' + err.message });
  }
});

// ── CRUD API ──
// Read: 일기 리스트 (최신순)
app.get('/api/diaries', async (req, res) => {
  try {
    const diaries = await Diary.find().sort({ date: -1, createdAt: -1 });
    res.json(diaries);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Read: 일기 하나
app.get('/api/diaries/:id', async (req, res) => {
  try {
    const diary = await Diary.findById(req.params.id);
    if (!diary) return res.status(404).json({ error: '일기를 찾을 수 없습니다' });
    res.json(diary);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Create: 일기 쓰기
app.post('/api/diaries', async (req, res) => {
  try {
    const { title, content, date } = req.body;
    const diary = await Diary.create({ title, content, date: date || Date.now() });
    res.status(201).json(diary);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Update: 일기 수정
app.put('/api/diaries/:id', async (req, res) => {
  try {
    const { title, content, date } = req.body;
    const diary = await Diary.findByIdAndUpdate(
      req.params.id,
      { title, content, date },
      { new: true, runValidators: true }
    );
    if (!diary) return res.status(404).json({ error: '일기를 찾을 수 없습니다' });
    res.json(diary);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Delete: 일기 삭제
app.delete('/api/diaries/:id', async (req, res) => {
  try {
    const diary = await Diary.findByIdAndDelete(req.params.id);
    if (!diary) return res.status(404).json({ error: '일기를 찾을 수 없습니다' });
    res.json({ message: '삭제되었습니다' });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// 로컬 실행 시에만 listen (Vercel에서는 app을 export해서 사용)
if (!process.env.VERCEL) {
  const PORT = process.env.PORT || 3000;
  app.listen(PORT, () => console.log(`http://localhost:${PORT}`));
}

module.exports = app;
