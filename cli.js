#!/usr/bin/env node

const { program } = require('commander');
const fs = require('fs');
const path = require('path');
const chalk = require('chalk');
const Doc2MD = require('./index');

program
  .name('doc2md')
  .description('Convert documents to Markdown')
  .version('1.0.0');

program
  .argument('<file>', 'Input file (docx, pdf, html)')
  .option('-o, --output <file>', 'Output file')
  .option('-w, --watch', 'Watch for changes')
  .action(async (file, options) => {
    const inputPath = path.resolve(file);
    
    if (!fs.existsSync(inputPath)) {
      console.error(chalk.red(`❌ File not found: ${file}`));
      process.exit(1);
    }
    
    const ext = path.extname(inputPath).toLowerCase();
    const mimeType = ext === '.docx' ? 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' :
                     ext === '.pdf' ? 'application/pdf' :
                     ext === '.html' || ext === '.htm' ? 'text/html' : 'unknown';
    
    if (mimeType === 'unknown') {
      console.error(chalk.red(`❌ Unsupported file format: ${ext}`));
      process.exit(1);
    }
    
    console.log(chalk.blue(`📄 Converting ${file}...`));
    
    try {
      const buffer = fs.readFileSync(inputPath);
      const converter = new Doc2MD();
      const result = await converter.convert(buffer, mimeType);
      
      if (!result.success) {
        console.error(chalk.red(`❌ Conversion failed: ${result.error}`));
        process.exit(1);
      }
      
      const outputPath = options.output || inputPath.replace(ext, '.md');
      fs.writeFileSync(outputPath, result.markdown);
      
      console.log(chalk.green(`✅ Converted successfully!`));
      console.log(chalk.gray(`   Input:  ${inputPath}`));
      console.log(chalk.gray(`   Output: ${outputPath}`));
      
      if (result.pages) {
        console.log(chalk.gray(`   Pages:  ${result.pages}`));
      }
      
    } catch (error) {
      console.error(chalk.red(`❌ Error: ${error.message}`));
      process.exit(1);
    }
  });

program.parse();
