const fs = require('fs');
const file = './src/pages/Equipe.tsx';
let content = fs.readFileSync(file, 'utf8');

if (!content.includes('import { EquipeDeleteModal }')) {
  content = content.replace("import { cn } from '../lib/utils';", "import { cn } from '../lib/utils';\nimport { EquipeDeleteModal } from '../components/equipe/EquipeModals/EquipeDeleteModal';");
}

const startText = ' {/* Delete Confirmation Modal */}';
const endText = ' </Modal>';
const startIdx = content.lastIndexOf(startText);
const endIdx = content.lastIndexOf(endText);

if (startIdx !== -1 && endIdx !== -1 && startIdx < endIdx) {
  const replacement = ` {/* Delete Confirmation Modal */}
  <EquipeDeleteModal
    memberToDelete={memberToDelete}
    setMemberToDelete={setMemberToDelete}
    deleteConfirmationText={deleteConfirmationText}
    setDeleteConfirmationText={setDeleteConfirmationText}
    team={team}
    confirmDelete={confirmDelete}
  />`;
  const before = content.slice(0, startIdx);
  const after = content.slice(endIdx + endText.length);
  const final = before + replacement + after;
  fs.writeFileSync(file, final);
  console.log('Replaced correctly');
} else {
  console.log('Indices not found');
}
