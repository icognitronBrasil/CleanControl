const fs = require('fs');

let content = fs.readFileSync('src/components/ClientHistoryModal.tsx', 'utf8');

content = content.replace(
  "import { PdfLayoutConfigurator, PdfConfig } from './PdfLayoutConfigurator';",
  "import PdfLayoutConfigurator, { PdfConfig } from './ui/PdfLayoutConfigurator';"
);

content = content.replace(
  "import BudgetCountdown from './BudgetCountdown';",
  "import { BudgetCountdown } from './BudgetCountdown';"
);

content = content.replace(
  "import { \n  CheckCircle2, Clock, XCircle, AlertCircle, Sparkles, \n  FileText, Calendar, User, Briefcase, DollarSign, Package, LayoutGrid\n} from 'lucide-react';",
  "import { \n  CheckCircle2, Clock, XCircle, AlertCircle, Sparkles, \n  FileText, Calendar, User, Users, Briefcase, DollarSign, Package, LayoutGrid\n} from 'lucide-react';"
);

fs.writeFileSync('src/components/ClientHistoryModal.tsx', content);
console.log('Fixed imports in ClientHistoryModal.tsx');
