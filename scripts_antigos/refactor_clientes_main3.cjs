const fs = require('fs');
const file = './src/pages/Clientes.tsx';
let content = fs.readFileSync(file, 'utf8');

const lines = content.split('\n');
const startIdx = lines.findIndex(l => l.includes('<Modal ') && lines.slice(lines.indexOf(l), lines.indexOf(l)+10).some(x => x.includes('title={editingClient ?')));
const endIdx = lines.findIndex((l, i) => i > startIdx && l.includes('</form>'));

if (startIdx !== -1 && endIdx !== -1) {
  // We need to also include the closing </Modal> tag, which is the line after </form>
  let endModalIdx = lines.findIndex((l, i) => i > endIdx && l.includes('</Modal>'));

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

  const newLines = [
    ...lines.slice(0, startIdx),
    replacement,
    ...lines.slice(endModalIdx + 1)
  ];
  content = newLines.join('\n');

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

  // Remove useForm hook and mapsUrl/queryParts logic
  const useFormRegex = /const \{ register.*?const mapsUrl = useMemo\(\(\) => \{.*?\};\r?\n  \}, \[queryParts\]\);/s;
  content = content.replace(useFormRegex, "");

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

  if (!content.includes('import { ClienteFormModal }')) {
    content = content.replace("import { Modal } from '../components/ui/Modal';", "import { Modal } from '../components/ui/Modal';\nimport { ClienteFormModal } from '../components/clientes/ClienteModals/ClienteFormModal';\nimport { ClienteDeleteModal } from '../components/clientes/ClienteModals/ClienteDeleteModal';");
  }

  fs.writeFileSync(file, content);
  console.log('Clientes.tsx refactored successfully');
} else {
  console.log('Could not find form modal bounds');
}
