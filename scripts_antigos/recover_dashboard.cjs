const fs = require('fs');
const file = 'src/pages/Dashboard.tsx';
let content = fs.readFileSync(file, 'utf8');

const marker = "eMemo } from 'react';";
const lastIndex = content.lastIndexOf(marker);

if (lastIndex !== -1) {
  const recoveredContent = "import React, { useState, us" + content.substring(lastIndex);
  fs.writeFileSync(file, recoveredContent);
  console.log("Dashboard.tsx recovered successfully!");
} else {
  console.log("Marker not found.");
}
