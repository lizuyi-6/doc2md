# 📝 Doc2MD

文档转 Markdown 工具 - 支持 Word、PDF、HTML 一键转换

## 功能特性

- 📄 **Word 转 MD**: .docx 文件完美转换
- 📑 **PDF 转 MD**: 保留文本结构和格式
- 🌐 **HTML 转 MD**: 网页内容快速转换
- 🖥️ **Web 界面**: 拖拽上传，即时转换
- ⚡ **命令行**: CLI 工具，批量处理
- 💾 **本地运行**: 无需上传云端

## 技术栈

- **后端**: Node.js + Express
- **Word 解析**: Mammoth
- **PDF 解析**: pdf-parse
- **HTML 解析**: Turndown
- **CLI**: Commander.js

## 安装

```bash
npm install
```

## 使用方式

### 1. Web 界面

```bash
npm start
```

访问 http://localhost:3002

### 2. 命令行

```bash
# 转换单个文件
node cli.js document.docx

# 指定输出文件
node cli.js document.docx -o output.md

# 查看帮助
node cli.js --help
```

## API 接口

- `POST /api/convert` - 转换单个文件
- `POST /api/convert/batch` - 批量转换
- `GET /api/formats` - 获取支持的格式

## 支持的格式

| 格式 | 扩展名 | MIME 类型 |
|------|--------|-----------|
| Word | .docx | application/vnd.openxmlformats |
| PDF | .pdf | application/pdf |
| HTML | .html, .htm | text/html |

## 示例

### Word 转 Markdown

```javascript
const Doc2MD = require('doc2md');
const fs = require('fs');

const converter = new Doc2MD();
const buffer = fs.readFileSync('document.docx');
const result = await converter.convertDocx(buffer);

console.log(result.markdown);
```

## 项目结构

```
doc2md/
├── index.js      # 核心转换库
├── cli.js        # 命令行工具
├── server.js     # Web 服务器
├── package.json
└── README.md
```

## 作者

**Li Zuyi** - [GitHub](https://github.com/lizuyi-6)

## 许可证

MIT License
