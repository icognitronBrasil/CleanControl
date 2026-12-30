const fs = require('fs');
const file = 'src/pages/Relatorios.tsx';
let content = fs.readFileSync(file, 'utf8');

// Fix map arrays missing )}` or }`
content = content.replace(/service\.rework_reason"\}\n\s+<\/p>\n\s+<\/div>\n\s+<\/div>\n\s+<\/div>\n\s+\);\n\s+\}/g, 
'service.rework_reason"}\n        </p>\n      </div>\n    </div>\n  </div>\n  );\n  })}');

// Fix closing parentheses for reworkServices map and the && ( block
content = content.replace(/  \}\n        <\/div>\n      <\/motion\.div>\n      \n\n      <motion\.div/g,
'  })}\n        </div>\n      </motion.div>\n      )}\n\n      <motion.div');

// Fix missing )}` in faturamento.toLocaleString
content = content.replace(/\{aiInsights\.faturamento\.toLocaleString\('pt-BR', \{minimumFractionDigits: 2\}/g,
"{aiInsights.faturamento.toLocaleString('pt-BR', {minimumFractionDigits: 2})}");

// Fix faturamentoPendente
content = content.replace(/\{aiInsights\.faturamentoPendente\.toLocaleString\('pt-BR', \{minimumFractionDigits: 2\}/g,
"{aiInsights.faturamentoPendente.toLocaleString('pt-BR', {minimumFractionDigits: 2})}");

// Fix valorOrcamentos
content = content.replace(/\{aiInsights\.valorOrcamentos\.toLocaleString\('pt-BR', \{minimumFractionDigits: 2\}/g,
"{aiInsights.valorOrcamentos.toLocaleString('pt-BR', {minimumFractionDigits: 2})}");

// Fix onChange missing )}` in Month and Year
content = content.replace(/onChange=\{e => setFinMonth\(Number\(e\.target\.value\)\n/g,
"onChange={e => setFinMonth(Number(e.target.value))}\n");

content = content.replace(/onChange=\{e => setFinYear\(Number\(e\.target\.value\)\n/g,
"onChange={e => setFinYear(Number(e.target.value))}\n");

// Fix onChange in Status
content = content.replace(/onChange=\{e => setFinStatus\(e\.target\.value as 'concluido' \| 'todos'\n/g,
"onChange={e => setFinStatus(e.target.value as 'concluido' | 'todos')}\n");

// Fix Array.from map inside the month selector
content = content.replace(/toUpperCase\(<\/option>/g, 'toUpperCase()}</option>');
content = content.replace(/  \)\n        <\/select>/g, '  ))}\n        </select>');

// Fix Array.from map inside the year selector
content = content.replace(/  \}\n        <\/select>/g, '  })}\n        </select>');

fs.writeFileSync(file, content);
console.log('Fixed final JSX');
