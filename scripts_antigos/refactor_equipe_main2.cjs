const fs = require('fs');
const file = './src/pages/Equipe.tsx';
let content = fs.readFileSync(file, 'utf8');

// The block to replace:
// It starts exactly at: <Modal 
//  isOpen={isModalOpen} 
//  onClose={handleCloseModal}
const startIdx = content.indexOf('<Modal \r\n isOpen={isModalOpen}') !== -1 ? content.indexOf('<Modal \r\n isOpen={isModalOpen}') : content.indexOf('<Modal \n isOpen={isModalOpen}');
const endIdx = content.indexOf('</form>\r\n </Modal>') !== -1 ? content.indexOf('</form>\r\n </Modal>') : content.indexOf('</form>\n </Modal>');
const endTextLength = '</form>\r\n </Modal>'.length;

if (startIdx !== -1 && endIdx !== -1) {
  const replacement = ` <EquipeFormModal
   isOpen={isModalOpen}
   onClose={() => {
     setEditingMember(null);
     setIsModalOpen(false);
   }}
   editingMember={editingMember}
   addMember={addMember}
   updateMember={updateMember}
 />`;
  const before = content.slice(0, startIdx);
  const after = content.slice(endIdx + endTextLength);
  content = before + replacement + after;
  
  // Remove react-hook-form
  content = content.replace("const { register, handleSubmit, reset, setValue, formState: { errors } } = useForm<any>();\r\n", "");
  content = content.replace("const { register, handleSubmit, reset, setValue, formState: { errors } } = useForm<any>();\n", "");

  // Remove states
  content = content.replace("const [activeTab, setActiveTab] = useState<'id' | 'logistic' | 'address' | 'financial' | 'notes'>('id');\r\n", "");
  content = content.replace("const [activeTab, setActiveTab] = useState<'id' | 'logistic' | 'address' | 'financial' | 'notes'>('id');\n", "");
  content = content.replace("const [formError, setFormError] = useState<string | null>(null);\r\n", "");
  content = content.replace("const [formError, setFormError] = useState<string | null>(null);\n", "");

  // Fix handleEdit - we just want it to set editing member and open modal, we don't need setValue
  const handleEditStart = content.indexOf('const handleEdit = (member: TeamMember) => {');
  // It ends at: setIsModalOpen(true);\n };
  const handleEditEnd1 = content.indexOf('setIsModalOpen(true);\r\n };', handleEditStart);
  const handleEditEnd2 = content.indexOf('setIsModalOpen(true);\n };', handleEditStart);
  let handleEditEnd = handleEditEnd1 !== -1 ? handleEditEnd1 + 'setIsModalOpen(true);\r\n };'.length : -1;
  if (handleEditEnd === -1 && handleEditEnd2 !== -1) {
    handleEditEnd = handleEditEnd2 + 'setIsModalOpen(true);\n };'.length;
  }

  if (handleEditStart !== -1 && handleEditEnd !== -1) {
    content = content.substring(0, handleEditStart) + 
      "const handleEdit = (member: TeamMember) => {\n   setEditingMember(member);\n   setIsModalOpen(true);\n };" + 
      content.substring(handleEditEnd);
  }

  // Inject import
  if (!content.includes('import { EquipeFormModal }')) {
    content = content.replace("import { EquipeDeleteModal } from '../components/equipe/EquipeModals/EquipeDeleteModal';", "import { EquipeDeleteModal } from '../components/equipe/EquipeModals/EquipeDeleteModal';\nimport { EquipeFormModal } from '../components/equipe/EquipeModals/EquipeFormModal';");
  }

  fs.writeFileSync(file, content);
  console.log('Equipe.tsx refactored to use EquipeFormModal');
} else {
  console.log('Could not find start or end index for the Modal chunk.');
}
