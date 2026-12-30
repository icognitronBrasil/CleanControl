const fs = require('fs');
const file = './src/pages/Equipe.tsx';
let content = fs.readFileSync(file, 'utf8');

// The block to replace
const startText = ' <Modal \r\n isOpen={isModalOpen}';
const startTextFallback = ' <Modal \n isOpen={isModalOpen}';
let startIdx = content.indexOf(startText);
if (startIdx === -1) startIdx = content.indexOf(startTextFallback);

const endText = ' </form>\r\n </Modal>';
const endTextFallback = ' </form>\n </Modal>';
let endIdx = content.indexOf(endText);
if (endIdx === -1) endIdx = content.indexOf(endTextFallback);

if (startIdx !== -1 && endIdx !== -1) {
  const replacement = ` <EquipeFormModal
   isOpen={isModalOpen}
   onClose={handleCloseModal}
   editingMember={editingMember}
   addMember={addMember}
   updateMember={updateMember}
 />`;
  const before = content.slice(0, startIdx);
  const after = content.slice(endIdx + endTextFallback.length);
  content = before + replacement + after;
  
  // Now remove activeTab and react-hook-form from Equipe.tsx
  content = content.replace("const [activeTab, setActiveTab] = useState<'id' | 'logistic' | 'address' | 'financial' | 'notes'>('id');", "");
  content = content.replace("const { register, handleSubmit, reset, setValue, formState: { errors } } = useForm<any>();", "");
  
  // Remove formError and setFormError from Equipe.tsx since it's in Modal
  content = content.replace("const [formError, setFormError] = useState<string | null>(null);", "");

  // Remove handleEdit setting values (just keep setEditingMember and setIsModalOpen)
  const handleEditStart = content.indexOf('const handleEdit = (member: TeamMember) => {');
  const handleEditEnd = content.indexOf(' setIsModalOpen(true);\n };', handleEditStart) + ' setIsModalOpen(true);\n };'.length;
  if (handleEditStart !== -1) {
    content = content.substring(0, handleEditStart) + 
      "const handleEdit = (member: TeamMember) => {\n   setEditingMember(member);\n   setIsModalOpen(true);\n };" + 
      content.substring(handleEditEnd);
  }

  // Inject import if not present
  if (!content.includes('import { EquipeFormModal }')) {
    content = content.replace("import { EquipeDeleteModal } from '../components/equipe/EquipeModals/EquipeDeleteModal';", "import { EquipeDeleteModal } from '../components/equipe/EquipeModals/EquipeDeleteModal';\nimport { EquipeFormModal } from '../components/equipe/EquipeModals/EquipeFormModal';");
  }

  // Remove parseCurrency and parsePercent, formatPercent, formatCurrencyInput etc because we moved them
  // Wait, formatCurrencyInput might be used elsewhere? Let's check... It's only used in handleEdit which we removed.
  // Actually, we'll just leave the helper functions in Equipe.tsx in case they are used, or they will be tree-shaken.

  fs.writeFileSync(file, content);
  console.log('Equipe.tsx refactored to use EquipeFormModal');
} else {
  console.log('Indices not found in Equipe.tsx');
}
