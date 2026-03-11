const mammoth = require('mammoth');
const pdfParse = require('pdf-parse');
const TurndownService = require('turndown');
const cheerio = require('cheerio');
const fs = require('fs');

class Doc2MD {
  constructor(options = {}) {
    this.options = {
      preserveImages: options.preserveImages !== false,
      preserveTables: options.preserveTables !== false,
      preserveLinks: options.preserveLinks !== false,
      ...options
    };
    
    this.turndown = new TurndownService({
      headingStyle: 'atx',
      bulletListMarker: '-',
      codeBlockStyle: 'fenced'
    });
  }

  // Word 转 Markdown
  async convertDocx(buffer) {
    try {
      const result = await mammoth.convertToHtml({ buffer });
      const markdown = this.turndown.turndown(result.value);
      
      return {
        success: true,
        markdown,
        messages: result.messages
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  // PDF 转 Markdown
  async convertPdf(buffer) {
    try {
      const data = await pdfParse(buffer);
      
      // 简单格式化：按段落分割
      const paragraphs = data.text
        .split(/\n\s*\n/)
        .filter(p => p.trim())
        .map(p => p.trim().replace(/\n+/g, ' '));
      
      // 检测标题（短行可能是标题）
      const markdown = paragraphs.map(p => {
        if (p.length < 50 && !p.endsWith('.')) {
          return `## ${p}`;
        }
        return p;
      }).join('\n\n');
      
      return {
        success: true,
        markdown,
        pages: data.numpages,
        info: data.info
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  // HTML 转 Markdown
  async convertHtml(html) {
    try {
      const markdown = this.turndown.turndown(html);
      
      return {
        success: true,
        markdown
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  // 自动检测格式并转换
  async convert(buffer, mimeType) {
    if (mimeType.includes('word') || mimeType.includes('docx')) {
      return this.convertDocx(buffer);
    } else if (mimeType.includes('pdf')) {
      return this.convertPdf(buffer);
    } else if (mimeType.includes('html')) {
      return this.convertHtml(buffer.toString());
    } else {
      return {
        success: false,
        error: '不支持的文件格式'
      };
    }
  }
}

module.exports = Doc2MD;
