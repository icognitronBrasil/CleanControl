const fs = require('fs');
const file = './src/pages/Clientes.tsx';
let content = fs.readFileSync(file, 'utf8');

// Replace form modal chunk
const formStartText = '<Modal \r\n isOpen={isModalOpen}';
const formStartTextFallback = '<Modal \n isOpen={isModalOpen}';
let formStartIdx = content.indexOf(formStartText);
if (formStartIdx === -1) formStartIdx = content.indexOf(formStartTextFallback);

const formEndText = '</form>\r\n </Modal>';
const formEndTextFallback = '</form>\n </Modal>';
let formEndIdx = content.indexOf(formEndText);
if (formEndIdx === -1) formEndIdx = content.indexOf(formEndTextFallback);

if (formStartIdx !== -1 && formEndIdx !== -1) {
  const endTextLength = formEndTextFallback.length;

  const replacement = ` <ClienteFormModal
   isOpen={isModalOpen}
   onClose={() => {
     setEditingClient(null);
     setIsModalOpen(false);
   }}
   editingClient={editingClient}
   addClient={addClient}
   updateClient={updateClient}
   leads={leads}
   clients={clients}
 />`;
  content = content.slice(0, formStartIdx) + replacement + content.slice(formEndIdx + endTextLength);

  // Remove Zod schema
  const schemaStart = content.indexOf('const clientSchema = z.object({');
  const schemaEnd = content.indexOf('type ClientFormData = z.infer<typeof clientSchema>;\r\n') !== -1 
    ? content.indexOf('type ClientFormData = z.infer<typeof clientSchema>;\r\n') + 'type ClientFormData = z.infer<typeof clientSchema>;\r\n'.length
    : content.indexOf('type ClientFormData = z.infer<typeof clientSchema>;\n') + 'type ClientFormData = z.infer<typeof clientSchema>;\n'.length;
  if (schemaStart !== -1 && schemaEnd !== -1) {
    content = content.slice(0, schemaStart) + content.slice(schemaEnd);
  }

  // Remove zod imports
  content = content.replace("import { zodResolver } from '@hookform/resolvers/zod';\r\n", "");
  content = content.replace("import { zodResolver } from '@hookform/resolvers/zod';\n", "");
  content = content.replace("import * as z from 'zod';\r\n", "");
  content = content.replace("import * as z from 'zod';\n", "");

  // Remove states
  content = content.replace("const [formError, setFormError] = useState<string | null>(null);\r\n", "");
  content = content.replace("const [formError, setFormError] = useState<string | null>(null);\n", "");
  content = content.replace("const [selectedImportedLeadId, setSelectedImportedLeadId] = useState<number | null>(null);\r\n", "");
  content = content.replace("const [selectedImportedLeadId, setSelectedImportedLeadId] = useState<number | null>(null);\n", "");

  // Remove useForm hook and mapsUrl/queryParts logic inside the component
  const useFormRegex = /const \{ register.*?const mapsUrl = useMemo\(\(\) => \{.*?\};\n  \}, \[queryParts\]\);/s;
  content = content.replace(useFormRegex, "");
  
  // Also clean up trailing empty lines
  content = content.replace(/const \{ register.*?const mapsUrl = useMemo\(\(\) => \{.*?\};\r?\n  \}, \[queryParts\]\);/s, "");

  // Fix handleDelete / confirmDelete - we keep confirmDelete and pass it to Modal
  // Actually confirmDelete is already defined inside Clientes.tsx, we just need to add the Modal
  // Find where to place ClienteDeleteModal. We can place it right below ClienteFormModal.
  const modalPlacement = `
 <ClienteDeleteModal
   clientToDelete={clientToDelete}
   clients={clients}
   deleteConfirmationText={deleteConfirmationText}
   setDeleteConfirmationText={setDeleteConfirmationText}
   onConfirm={confirmDelete}
   onCancel={() => {
     setClientToDelete(null);
     setDeleteConfirmationText("");
   }}
 />
`;
  content = content.replace(' <ClienteFormModal', modalPlacement + ' <ClienteFormModal');

  // Inject imports
  if (!content.includes('import { ClienteFormModal }')) {
    content = content.replace("import { Modal } from '../components/ui/Modal';", "import { Modal } from '../components/ui/Modal';\nimport { ClienteFormModal } from '../components/clientes/ClienteModals/ClienteFormModal';\nimport { ClienteDeleteModal } from '../components/clientes/ClienteModals/ClienteDeleteModal';");
  }

  fs.writeFileSync(file, content);
  console.log('Clientes.tsx refactored successfully');
} else {
  console.log('Could not find form modal bounds');
}
