const express = require('express');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const Doc2MD = require('./index');

const app = express();
const PORT = process.env.PORT || 3002;

const storage = multer.memoryStorage();
const upload = multer({ 
  storage,
  limits: { fileSize: 20 * 1024 * 1024 } // 20MB
});

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'client')));

// API: 转换文件
app.post('/api/convert', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: '请上传文件' });
    }
    
    const converter = new Doc2MD();
    const result = await converter.convert(req.file.buffer, req.file.mimetype);
    
    if (!result.success) {
      return res.status(500).json({ error: result.error });
    }
    
    res.json({
      success: true,
      markdown: result.markdown,
      filename: req.file.originalname.replace(/\.[^/.]+$/, '.md'),
      pages: result.pages,
      info: result.info
    });
    
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// API: 批量转换
app.post('/api/convert/batch', upload.array('files', 10), async (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ error: '请上传文件' });
    }
    
    const converter = new Doc2MD();
    const results = [];
    
    for (const file of req.files) {
      const result = await converter.convert(file.buffer, file.mimetype);
      results.push({
        filename: file.originalname,
        ...result
      });
    }
    
    res.json({
      success: true,
      results
    });
    
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// API: 获取支持的格式
app.get('/api/formats', (req, res) => {
  res.json({
    formats: [
      { ext: '.docx', name: 'Word', mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' },
      { ext: '.pdf', name: 'PDF', mime: 'application/pdf' },
      { ext: '.html', name: 'HTML', mime: 'text/html' },
      { ext: '.htm', name: 'HTML', mime: 'text/html' }
    ]
  });
});

// 前端页面
app.get('/', (req, res) => {
  res.send(`
<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Doc2MD - 文档转 Markdown</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      background: linear-gradient(135deg, #11998e 0%, #38ef7d 100%);
      min-height: 100vh;
      padding: 40px 20px;
    }
    .container {
      max-width: 800px;
      margin: 0 auto;
    }
    header {
      text-align: center;
      color: white;
      margin-bottom: 40px;
    }
    h1 { font-size: 2.5rem; margin-bottom: 10px; }
    .subtitle { opacity: 0.9; }
    .upload-area {
      background: white;
      border-radius: 16px;
      padding: 40px;
      text-align: center;
      box-shadow: 0 10px 40px rgba(0,0,0,0.1);
      margin-bottom: 20px;
    }
    .upload-area.dragover {
      background: #f0fdf4;
      border: 2px dashed #22c55e;
    }
    #file-input { display: none; }
    .upload-btn {
      display: inline-block;
      padding: 12px 30px;
      background: linear-gradient(135deg, #11998e 0%, #38ef7d 100%);
      color: white;
      border-radius: 25px;
      cursor: pointer;
      font-weight: bold;
      margin-top: 15px;
    }
    .formats {
      color: #666;
      font-size: 0.9rem;
      margin-top: 15px;
    }
    .result {
      background: white;
      border-radius: 16px;
      padding: 25px;
      box-shadow: 0 10px 40px rgba(0,0,0,0.1);
      display: none;
    }
    .result.show { display: block; }
    .result-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 15px;
      padding-bottom: 15px;
      border-bottom: 2px solid #e5e7eb;
    }
    .result-title { color: #059669; }
    .download-btn {
      padding: 10px 20px;
      background: linear-gradient(135deg, #11998e 0%, #38ef7d 100%);
      color: white;
      border: none;
      border-radius: 8px;
      cursor: pointer;
      font-weight: bold;
    }
    textarea {
      width: 100%;
      height: 400px;
      padding: 15px;
      border: 1px solid #e5e7eb;
      border-radius: 8px;
      font-family: 'Monaco', 'Menlo', monospace;
      font-size: 14px;
      resize: vertical;
    }
    .loading {
      display: none;
      text-align: center;
      padding: 40px;
      color: white;
    }
    .loading.show { display: block; }
    footer {
      text-align: center;
      color: rgba(255,255,255,0.8);
      margin-top: 40px;
    }
  </style>
</head>
<body>
  <div class="container">
    <header>
      <h1>📝 Doc2MD</h1>
      <p class="subtitle">文档转 Markdown 工具</p>
    </header>
    
    <div class="upload-area" id="upload-area">
      <div style="font-size: 48px; margin-bottom: 15px;">📄</div>
      <p style="font-size: 1.1rem; color: #333; margin-bottom: 10px;">
        拖拽文件到此处，或点击上传
      </p>
      <input type="file" id="file-input" accept=".docx,.pdf,.html,.htm">
      <label for="file-input" class="upload-btn">选择文件</label>
      <p class="formats">支持: Word (.docx), PDF, HTML</p>
    </div>
    
    <div class="loading" id="loading">
      <p style="font-size: 1.2rem;">🔄 转换中...</p>
    </div>
    
    <div class="result" id="result">
      <div class="result-header">
        <h3 class="result-title">✅ 转换完成</h3>
        <button class="download-btn" onclick="downloadMD()">⬇️ 下载 Markdown</button>
      </div>
      <textarea id="markdown-output" readonly></textarea>
    </div>
    
    <footer>
      <p>Doc2MD v1.0.0 - 快速、简单、免费</p>
    </footer>
  </div>
  
  <script>
    const uploadArea = document.getElementById('upload-area');
    const fileInput = document.getElementById('file-input');
    const loading = document.getElementById('loading');
    const result = document.getElementById('result');
    const output = document.getElementById('markdown-output');
    let currentFilename = 'converted.md';
    
    // 拖拽上传
    uploadArea.addEventListener('dragover', (e) => {
      e.preventDefault();
      uploadArea.classList.add('dragover');
    });
    
    uploadArea.addEventListener('dragleave', () => {
      uploadArea.classList.remove('dragover');
    });
    
    uploadArea.addEventListener('drop', (e) => {
      e.preventDefault();
      uploadArea.classList.remove('dragover');
      if (e.dataTransfer.files.length) {
        handleFile(e.dataTransfer.files[0]);
      }
    });
    
    fileInput.addEventListener('change', (e) => {
      if (e.target.files.length) {
        handleFile(e.target.files[0]);
      }
    });
    
    async function handleFile(file) {
      const formData = new FormData();
      formData.append('file', file);
      
      loading.classList.add('show');
      result.classList.remove('show');
      
      try {
        const response = await fetch('/api/convert', {
          method: 'POST',
          body: formData
        });
        
        const data = await response.json();
        
        if (data.success) {
          output.value = data.markdown;
          currentFilename = data.filename;
          result.classList.add('show');
        } else {
          alert('转换失败: ' + data.error);
        }
      } catch (error) {
        alert('上传失败: ' + error.message);
      } finally {
        loading.classList.remove('show');
      }
    }
    
    function downloadMD() {
      const blob = new Blob([output.value], { type: 'text/markdown' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = currentFilename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }
  </script>
</body>
</html>
  `);
});

app.listen(PORT, () => {
  console.log(`Doc2MD server running on port ${PORT}`);
});
