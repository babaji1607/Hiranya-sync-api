import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = '/home/mohit-ashliya/Desktop/one/workprojects/HiranyaProject/HIranyaAPI';

function getAllFiles(dirPath, arrayOfFiles = []) {
  const files = fs.readdirSync(dirPath);

  files.forEach(function(file) {
    if (fs.statSync(dirPath + "/" + file).isDirectory()) {
      if (file !== 'node_modules' && file !== '.git') {
        arrayOfFiles = getAllFiles(dirPath + "/" + file, arrayOfFiles);
      }
    } else {
      if (file.endsWith('.ts')) {
        arrayOfFiles.push(path.join(dirPath, "/", file));
      }
    }
  });

  return arrayOfFiles;
}

const files = getAllFiles(projectRoot);

files.forEach(filePath => {
  let content = fs.readFileSync(filePath, 'utf8');
  let changed = false;

  // Regex to match relative imports
  // Matches: from './something' or from "../something"
  // Does NOT match: from 'package' or from "./something.js"
  const importRegex = /from\s+(['"])(\.\.?\/[^'"]+)(['"])/g;

  content = content.replace(importRegex, (match, quote, importPath, endQuote) => {
    // If it already has an extension, skip
    if (importPath.endsWith('.js') || importPath.endsWith('.css') || importPath.endsWith('.json')) {
      return match;
    }

    changed = true;
    
    // Check if it's a directory
    const absoluteImportPath = path.resolve(path.dirname(filePath), importPath);
    if (fs.existsSync(absoluteImportPath) && fs.statSync(absoluteImportPath).isDirectory()) {
       return `from ${quote}${importPath}/index.js${endQuote}`;
    }

    return `from ${quote}${importPath}.js${endQuote}`;
  });

  if (changed) {
    fs.writeFileSync(filePath, content, 'utf8');
    console.log(`Fixed imports in: ${filePath}`);
  }
});
